package com.sdmit.campuscopilot.timetable;

import com.sdmit.campuscopilot.academic.Subject;
import com.sdmit.campuscopilot.academic.SubjectRepository;
import com.sdmit.campuscopilot.common.ApiException;
import com.sdmit.campuscopilot.common.Dates;
import com.sdmit.campuscopilot.security.AuthUser;
import com.sdmit.campuscopilot.user.Role;
import com.sdmit.campuscopilot.user.User;
import com.sdmit.campuscopilot.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.time.format.TextStyle;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
@Transactional
public class TimetableService {

    private static final DateTimeFormatter HHMM = DateTimeFormatter.ofPattern("HH:mm");

    private final TimetableSlotRepository slots;
    private final SubjectRepository subjects;
    private final UserRepository users;

    public record SlotDto(Long id, String day, Long subjectId, String subject, String subjectName, String code,
                          Long facultyId, String faculty, String room, String startTime, String endTime, String time) {
    }

    public record SlotRequest(String day, Long subjectId, Long facultyId, String room, String startTime, String endTime) {
    }

    public record AdminTimetable(List<SlotDto> timetable, List<SubjectOption> subjects, List<FacultyOption> faculty) {
    }

    public record SubjectOption(Long id, String code, String name) {
    }

    public record FacultyOption(Long id, String name) {
    }

    public record TodayDto(String day, int count, List<SlotDto> slots, SlotDto nextClass) {
    }

    static SlotDto toDto(TimetableSlot s) {
        String start = s.getStartTime().format(HHMM);
        String end = s.getEndTime().format(HHMM);
        return new SlotDto(s.getId(), dayName(s.getDayOfWeek()), s.getSubject().getId(), s.getSubject().getName(),
                s.getSubject().getName(), s.getSubject().getCode(), s.getFaculty().getId(), s.getFaculty().getName(),
                s.getRoom(), start, end, start + " - " + end);
    }

    static String dayName(DayOfWeek d) {
        return d.getDisplayName(TextStyle.FULL, Locale.ENGLISH);
    }

    private static final Comparator<TimetableSlot> ORDER = Comparator
            .comparing(TimetableSlot::getDayOfWeek).thenComparing(TimetableSlot::getStartTime);

    /** Student: their department/semester. Faculty: slots they teach. Admin: everything. */
    @Transactional(readOnly = true)
    public List<TimetableSlot> slotsFor(AuthUser me) {
        List<TimetableSlot> result;
        if (me.role() == Role.FACULTY) {
            result = slots.findByFacultyId(me.id());
        } else if (me.role() == Role.STUDENT) {
            User student = users.findById(me.id()).orElseThrow(() -> ApiException.unauthorized("Unauthenticated"));
            result = slots.findBySubjectDepartmentAndSubjectSemester(student.getDepartment(),
                    student.getSemester() == null ? 0 : student.getSemester());
        } else {
            result = slots.findAll();
        }
        return result.stream().sorted(ORDER).toList();
    }

    @Transactional(readOnly = true)
    public List<SlotDto> mine(AuthUser me) {
        return slotsFor(me).stream().map(TimetableService::toDto).toList();
    }

    /** Sunday has no classes, so (like the demo) it shows Monday's schedule. */
    @Transactional(readOnly = true)
    public TodayDto today(AuthUser me) {
        DayOfWeek actual = Dates.today().getDayOfWeek();
        boolean sunday = actual == DayOfWeek.SUNDAY;
        DayOfWeek day = sunday ? DayOfWeek.MONDAY : actual;
        List<TimetableSlot> daySlots = slotsFor(me).stream().filter(s -> s.getDayOfWeek() == day).toList();
        LocalTime now = Dates.now().toLocalTime();
        TimetableSlot next = daySlots.stream()
                .filter(s -> sunday || s.getEndTime().isAfter(now))
                .findFirst().orElse(null);
        List<SlotDto> dtos = daySlots.stream().map(TimetableService::toDto).toList();
        return new TodayDto(dayName(day), dtos.size(), dtos, next == null ? null : toDto(next));
    }

    @Transactional(readOnly = true)
    public AdminTimetable adminView() {
        List<SlotDto> all = slots.findAll().stream().sorted(ORDER).map(TimetableService::toDto).toList();
        List<SubjectOption> subjectOptions = subjects.findAll().stream()
                .map(s -> new SubjectOption(s.getId(), s.getCode(), s.getName())).toList();
        List<FacultyOption> facultyOptions = users.findByRoleOrderByName(Role.FACULTY).stream()
                .map(f -> new FacultyOption(f.getId(), f.getName())).toList();
        return new AdminTimetable(all, subjectOptions, facultyOptions);
    }

    public SlotDto create(SlotRequest request) {
        TimetableSlot slot = new TimetableSlot();
        apply(slot, request);
        return toDto(slots.save(slot));
    }

    public SlotDto update(Long id, SlotRequest request) {
        TimetableSlot slot = slots.findById(id).orElseThrow(() -> ApiException.notFound("Timetable slot not found"));
        apply(slot, request);
        return toDto(slot);
    }

    public SlotDto delete(Long id) {
        TimetableSlot slot = slots.findById(id).orElseThrow(() -> ApiException.notFound("Timetable slot not found"));
        SlotDto dto = toDto(slot);
        slots.delete(slot);
        return dto;
    }

    private void apply(TimetableSlot slot, SlotRequest r) {
        DayOfWeek day = parseDay(r.day());
        Subject subject = subjects.findById(r.subjectId() == null ? -1L : r.subjectId())
                .orElseThrow(() -> ApiException.badRequest("Select a valid subject"));
        // The teacher of a slot is always the subject's assigned faculty (the UI's faculty dropdown is
        // informational), so a timetable can never disagree with who actually owns the subject.
        User faculty = subject.getFaculty();
        String room = r.room() == null ? "" : r.room().trim();
        if (room.isEmpty()) throw ApiException.badRequest("Room is required");
        LocalTime start = parseTime(r.startTime(), "Start time");
        LocalTime end = parseTime(r.endTime(), "End time");
        if (!end.isAfter(start)) throw ApiException.badRequest("End time must be after start time");

        for (TimetableSlot other : slots.findByDayOfWeek(day)) {
            if (slot.getId() != null && slot.getId().equals(other.getId())) continue;
            boolean overlaps = start.isBefore(other.getEndTime()) && other.getStartTime().isBefore(end);
            if (!overlaps) continue;
            if (other.getFaculty().getId().equals(faculty.getId())) {
                throw ApiException.conflict("This faculty member already has a class in that time range");
            }
            if (other.getRoom().equalsIgnoreCase(room)) {
                throw ApiException.conflict("This room is already booked in that time range");
            }
        }

        slot.setDayOfWeek(day);
        slot.setSubject(subject);
        slot.setFaculty(faculty);
        slot.setRoom(room);
        slot.setStartTime(start);
        slot.setEndTime(end);
    }

    private DayOfWeek parseDay(String day) {
        try {
            DayOfWeek d = DayOfWeek.valueOf(day == null ? "" : day.trim().toUpperCase());
            if (d == DayOfWeek.SUNDAY) throw new IllegalArgumentException();
            return d;
        } catch (IllegalArgumentException ex) {
            throw ApiException.badRequest("Day must be Monday to Saturday");
        }
    }

    private LocalTime parseTime(String value, String label) {
        try {
            return LocalTime.parse(value == null ? "" : value.trim(), HHMM);
        } catch (DateTimeParseException ex) {
            throw ApiException.badRequest(label + " must be a valid 24-hour time (HH:mm)");
        }
    }
}
