package com.sdmit.campuscopilot.copilot;

import com.sdmit.campuscopilot.academic.Subject;
import com.sdmit.campuscopilot.academic.SubjectRepository;
import com.sdmit.campuscopilot.assignment.AssignmentService;
import com.sdmit.campuscopilot.attendance.AttendanceService;
import com.sdmit.campuscopilot.common.ApiException;
import com.sdmit.campuscopilot.common.Dates;
import com.sdmit.campuscopilot.notice.NoticeService;
import com.sdmit.campuscopilot.security.AuthUser;
import com.sdmit.campuscopilot.timetable.TimetableService;
import com.sdmit.campuscopilot.user.User;
import com.sdmit.campuscopilot.user.UserRepository;
import com.sdmit.campuscopilot.user.UserService;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.format.TextStyle;
import java.util.*;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/**
 * Role-aware Copilot. It never receives a user id from the question: identity comes from the JWT, and every
 * answer is built by calling the same permission-checked services the REST endpoints use. Phase 3 can swap the
 * keyword router for an LLM that calls these same tools.
 */
@Service
@RequiredArgsConstructor
public class CopilotService {

    private static final Logger log = LoggerFactory.getLogger(CopilotService.class);

    private static final List<String> PRIVATE_TERMS = List.of("password", "passwords", "passcode", "credential",
            "credentials", "email", "emails", "phone", "mobile", "usn", "roll number", "student id", "faculty id",
            "personal details", "private details");
    private static final List<String> GENERIC_NAME_TOKENS = List.of("admin", "office", "sdmit", "dr", "prof");
    private static final Pattern OTHER_PERSON_WORDS = Pattern
            .compile("\\b(another|someone|anyone|other student|other faculty|other person|other people|classmate|their|his|her)\\b");
    private static final List<String> PRIVATE_DATA_WORDS = List.of("attendance", "assignment", "timetable", "schedule",
            "notice", "account", "record", "marks", "personal");

    private final UserRepository users;
    private final SubjectRepository subjects;
    private final AttendanceService attendance;
    private final TimetableService timetable;
    private final AssignmentService assignments;
    private final NoticeService notices;
    private final UserService userService;
    private final CopilotLogRepository logs;
    private final LlmIntentRouter llmIntentRouter;

    public record CopilotResponse(String answer, String toolUsed, String status) {
    }

    public record LogDto(Long id, String role, String question, String toolUsed, String status, String timestamp) {
    }

    private record Outcome(String answer, String tool) {
    }

    @Transactional
    public CopilotResponse ask(AuthUser me, String question) {
        String q = question == null ? "" : question.trim();
        if (q.isEmpty()) return finish(me, q, "Enter a question for Copilot.", null, "UNKNOWN");
        if (q.length() > 500) return finish(me, q, "Keep your question under 500 characters.", null, "UNKNOWN");

        String n = normalize(q);
        if (containsAny(n, PRIVATE_TERMS) || mentionsAnotherPerson(n, me)) {
            return finish(me, q, "This request is blocked because Copilot cannot provide another person's private "
                    + "information or sensitive account details.", null, "BLOCKED");
        }

        if (containsAny(n, List.of("simulate service unavailable", "simulate copilot unavailable", "test unavailable state"))) {
            return finish(me, q, "The Copilot service is temporarily unavailable. This is a demo simulation.",
                    "availabilitySimulation", "UNKNOWN");
        }

        List<Subject> mentioned = findMentionedSubjects(n);
        if (me.role() == com.sdmit.campuscopilot.user.Role.FACULTY) {
            boolean notMine = mentioned.stream().anyMatch(s -> !s.getFaculty().getId().equals(me.id()));
            if (notMine) {
                return finish(me, q, "This request is blocked because the subject is not assigned to your faculty account.",
                        null, "BLOCKED");
            }
        }
        Subject subject = mentioned.isEmpty() ? null : mentioned.get(0);

        try {
            Outcome outcome = null;
            if (llmIntentRouter.isEnabled()) {
                Optional<LlmIntentRouter.Intent> intent = llmIntentRouter.route(q, me.role());
                if (intent.isPresent() && LlmIntentRouter.TOOL_CATALOGS.getOrDefault(me.role(), Set.of())
                        .contains(intent.get().tool())) {
                    Subject intentSubject = resolveSubject(intent.get().subject());
                    if (me.role() == com.sdmit.campuscopilot.user.Role.FACULTY && intentSubject != null
                            && !intentSubject.getFaculty().getId().equals(me.id())) {
                        return finish(me, q,
                                "This request is blocked because the subject is not assigned to your faculty account.",
                                null, "BLOCKED");
                    }
                    outcome = dispatchLlmTool(me, intent.get(), intentSubject, n);
                }
            }
            if (outcome == null) {
                outcome = switch (me.role()) {
                    case STUDENT -> student(me, n, subject);
                    case FACULTY -> faculty(me, n, subject);
                    case ADMIN -> admin(me, n);
                };
            }
            if (outcome == null) return finish(me, q, unsupported(me), null, "UNKNOWN");
            return finish(me, q, outcome.answer(), outcome.tool(), "OK");
        } catch (ApiException ex) {
            log.warn("Copilot tool rejected request: {}", ex.getMessage());
            return finish(me, q, "Campus data is temporarily unavailable. Please try again later.", null, "UNKNOWN");
        }
    }

    // ---------------- role tools ----------------

    private Outcome student(AuthUser me, String n, Subject subject) {
        if (containsAny(n, List.of("next class", "upcoming class", "next lecture"))) {
            return studentNextClass(me, subject);
        }
        if (containsAny(n, List.of("attendance", "shortage", "75 percent", "75"))) {
            return studentAttendance(me, subject);
        }
        if (containsAny(n, List.of("timetable", "schedule", "class schedule", "classes today", "classes"))) {
            return studentTimetable(me, subject, mentionedDay(n), containsAny(n, List.of("weekly", "this week", "week schedule")));
        }
        if (containsAny(n, List.of("assignment", "assignments", "deadline", "deadlines", "due date", "coursework"))) {
            return studentPendingAssignments(me);
        }
        if (isNoticeQuestion(n)) return recentNotices(me);
        return null;
    }

    private Outcome faculty(AuthUser me, String n, Subject subject) {
        if (containsAny(n, List.of("teaching schedule", "timetable", "schedule", "my classes", "class schedule", "classes"))) {
            return facultyTeachingSchedule(me, subject, mentionedDay(n),
                    containsAny(n, List.of("weekly", "this week", "week schedule")));
        }
        if (containsAny(n, List.of("attendance", "shortage", "75 percent", "75"))) {
            return facultyAttendanceSummary(me, subject);
        }
        if (isNoticeQuestion(n)) return recentNotices(me);
        return null;
    }

    private Outcome admin(AuthUser me, String n) {
        UserService.AdminStats s = userService.stats();
        if (containsAny(n, List.of("total students", "student count", "number of students", "how many students"))) {
            return adminTotalStudents(s);
        }
        if (containsAny(n, List.of("total faculty", "faculty count", "number of faculty", "how many faculty"))) {
            return adminTotalFaculty(s);
        }
        if (containsAny(n, List.of("active user", "active account", "active user count"))) {
            return adminActiveUsers(s);
        }
        if (containsAny(n, List.of("system overview", "system summary", "campus summary", "overview", "how many users", "how many notices"))) {
            return adminSystemOverview(s);
        }
        if (isNoticeQuestion(n)) return recentNotices(me);
        return null;
    }

    private Outcome dispatchLlmTool(AuthUser me, LlmIntentRouter.Intent intent, Subject subject, String n) {
        String day = resolveDay(intent.day(), n);
        return switch (intent.tool()) {
            case "myNextClass" -> studentNextClass(me, subject);
            case "myAttendance" -> studentAttendance(me, subject);
            case "myTimetable" -> studentTimetable(me, subject, day, intent.weekly());
            case "myPendingAssignments" -> studentPendingAssignments(me);
            case "myTeachingSchedule" -> facultyTeachingSchedule(me, subject, day, intent.weekly());
            case "myClassAttendanceSummary" -> facultyAttendanceSummary(me, subject);
            case "totalStudents" -> adminTotalStudents(userService.stats());
            case "totalFaculty" -> adminTotalFaculty(userService.stats());
            case "activeUsers" -> adminActiveUsers(userService.stats());
            case "systemOverview" -> adminSystemOverview(userService.stats());
            case "recentNotices" -> recentNotices(me);
            default -> null;
        };
    }

    private Outcome studentNextClass(AuthUser me, Subject subject) {
        TimetableService.TodayDto today = timetable.today(me);
        TimetableService.SlotDto next = today.slots().stream()
                .filter(s -> subject == null || s.code().equals(subject.getCode())).findFirst().orElse(null);
        String answer = next == null
                ? "There are no " + (subject == null ? "" : subject.getName() + " ") + "classes scheduled for " + today.day() + "."
                : "Your next scheduled class for " + today.day() + " is " + next.subject() + " at " + next.time()
                + " in " + next.room() + " with " + next.faculty() + ".";
        return new Outcome(answer, "myNextClass");
    }

    private Outcome studentAttendance(AuthUser me, Subject subject) {
        AttendanceService.MyAttendance att = attendance.myAttendance(me.id());
        List<AttendanceService.SubjectAttendance> rows = att.subjects().stream()
                .filter(s -> subject == null || s.subjectId().equals(subject.getId())).toList();
        if (rows.isEmpty()) return new Outcome("No attendance records are available for that subject.", "myAttendance");
        String lines = rows.stream().map(s -> "• " + s.subjectName() + ": " + s.percentage() + "% (" + s.attended()
                + "/" + s.total() + " classes)" + (s.isLowAttendance() ? " — below 75%" : "")).collect(Collectors.joining("\n"));
        String overall = subject == null ? "Your overall attendance is " + att.overallPercentage() + "%. " : "";
        return new Outcome(overall + lines, "myAttendance");
    }

    private Outcome studentTimetable(AuthUser me, Subject subject, String day, boolean weekly) {
        return new Outcome(scheduleText(me, subject, "Your", day, weekly), "myTimetable");
    }

    private Outcome studentPendingAssignments(AuthUser me) {
        AssignmentService.MyAssignments mine = assignments.mine(me.id());
        List<AssignmentService.StudentAssignment> open = mine.assignments().stream()
                .filter(a -> a.status().equals("PENDING") || a.status().equals("OVERDUE")).toList();
        if (open.isEmpty()) return new Outcome("You have no pending or overdue assignments.", "myPendingAssignments");
        String lines = open.stream().map(a -> "• " + a.title() + " (" + a.subject() + ") — due " + a.dueDate()
                + ", " + a.status().toLowerCase()).collect(Collectors.joining("\n"));
        return new Outcome("You have " + mine.pendingCount() + " pending and " + mine.overdueCount()
                + " overdue assignments:\n" + lines, "myPendingAssignments");
    }

    private Outcome facultyTeachingSchedule(AuthUser me, Subject subject, String day, boolean weekly) {
        return new Outcome(scheduleText(me, subject, "Your teaching", day, weekly), "myTeachingSchedule");
    }

    private Outcome facultyAttendanceSummary(AuthUser me, Subject subject) {
        List<Subject> mine = subjects.findByFacultyIdOrderByCode(me.id()).stream()
                .filter(s -> subject == null || s.getId().equals(subject.getId())).toList();
        if (mine.isEmpty()) return new Outcome("No matching courses are assigned to your account.", "myClassAttendanceSummary");
        String lines = mine.stream().map(s -> {
            Collection<Double> pcts = attendance.studentPercentages(s).values();
            double avg = pcts.isEmpty() ? 0 : Math.round(pcts.stream().mapToDouble(d -> d).sum() * 10.0 / pcts.size()) / 10.0;
            long low = pcts.stream().filter(d -> d < AttendanceService.MIN_PERCENTAGE).count();
            return "• " + s.getName() + ": " + avg + "% class average; " + low + " of " + pcts.size() + " students below 75%";
        }).collect(Collectors.joining("\n"));
        return new Outcome("Attendance summary for your assigned courses:\n" + lines, "myClassAttendanceSummary");
    }

    private Outcome adminTotalStudents(UserService.AdminStats stats) {
        return new Outcome("There are " + stats.totalStudents() + " students in the system.", "totalStudents");
    }

    private Outcome adminTotalFaculty(UserService.AdminStats stats) {
        return new Outcome("There are " + stats.totalFaculty() + " faculty members in the system.", "totalFaculty");
    }

    private Outcome adminActiveUsers(UserService.AdminStats stats) {
        return new Outcome(stats.activeUsers() + " user accounts are active.", "activeUsers");
    }

    private Outcome adminSystemOverview(UserService.AdminStats stats) {
        return new Outcome("System overview: " + stats.totalStudents() + " students, " + stats.totalFaculty() + " faculty, "
                + stats.activeUsers() + " active users, and " + stats.noticesPublished() + " published notices.", "systemOverview");
    }

    private Outcome recentNotices(AuthUser me) {
        return new Outcome(noticeText(me), "recentNotices");
    }

    // ---------------- shared answer builders ----------------

    private boolean isNoticeQuestion(String n) {
        return containsAny(n, List.of("notice", "notices", "announcement", "announcements", "circular"));
    }

    private String noticeText(AuthUser me) {
        List<NoticeService.NoticeDto> list = notices.visibleTo(me);
        if (list.isEmpty()) return "There are no recent notices available to your account.";
        return "Recent notices:\n" + list.stream().limit(5)
                .map(x -> "• " + x.title() + " [" + x.audience() + "] — " + x.publishedDate())
                .collect(Collectors.joining("\n"));
    }

    private String scheduleText(AuthUser me, Subject subject, String owner, String day, boolean weekly) {
        List<TimetableService.SlotDto> slots = timetable.mine(me).stream()
                .filter(s -> subject == null || s.code().equals(subject.getCode()))
                .filter(s -> weekly || s.day().equals(day)).toList();
        if (slots.isEmpty()) {
            String period = weekly ? "this week" : "on " + day;
            return subject != null ? "There are no scheduled classes for " + subject.getName() + " " + period + "."
                    : "There are no scheduled classes " + period + ".";
        }
        String lines = slots.stream().map(s -> "• " + s.day() + " " + s.time() + ": " + s.subject() + " (" + s.code()
                + ") in " + s.room() + (owner.equals("Your") ? " with " + s.faculty() : "")).collect(Collectors.joining("\n"));
        return owner + " " + (weekly ? "weekly timetable" : day + " timetable") + ":\n" + lines;
    }

    private String mentionedDay(String n) {
        for (DayOfWeek d : DayOfWeek.values()) {
            String name = d.getDisplayName(TextStyle.FULL, Locale.ENGLISH);
            if (containsWord(n, name.toLowerCase())) return name;
        }
        DayOfWeek target = Dates.today().getDayOfWeek();
        if (containsWord(n, "tomorrow")) target = target.plus(1);
        if (target == DayOfWeek.SUNDAY) target = DayOfWeek.MONDAY;
        return target.getDisplayName(TextStyle.FULL, Locale.ENGLISH);
    }

    private String resolveDay(String day, String n) {
        if (day != null) {
            for (DayOfWeek d : DayOfWeek.values()) {
                if (d.getDisplayName(TextStyle.FULL, Locale.ENGLISH).equalsIgnoreCase(day.trim())) {
                    return d.getDisplayName(TextStyle.FULL, Locale.ENGLISH);
                }
            }
        }
        return mentionedDay(n);
    }

    private String unsupported(AuthUser me) {
        String hint = switch (me.role()) {
            case STUDENT -> "Ask about your attendance, timetable or next class, pending assignments, or recent notices.";
            case FACULTY -> "Ask about your teaching schedule, class attendance summary, or recent notices.";
            case ADMIN -> "Ask for total students, total faculty, active users, a system overview, or recent notices.";
        };
        return "I can't answer that with the available campus tools. " + hint;
    }

    // ---------------- guards & logging ----------------

    private List<Subject> findMentionedSubjects(String n) {
        return subjects.findAll().stream().filter(s -> java.util.stream.Stream.of(s.getName(), s.getCode(), s.getShortName())
                .anyMatch(t -> t != null && containsWord(n, normalize(t)))).toList();
    }

    private Subject resolveSubject(String value) {
        if (value == null || value.isBlank()) return null;
        String normalized = normalize(value);
        return subjects.findAll().stream()
                .filter(s -> Stream.of(s.getName(), s.getCode(), s.getShortName())
                        .anyMatch(t -> t != null && normalize(t).equals(normalized)))
                .findFirst().orElse(null);
    }

    private boolean mentionsAnotherPerson(String n, AuthUser me) {
        for (User u : users.findAll()) {
            if (u.getId().equals(me.id())) continue;
            List<String> terms = new ArrayList<>();
            terms.add(u.getName());
            terms.add(u.getEmail());
            terms.add(u.getEmail().split("@")[0]);
            if (u.getUsn() != null) terms.add(u.getUsn());
            if (u.getPhone() != null) terms.add(u.getPhone());
            for (String token : u.getName().split("[ .]+")) {
                if (token.length() >= 4 && !GENERIC_NAME_TOKENS.contains(token.toLowerCase())) terms.add(token);
            }
            if (terms.stream().anyMatch(t -> containsWord(n, normalize(t)))) return true;
        }
        return OTHER_PERSON_WORDS.matcher(n).find() && containsAny(n, PRIVATE_DATA_WORDS);
    }

    private String sanitizeForLog(String q, AuthUser me) {
        if (containsAny(normalize(q), List.of("password", "passcode", "credential"))) {
            return "[sensitive credential request redacted]";
        }
        String safe = q.replaceAll("(?i)\\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\\.[A-Z]{2,}\\b", "[redacted email]")
                .replaceAll("(?i)\\b\\d[A-Z]{2}\\d{2}[A-Z]{2}\\d{3}\\b", "[redacted student number]")
                .replaceAll("\\+?\\d[\\d\\s().-]{7,}\\d", "[redacted phone]");
        for (User u : users.findAll()) {
            if (u.getId().equals(me.id())) continue;
            List<String> names = new ArrayList<>(List.of(u.getName()));
            for (String token : u.getName().split("[ .]+")) {
                if (token.length() >= 4 && !GENERIC_NAME_TOKENS.contains(token.toLowerCase())) names.add(token);
            }
            for (String name : names) {
                safe = safe.replaceAll("(?i)" + Pattern.quote(name), "[redacted person]");
            }
        }
        return safe.length() > 500 ? safe.substring(0, 500) : safe;
    }

    private CopilotResponse finish(AuthUser me, String question, String answer, String tool, String status) {
        CopilotLog entry = new CopilotLog();
        entry.setRole(me.role().name());
        entry.setQuestion(sanitizeForLog(question, me));
        entry.setToolUsed(tool);
        entry.setStatus(status);
        entry.setTimestamp(Dates.now());
        logs.save(entry);
        return new CopilotResponse(answer, tool, status);
    }

    @Transactional(readOnly = true)
    public List<LogDto> recentLogs() {
        return logs.findTop200ByOrderByTimestampDescIdDesc().stream()
                .map(l -> new LogDto(l.getId(), l.getRole(), l.getQuestion(), l.getToolUsed(), l.getStatus(),
                        l.getTimestamp().toString())).toList();
    }

    // ---------------- text utils ----------------

    private static String normalize(String s) {
        return s == null ? "" : s.toLowerCase().replaceAll("[^a-z0-9@]+", " ").trim().replaceAll("\\s+", " ");
    }

    private static boolean containsWord(String normalizedText, String normalizedTerm) {
        return normalizedTerm.length() > 2 && (" " + normalizedText + " ").contains(" " + normalizedTerm + " ");
    }

    private static boolean containsAny(String normalizedText, List<String> terms) {
        return terms.stream().anyMatch(t -> containsWord(normalizedText, normalize(t)));
    }
}
