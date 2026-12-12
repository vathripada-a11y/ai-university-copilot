package com.sdmit.campuscopilot.config;

import com.sdmit.campuscopilot.academic.Subject;
import com.sdmit.campuscopilot.academic.SubjectRepository;
import com.sdmit.campuscopilot.assignment.Assignment;
import com.sdmit.campuscopilot.assignment.AssignmentRepository;
import com.sdmit.campuscopilot.assignment.Submission;
import com.sdmit.campuscopilot.assignment.SubmissionRepository;
import com.sdmit.campuscopilot.attendance.AttendanceRecord;
import com.sdmit.campuscopilot.attendance.AttendanceRecordRepository;
import com.sdmit.campuscopilot.attendance.AttendanceStatus;
import com.sdmit.campuscopilot.common.ApiException;
import com.sdmit.campuscopilot.common.Dates;
import com.sdmit.campuscopilot.copilot.CopilotLogRepository;
import com.sdmit.campuscopilot.notice.Notice;
import com.sdmit.campuscopilot.notice.NoticeRepository;
import com.sdmit.campuscopilot.timetable.TimetableSlot;
import com.sdmit.campuscopilot.timetable.TimetableSlotRepository;
import com.sdmit.campuscopilot.user.Role;
import com.sdmit.campuscopilot.user.User;
import com.sdmit.campuscopilot.user.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * Loads the same demo data the frontend mock used (ISE, 5th sem, Section A) on first start, when the users
 * table is empty. All demo accounts use the password "demo123". Disable with SEED_ENABLED=false.
 */
@Component
public class DataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);
    private static final String DEMO_PASSWORD = "demo123";

    private final UserRepository users;
    private final SubjectRepository subjects;
    private final TimetableSlotRepository slots;
    private final AttendanceRecordRepository attendance;
    private final AssignmentRepository assignments;
    private final SubmissionRepository submissions;
    private final NoticeRepository notices;
    private final CopilotLogRepository copilotLogs;
    private final PasswordEncoder encoder;
    private final boolean enabled;

    public DataSeeder(UserRepository users, SubjectRepository subjects, TimetableSlotRepository slots,
                      AttendanceRecordRepository attendance, AssignmentRepository assignments,
                      SubmissionRepository submissions, NoticeRepository notices, CopilotLogRepository copilotLogs,
                      PasswordEncoder encoder,
                      @Value("${app.seed.enabled:true}") boolean enabled) {
        this.users = users;
        this.subjects = subjects;
        this.slots = slots;
        this.attendance = attendance;
        this.assignments = assignments;
        this.submissions = submissions;
        this.notices = notices;
        this.copilotLogs = copilotLogs;
        this.encoder = encoder;
        this.enabled = enabled;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (!enabled || users.count() > 0) return;
        log.info("Seeding demo data...");

        String hash = encoder.encode(DEMO_PASSWORD);
        User meera = faculty("Dr. Meera K", "faculty1@demo.edu", "Associate Professor", "+91 94481 44501", hash);
        User suresh = faculty("Prof. Suresh B", "faculty2@demo.edu", "Assistant Professor", "+91 94481 44502", hash);
        admin(hash);

        String[][] studentRows = {
                {"Ananya Rao", "student1@demo.edu", "4SU24IS101"}, {"Rahul Shetty", "student2@demo.edu", "4SU24IS102"},
                {"Sneha Bhat", "student3@demo.edu", "4SU24IS103"}, {"Karthik Pai", "student4@demo.edu", "4SU24IS104"},
                {"Pooja Hegde", "student5@demo.edu", "4SU24IS105"}, {"Varun Nayak", "student6@demo.edu", "4SU24IS106"},
                {"Deepa Kulal", "student7@demo.edu", "4SU24IS107"}, {"Manoj Gowda", "student8@demo.edu", "4SU24IS108"},
                {"Tanvi Shenoy", "student9@demo.edu", "4SU24IS109"}, {"Aditya Acharya", "student10@demo.edu", "4SU24IS110"}};
        List<User> students = new ArrayList<>();
        for (int i = 0; i < studentRows.length; i++) {
            User u = new User();
            u.setName(studentRows[i][0]);
            u.setEmail(studentRows[i][1]);
            u.setUsn(studentRows[i][2]);
            u.setPasswordHash(hash);
            u.setRole(Role.STUDENT);
            u.setDepartment("ISE");
            u.setSemester(5);
            u.setSection("A");
            u.setPhone("+91 98451 123" + String.format("%02d", i + 1));
            students.add(users.save(u));
        }

        Subject dbms = subject("21IS51", "Database Management Systems", "DBMS", 4, meera);
        Subject cn = subject("21IS52", "Computer Networks", "CN", 4, suresh);
        Subject se = subject("21IS53", "Software Engineering", "SE", 3, meera);
        Subject at = subject("21IS54", "Automata Theory & Computability", "Automata", 3, suresh);
        Subject mp = subject("21ISP55", "Mini Project in ISE", "Mini Project", 2, meera);
        List<Subject> allSubjects = List.of(dbms, cn, se, at, mp);

        seedActivity(students, allSubjects);
        log.info("Demo data ready. Log in with e.g. student1@demo.edu / {}", DEMO_PASSWORD);
    }

    private void seedActivity(List<User> students, List<Subject> s) {
        seedTimetable(s.get(0), s.get(1), s.get(2), s.get(3), s.get(4));
        seedAttendance(students, s);
        seedAssignmentsAndSubmissions(students, s.get(0), s.get(1), s.get(2), s.get(3), s.get(4));
        seedNotices();
    }

    /**
     * "Reset demo data" button: wipes attendance, assignments, submissions, timetable, notices and Copilot logs,
     * deletes users created after seeding, restores the seeded accounts' roles/active flags, then re-seeds the
     * activity data. Seeded user ids are kept, so the admin's current login stays valid.
     */
    @Transactional
    public void reset() {
        if (!enabled) throw ApiException.badRequest("Demo data reset is disabled on this server");
        submissions.deleteAllInBatch();
        assignments.deleteAllInBatch();
        attendance.deleteAllInBatch();
        slots.deleteAllInBatch();
        notices.deleteAllInBatch();
        copilotLogs.deleteAllInBatch();

        List<User> students = new ArrayList<>();
        for (User u : users.findAll()) {
            String email = u.getEmail();
            boolean student = email.matches("student([1-9]|10)@demo\\.edu");
            boolean faculty = email.matches("faculty[12]@demo\\.edu");
            boolean admin = email.equals("admin@demo.edu");
            if (!student && !faculty && !admin) {
                users.delete(u);
                continue;
            }
            u.setRole(student ? Role.STUDENT : faculty ? Role.FACULTY : Role.ADMIN);
            u.setActive(true);
            if (student) students.add(u);
        }
        users.flush();
        students.sort(java.util.Comparator.comparing(User::getUsn));
        List<Subject> allSubjects = new ArrayList<>(subjects.findAll());
        allSubjects.sort(java.util.Comparator.comparing(Subject::getCode));
        seedActivity(students, allSubjects);
        log.info("Demo data reset");
    }

    private User faculty(String name, String email, String designation, String phone, String hash) {
        User u = new User();
        u.setName(name);
        u.setEmail(email);
        u.setPasswordHash(hash);
        u.setRole(Role.FACULTY);
        u.setDesignation(designation);
        u.setPhone(phone);
        u.setDepartment("ISE");
        return users.save(u);
    }

    private void admin(String hash) {
        User u = new User();
        u.setName("SDMIT Admin Office");
        u.setEmail("admin@demo.edu");
        u.setPasswordHash(hash);
        u.setRole(Role.ADMIN);
        u.setDesignation("Academic Dean & Chief Administrator");
        u.setDepartment("ISE / Institutional Administration");
        u.setPhone("+91 8256 236221");
        users.save(u);
    }

    private Subject subject(String code, String name, String shortName, int credits, User faculty) {
        Subject s = new Subject();
        s.setCode(code);
        s.setName(name);
        s.setShortName(shortName);
        s.setCredits(credits);
        s.setDepartment("ISE");
        s.setSemester(5);
        s.setFaculty(faculty);
        return subjects.save(s);
    }

    private void slot(DayOfWeek day, String start, String end, Subject subject, String room) {
        TimetableSlot t = new TimetableSlot();
        t.setDayOfWeek(day);
        t.setStartTime(LocalTime.parse(start));
        t.setEndTime(LocalTime.parse(end));
        t.setSubject(subject);
        t.setFaculty(subject.getFaculty());
        t.setRoom(room);
        slots.save(t);
    }

    private void seedTimetable(Subject dbms, Subject cn, Subject se, Subject at, Subject mp) {
        String lh = "LH-201";
        // Monday
        slot(DayOfWeek.MONDAY, "09:00", "10:00", dbms, lh);
        slot(DayOfWeek.MONDAY, "10:00", "11:00", cn, lh);
        slot(DayOfWeek.MONDAY, "11:15", "12:15", se, lh);
        slot(DayOfWeek.MONDAY, "12:15", "13:15", at, lh);
        slot(DayOfWeek.MONDAY, "14:00", "16:00", dbms, "Database Lab (CS-02)");
        // Tuesday
        slot(DayOfWeek.TUESDAY, "09:00", "10:00", cn, lh);
        slot(DayOfWeek.TUESDAY, "10:00", "11:00", se, lh);
        slot(DayOfWeek.TUESDAY, "11:15", "12:15", dbms, lh);
        slot(DayOfWeek.TUESDAY, "12:15", "13:15", at, lh);
        slot(DayOfWeek.TUESDAY, "14:00", "16:00", cn, "Networks Lab (CS-04)");
        // Wednesday
        slot(DayOfWeek.WEDNESDAY, "09:00", "10:00", at, lh);
        slot(DayOfWeek.WEDNESDAY, "10:00", "11:00", dbms, lh);
        slot(DayOfWeek.WEDNESDAY, "11:15", "12:15", se, lh);
        slot(DayOfWeek.WEDNESDAY, "12:15", "13:15", cn, lh);
        slot(DayOfWeek.WEDNESDAY, "14:00", "16:00", mp, "Project Lab (ISE-01)");
        // Thursday
        slot(DayOfWeek.THURSDAY, "09:00", "10:00", se, lh);
        slot(DayOfWeek.THURSDAY, "10:00", "11:00", cn, lh);
        slot(DayOfWeek.THURSDAY, "11:15", "12:15", dbms, lh);
        slot(DayOfWeek.THURSDAY, "12:15", "13:15", at, lh);
        // Friday
        slot(DayOfWeek.FRIDAY, "09:00", "10:00", dbms, lh);
        slot(DayOfWeek.FRIDAY, "10:00", "11:00", at, lh);
        slot(DayOfWeek.FRIDAY, "11:15", "12:15", cn, lh);
        slot(DayOfWeek.FRIDAY, "12:15", "13:15", se, lh);
        slot(DayOfWeek.FRIDAY, "14:00", "16:00", mp, "Project Lab (ISE-01)");
        // Saturday
        slot(DayOfWeek.SATURDAY, "09:00", "10:00", cn, lh);
        slot(DayOfWeek.SATURDAY, "10:00", "11:00", dbms, lh);
        slot(DayOfWeek.SATURDAY, "11:15", "12:15", at, lh);
    }

    /**
     * Builds real per-class records so percentages are computed, not stored. Ananya has 22/32 in DBMS (68.8%,
     * below the 75% warning). Everyone else gets a small deterministic number of absences. "Today" is left
     * unmarked so faculty see pending classes to mark.
     */
    private void seedAttendance(List<User> students, List<Subject> allSubjects) {
        // attended-per-subject for the two students the demo calls out, same order as allSubjects
        Map<Integer, int[]> fixed = Map.of(
                0, new int[]{22, 28, 29, 26, 15},
                1, new int[]{28, 30, 27, 29, 16});
        List<AttendanceRecord> batch = new ArrayList<>();
        for (int sIdx = 0; sIdx < allSubjects.size(); sIdx++) {
            Subject subject = allSubjects.get(sIdx);
            int total = sIdx == 4 ? 16 : 32;
            List<LocalDate> dates = classDates(total);
            for (int stu = 0; stu < students.size(); stu++) {
                int attended = fixed.containsKey(stu)
                        ? fixed.get(stu)[sIdx]
                        : total - ((stu * 3 + sIdx * 2) % 7);
                int absent = total - attended;
                boolean[] isAbsent = new boolean[total];
                for (int k = 0; k < absent; k++) isAbsent[(stu * 3 + k * 5) % total] = true; // 5 is coprime to 16 and 32
                for (int d = 0; d < total; d++) {
                    AttendanceRecord r = new AttendanceRecord();
                    r.setStudent(students.get(stu));
                    r.setSubject(subject);
                    r.setClassDate(dates.get(d));
                    r.setStatus(isAbsent[d] ? AttendanceStatus.ABSENT : AttendanceStatus.PRESENT);
                    batch.add(r);
                }
            }
        }
        attendance.saveAll(batch);
    }

    /** The last `count` Mon-Sat dates before today (today itself stays unmarked). */
    private List<LocalDate> classDates(int count) {
        List<LocalDate> dates = new ArrayList<>();
        LocalDate d = Dates.today().minusDays(1);
        while (dates.size() < count) {
            if (d.getDayOfWeek() != DayOfWeek.SUNDAY) dates.add(d);
            d = d.minusDays(1);
        }
        return dates;
    }

    private Assignment assignment(Subject subject, String title, String description, int dueInDays, int marks) {
        Assignment a = new Assignment();
        a.setSubject(subject);
        a.setCreatedBy(subject.getFaculty());
        a.setTitle(title);
        a.setDescription(description);
        a.setDueDate(Dates.today().plusDays(dueInDays));
        a.setTotalMarks(marks);
        return assignments.save(a);
    }

    private void submit(Assignment a, User student) {
        Submission s = new Submission();
        s.setAssignment(a);
        s.setStudent(student);
        s.setText("Submitted solution for: " + a.getTitle());
        s.setStatus("SUBMITTED");
        s.setSubmittedAt(Dates.now().minusDays(1));
        submissions.save(s);
    }

    private void seedAssignmentsAndSubmissions(List<User> students, Subject dbms, Subject cn, Subject se, Subject at, Subject mp) {
        Assignment a1 = assignment(dbms, "ER Modeling and Complex SQL Queries",
                "Design the relational schema and write SQL queries for University Library DB with nested subqueries and joins.", 3, 25);
        Assignment a2 = assignment(dbms, "Normalization (1NF to BCNF) Case Study",
                "Analyze sample unnormalized relational tables from a healthcare system and decompose them into BCNF.", -2, 20);
        Assignment a3 = assignment(cn, "Socket Programming & Subnetting Problem Set",
                "Implement a TCP Client-Server echo application in Python/Java and solve CIDR questions.", 5, 30);
        Assignment a4 = assignment(cn, "Wireshark Packet Analysis Lab Report",
                "Capture and inspect HTTP, DNS, and TCP handshake packets. Submit screenshot log with analysis.", -6, 20);
        Assignment a5 = assignment(se, "SRS Document for AI Campus Platform",
                "Prepare IEEE 830 compliant Software Requirements Specification for the semester mini project modules.", 8, 30);
        Assignment a6 = assignment(se, "Agile Sprint Planning & User Story Mapping",
                "Document 10 user stories with acceptance criteria, story points, and sprint backlog arrangement.", -10, 25);
        Assignment a7 = assignment(at, "DFA, NFA and Regular Expressions Assignment",
                "Construct minimum state DFAs for given formal languages and convert NFA with epsilon transitions to DFA.", 12, 25);
        assignment(mp, "Phase 1 Architecture & API Specifications",
                "Submit system architectural diagrams, module decomposition, and OpenAPI contracts for the mini project.", 4, 50);

        // Ananya (index 0): submitted the two old ones; asg-1 pending, asg-2 overdue (the demo's warning case)
        submit(a4, students.get(0));
        submit(a6, students.get(0));
        // Rahul and a few classmates: submitted everything already due plus a couple of upcoming ones
        for (int i = 1; i <= 5; i++) {
            for (Assignment a : List.of(a1, a2, a4, a6, a7)) submit(a, students.get(i));
        }
        // a3, a5 and the mini-project assignment stay pending for everyone
    }

    private void notice(String title, String content, String audience, String category, String priority,
                        int daysAgo, String by) {
        Notice n = new Notice();
        n.setTitle(title);
        n.setContent(content);
        n.setAudience(audience);
        n.setCategory(category);
        n.setPriority(priority);
        n.setPublishedDate(Dates.today().minusDays(daysAgo));
        n.setPublishedBy(by);
        notices.save(n);
    }

    private void seedNotices() {
        notice("Mandatory 75% Attendance Compliance Notice",
                "All students are strictly advised to maintain minimum 75% attendance in each course as mandated by VTU regulations. Students with attendance shortages will not be eligible to appear for semester end examinations.",
                "STUDENTS", "ACADEMIC", "HIGH", 1, "Academic Dean Office");
        notice("ISE 5th Sem Section A: Special DBMS Remedial Session",
                "A supplementary revision session on SQL Subqueries and Indexing will be conducted for Section A students this Saturday from 10:00 AM in LH-201. Attendance is mandatory for students with queries.",
                "SECTION A", "DEPARTMENT", "MEDIUM", 2, "Dr. Meera K (Course Coordinator)");
        notice("Faculty Meeting: CIE-1 Question Paper Scrutiny",
                "All teaching faculty of the Department of ISE are requested to attend the Continuous Internal Evaluation scrutiny committee meeting in the Department Conference Hall on Wednesday at 4:15 PM.",
                "FACULTY", "FACULTY_INTERNAL", "HIGH", 3, "HOD - Information Science & Engineering");
        notice("Campus Wi-Fi & IT Infrastructure Maintenance Schedule",
                "Routine scheduled maintenance of core network switches and server infrastructure will occur on Sunday between 06:00 AM and 10:00 AM. Internet access across campus may face intermittent disruption.",
                "ALL", "CAMPUS", "LOW", 4, "Network & System Administration Cell");
        notice("Mini Project Phase 1 Synopsis Submission Guidelines",
                "5th-semester students must upload approved project synopses along with guide endorsement signatures through the portal by next Friday.",
                "SECTION A", "ACADEMIC", "MEDIUM", 5, "Mini Project Committee - ISE");
        notice("Institution Day & Annual Tech Fest Planning Committee Notice",
                "Nominations are open for student representatives and faculty advisors for the upcoming annual SDMIT Technical Symposium. Interested members can submit expression of interest to the dean office.",
                "ALL", "GENERAL", "LOW", 7, "Office of the Principal");
    }
}
