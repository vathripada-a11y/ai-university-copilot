package com.sdmit.campuscopilot.attendance;

import com.sdmit.campuscopilot.academic.Subject;
import com.sdmit.campuscopilot.academic.SubjectRepository;
import com.sdmit.campuscopilot.common.ApiException;
import com.sdmit.campuscopilot.common.Dates;
import com.sdmit.campuscopilot.timetable.TimetableSlot;
import com.sdmit.campuscopilot.timetable.TimetableSlotRepository;
import com.sdmit.campuscopilot.user.Role;
import com.sdmit.campuscopilot.user.User;
import com.sdmit.campuscopilot.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.time.temporal.TemporalAdjusters;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class AttendanceService {

    public static final double MIN_PERCENTAGE = 75.0;

    private final AttendanceRecordRepository records;
    private final SubjectRepository subjects;
    private final UserRepository users;
    private final TimetableSlotRepository slots;

    // ----- response shapes -----
    public record SubjectAttendance(Long subjectId, String subjectName, String code, String faculty, long attended,
                                    long total, double percentage, boolean isLowAttendance, long shortageCount) {
    }

    public record MyAttendance(double overallPercentage, long totalAttended, long totalClasses,
                               List<SubjectAttendance> subjects, boolean hasWarning,
                               List<SubjectAttendance> lowAttendanceSubjects) {
    }

    public record FacultyStats(long pendingToMarkCount, long classesMarkedThisWeek, double averageClassAttendance) {
    }

    public record RosterEntry(Long id, String name, String usn, String status) {
    }

    public record SubjectInfo(Long id, String code, String name, String shortName, int credits) {
    }

    public record AttendanceRoster(SubjectInfo subject, String date, List<RosterEntry> students,
                                   boolean hasClassScheduled) {
    }

    public record MarkEntry(Long studentId, String status) {
    }

    public record AdminRow(Long studentId, String studentName, String usn, Long subjectId, String subjectName,
                           String code, long attended, long total, double percentage) {
    }

    public record AdminOverview(List<AdminRow> rows, List<SubjectInfo> subjects) {
    }

    // ----- helpers -----
    public static double percentage(long attended, long total) {
        return total == 0 ? 0 : Math.round(attended * 1000.0 / total) / 10.0;
    }

    /** Extra classes a student must attend (without missing any) to reach 75%: (a+n)/(t+n) >= 3/4. */
    static long shortage(long attended, long total) {
        return Math.max(0, 3 * total - 4 * attended);
    }

    private SubjectAttendance toSubjectAttendance(Subject subject, long attended, long total) {
        double pct = percentage(attended, total);
        boolean low = total > 0 && pct < MIN_PERCENTAGE;
        return new SubjectAttendance(subject.getId(), subject.getName(), subject.getCode(),
                subject.getFaculty().getName(), attended, total, pct, low, low ? shortage(attended, total) : 0);
    }

    // ----- student -----
    @Transactional(readOnly = true)
    public MyAttendance myAttendance(Long studentId) {
        User student = users.findById(studentId).orElseThrow(() -> ApiException.unauthorized("Unauthenticated"));
        List<Subject> mySubjects = subjects.findByDepartmentAndSemesterOrderByCode(student.getDepartment(),
                student.getSemester() == null ? 0 : student.getSemester());
        Map<Long, List<AttendanceRecord>> bySubject = records.findByStudentId(studentId).stream()
                .collect(Collectors.groupingBy(r -> r.getSubject().getId()));

        List<SubjectAttendance> rows = new ArrayList<>();
        long totalAttended = 0;
        long totalClasses = 0;
        for (Subject s : mySubjects) {
            List<AttendanceRecord> recs = bySubject.getOrDefault(s.getId(), List.of());
            long attended = recs.stream().filter(r -> r.getStatus() == AttendanceStatus.PRESENT).count();
            rows.add(toSubjectAttendance(s, attended, recs.size()));
            totalAttended += attended;
            totalClasses += recs.size();
        }
        List<SubjectAttendance> low = rows.stream().filter(SubjectAttendance::isLowAttendance).toList();
        return new MyAttendance(percentage(totalAttended, totalClasses), totalAttended, totalClasses, rows,
                !low.isEmpty(), low);
    }

    // ----- faculty -----
    @Transactional(readOnly = true)
    public FacultyStats facultyStats(Long facultyId) {
        LocalDate today = Dates.today();
        LocalDate monday = today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        Set<Long> subjectsToday = slots.findByFacultyIdAndDayOfWeek(facultyId, today.getDayOfWeek()).stream()
                .map(s -> s.getSubject().getId()).collect(Collectors.toSet());
        long pending = subjectsToday.stream().filter(id -> !records.existsBySubjectIdAndClassDate(id, today)).count();

        List<Long> mine = subjects.findByFacultyIdOrderByCode(facultyId).stream().map(Subject::getId).toList();
        List<AttendanceRecord> week = mine.isEmpty() ? List.of()
                : records.findBySubjectIdInAndClassDateBetween(mine, monday, today);
        long marked = week.stream().map(r -> r.getSubject().getId() + "|" + r.getClassDate()).distinct().count();
        long present = week.stream().filter(r -> r.getStatus() == AttendanceStatus.PRESENT).count();
        return new FacultyStats(pending, marked, percentage(present, week.size()));
    }

    public Subject requireOwnedSubject(Long facultyId, Long subjectId) {
        Subject subject = subjects.findById(subjectId).orElseThrow(() -> ApiException.notFound("Subject not found"));
        if (!subject.getFaculty().getId().equals(facultyId)) {
            throw ApiException.forbidden("Unauthorized: this subject is not assigned to you.");
        }
        return subject;
    }

    private static SubjectInfo info(Subject s) {
        return new SubjectInfo(s.getId(), s.getCode(), s.getName(), s.getShortName(), s.getCredits());
    }

    private List<User> rosterFor(Subject subject) {
        return users.findByRoleAndDepartmentAndSemesterAndActiveTrueOrderByUsn(Role.STUDENT,
                subject.getDepartment(), subject.getSemester());
    }

    @Transactional(readOnly = true)
    public AttendanceRoster roster(Long facultyId, Long subjectId, String dateText) {
        Subject subject = requireOwnedSubject(facultyId, subjectId);
        LocalDate date = parseDate(dateText);
        Map<Long, AttendanceStatus> saved = records.findBySubjectIdAndClassDate(subjectId, date).stream()
                .collect(Collectors.toMap(r -> r.getStudent().getId(), AttendanceRecord::getStatus, (a, b) -> b));
        List<RosterEntry> students = rosterFor(subject).stream()
                .map(u -> new RosterEntry(u.getId(), u.getName(), u.getUsn(),
                        saved.containsKey(u.getId()) ? saved.get(u.getId()).name() : ""))
                .toList();
        boolean scheduled = slots.existsBySubjectIdAndDayOfWeek(subjectId, date.getDayOfWeek());
        return new AttendanceRoster(info(subject), date.toString(), students, scheduled);
    }

    public Map<String, Object> mark(Long facultyId, Long subjectId, String dateText, List<MarkEntry> entries) {
        Subject subject = requireOwnedSubject(facultyId, subjectId);
        LocalDate date = parseDate(dateText);
        if (date.isAfter(Dates.today())) throw ApiException.badRequest("Attendance cannot be marked for a future date");
        if (date.isBefore(Dates.today().minusDays(60))) {
            throw ApiException.badRequest("Attendance can only be marked up to 60 days in the past");
        }
        if (entries == null || entries.isEmpty()) throw ApiException.badRequest("Attendance entries are required");

        List<User> roster = rosterFor(subject);
        Map<Long, User> rosterById = roster.stream().collect(Collectors.toMap(User::getId, u -> u));
        Map<Long, AttendanceStatus> requested = new HashMap<>();
        for (MarkEntry e : entries) {
            if (e == null || e.studentId() == null || !rosterById.containsKey(e.studentId())) {
                throw ApiException.badRequest("Entry contains a student who is not on this class roster");
            }
            if (requested.containsKey(e.studentId())) throw ApiException.badRequest("Duplicate student in attendance entries");
            requested.put(e.studentId(), parseStatus(e.status()));
        }
        if (requested.size() != rosterById.size()) {
            throw ApiException.badRequest("Attendance must be marked for every student on the roster");
        }

        Map<Long, AttendanceRecord> existing = records.findBySubjectIdAndClassDate(subjectId, date).stream()
                .collect(Collectors.toMap(r -> r.getStudent().getId(), r -> r, (a, b) -> b));
        List<AttendanceRecord> toSave = new ArrayList<>();
        requested.forEach((studentId, status) -> {
            AttendanceRecord rec = existing.get(studentId);
            if (rec == null) {
                rec = new AttendanceRecord();
                rec.setStudent(rosterById.get(studentId));
                rec.setSubject(subject);
                rec.setClassDate(date);
            }
            rec.setStatus(status);
            toSave.add(rec);
        });
        records.saveAll(toSave);
        return Map.of("savedCount", toSave.size());
    }

    /** Class average and number of students under 75% for one subject (used by the roster view and Copilot). */
    @Transactional(readOnly = true)
    public Map<Long, Double> studentPercentages(Subject subject) {
        Map<Long, List<AttendanceRecord>> byStudent = records.findBySubjectId(subject.getId()).stream()
                .collect(Collectors.groupingBy(r -> r.getStudent().getId()));
        Map<Long, Double> result = new LinkedHashMap<>();
        for (User u : rosterFor(subject)) {
            List<AttendanceRecord> recs = byStudent.getOrDefault(u.getId(), List.of());
            long present = recs.stream().filter(r -> r.getStatus() == AttendanceStatus.PRESENT).count();
            result.put(u.getId(), percentage(present, recs.size()));
        }
        return result;
    }

    // ----- admin -----
    @Transactional(readOnly = true)
    public AdminOverview adminOverview() {
        Map<String, long[]> counts = new HashMap<>();
        for (AttendanceRecord r : records.findAll()) {
            long[] c = counts.computeIfAbsent(r.getStudent().getId() + "|" + r.getSubject().getId(), k -> new long[2]);
            c[1]++;
            if (r.getStatus() == AttendanceStatus.PRESENT) c[0]++;
        }
        List<Subject> allSubjects = subjects.findAll();
        List<AdminRow> rows = new ArrayList<>();
        for (User student : users.findByRoleOrderByName(Role.STUDENT)) {
            for (Subject s : allSubjects) {
                if (!s.getDepartment().equals(student.getDepartment())
                        || student.getSemester() == null || s.getSemester() != student.getSemester()) continue;
                long[] c = counts.getOrDefault(student.getId() + "|" + s.getId(), new long[2]);
                rows.add(new AdminRow(student.getId(), student.getName(), student.getUsn(), s.getId(), s.getName(),
                        s.getCode(), c[0], c[1], percentage(c[0], c[1])));
            }
        }
        return new AdminOverview(rows, allSubjects.stream().map(AttendanceService::info).toList());
    }

    private LocalDate parseDate(String text) {
        if (text == null || text.isBlank()) return Dates.today();
        try {
            return LocalDate.parse(text.trim());
        } catch (DateTimeParseException ex) {
            throw ApiException.badRequest("Date must be a real date in YYYY-MM-DD format");
        }
    }

    private AttendanceStatus parseStatus(String status) {
        try {
            return AttendanceStatus.valueOf(status == null ? "" : status.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw ApiException.badRequest("Status must be PRESENT or ABSENT");
        }
    }
}
