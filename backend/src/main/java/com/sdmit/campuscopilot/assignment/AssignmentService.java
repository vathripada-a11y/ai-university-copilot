package com.sdmit.campuscopilot.assignment;

import com.sdmit.campuscopilot.academic.Subject;
import com.sdmit.campuscopilot.academic.SubjectRepository;
import com.sdmit.campuscopilot.common.ApiException;
import com.sdmit.campuscopilot.common.Dates;
import com.sdmit.campuscopilot.user.Role;
import com.sdmit.campuscopilot.user.User;
import com.sdmit.campuscopilot.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class AssignmentService {

    private final AssignmentRepository assignments;
    private final SubmissionRepository submissions;
    private final SubjectRepository subjects;
    private final UserRepository users;

    public record StudentAssignment(Long id, Long subjectId, String subject, String code, String title,
                                    String description, String dueDate, Integer totalMarks, String facultyName,
                                    String status, String submissionText, String fileName,
                                    String submittedAt) {
    }

    public record MyAssignments(List<StudentAssignment> assignments, long pendingCount, long overdueCount,
                                long submittedCount, long totalCount) {
    }

    public record FacultyAssignment(Long id, Long subjectId, String subject, String code, String title,
                                    String description, String dueDate, Integer totalMarks, String facultyName,
                                    long submittedCount, long totalCount) {
    }

    public record FacultyAssignments(List<FacultyAssignment> assignments, int totalCreated) {
    }

    public record SubmitResult(Long id, String status) {
    }

    public record SubmissionRow(Long studentId, String name, String usn, String submittedAt, String status,
                                String text, String fileName) {
    }

    public record MissingRow(Long studentId, String name, String usn) {
    }

    public record SubmissionsView(Long assignmentId, long submittedCount, long totalCount, long onTimeCount,
                                  long lateCount, List<SubmissionRow> submissions, List<MissingRow> notSubmitted) {
    }

    public record CreateRequest(Long subjectId, String title, String description, String deadline, Integer totalMarks) {
    }

    @Transactional(readOnly = true)
    public MyAssignments mine(Long studentId) {
        User student = users.findById(studentId).orElseThrow(() -> ApiException.unauthorized("Unauthenticated"));
        Map<Long, Submission> done = submissions.findByStudentId(studentId).stream()
                .collect(Collectors.toMap(s -> s.getAssignment().getId(), Function.identity(), (a, b) -> a));
        LocalDate today = Dates.today();

        List<StudentAssignment> list = assignments
                .findBySubjectDepartmentAndSubjectSemesterOrderByDueDateAsc(student.getDepartment(),
                        student.getSemester() == null ? 0 : student.getSemester())
                .stream().map(a -> {
                    Submission sub = done.get(a.getId());
                    String status = sub != null ? sub.getStatus() : (a.getDueDate().isBefore(today) ? "OVERDUE" : "PENDING");
                    return new StudentAssignment(a.getId(), a.getSubject().getId(), a.getSubject().getName(),
                            a.getSubject().getCode(), a.getTitle(), a.getDescription(), a.getDueDate().toString(),
                            a.getTotalMarks(), a.getCreatedBy().getName(), status,
                            sub == null || sub.getText() == null ? "" : sub.getText(),
                            sub == null || sub.getFileName() == null ? "" : sub.getFileName(),
                            sub == null ? null : sub.getSubmittedAt().toString());
                }).toList();

        return new MyAssignments(list, count(list, "PENDING"), count(list, "OVERDUE"),
                list.stream().filter(a -> a.status().equals("SUBMITTED") || a.status().equals("LATE")).count(),
                list.size());
    }

    private long count(List<StudentAssignment> list, String status) {
        return list.stream().filter(a -> a.status().equals(status)).count();
    }

    public SubmitResult submit(Long studentId, Long assignmentId, String text, String fileName) {
        Assignment assignment = assignments.findById(assignmentId)
                .orElseThrow(() -> ApiException.notFound("Assignment not found"));
        User student = users.findById(studentId).orElseThrow(() -> ApiException.unauthorized("Unauthenticated"));
        Subject subject = assignment.getSubject();
        if (!subject.getDepartment().equals(student.getDepartment())
                || student.getSemester() == null || subject.getSemester() != student.getSemester()) {
            throw ApiException.forbidden("Unauthorized: this assignment is not for your class.");
        }
        String cleanText = text == null ? "" : text.trim();
        String cleanFile = fileName == null ? "" : fileName.trim();
        if (cleanText.isEmpty() && cleanFile.isEmpty()) {
            throw ApiException.badRequest("Add some text or a file name before submitting");
        }
        if (submissions.findByAssignmentIdAndStudentId(assignmentId, studentId).isPresent()) {
            throw ApiException.conflict("You have already submitted this assignment");
        }

        Submission sub = new Submission();
        sub.setAssignment(assignment);
        sub.setStudent(student);
        sub.setText(cleanText.isEmpty() ? null : cleanText);
        sub.setFileName(cleanFile.isEmpty() ? null : cleanFile);
        sub.setStatus(assignment.getDueDate().isBefore(Dates.today()) ? "LATE" : "SUBMITTED");
        sub.setSubmittedAt(Dates.now());
        submissions.save(sub);
        return new SubmitResult(assignmentId, sub.getStatus());
    }

    @Transactional(readOnly = true)
    public FacultyAssignments facultyList(Long facultyId) {
        List<FacultyAssignment> list = assignments.findByCreatedByIdOrderByDueDateDesc(facultyId).stream().map(a -> {
            Subject s = a.getSubject();
            long total = users.findByRoleAndDepartmentAndSemesterAndActiveTrueOrderByUsn(Role.STUDENT,
                    s.getDepartment(), s.getSemester()).size();
            return new FacultyAssignment(a.getId(), s.getId(), s.getName(), s.getCode(), a.getTitle(),
                    a.getDescription(), a.getDueDate().toString(), a.getTotalMarks(), a.getCreatedBy().getName(),
                    submissions.countByAssignmentId(a.getId()), total);
        }).toList();
        return new FacultyAssignments(list, list.size());
    }

    @Transactional(readOnly = true)
    public SubmissionsView submissionsFor(Long facultyId, Long assignmentId) {
        Assignment a = assignments.findById(assignmentId)
                .orElseThrow(() -> ApiException.notFound("Assignment not found"));
        Subject s = a.getSubject();
        if (!s.getFaculty().getId().equals(facultyId)) {
            throw ApiException.forbidden("You can only view submissions for assignments of your own offerings.");
        }
        Map<Long, Submission> byStudent = submissions.findByAssignmentId(assignmentId).stream()
                .collect(Collectors.toMap(x -> x.getStudent().getId(), Function.identity(), (x, y) -> x));
        List<SubmissionRow> done = new java.util.ArrayList<>();
        List<MissingRow> missing = new java.util.ArrayList<>();
        for (User u : users.findByRoleAndDepartmentAndSemesterAndActiveTrueOrderByUsn(Role.STUDENT,
                s.getDepartment(), s.getSemester())) {
            Submission sub = byStudent.get(u.getId());
            if (sub == null) {
                missing.add(new MissingRow(u.getId(), u.getName(), u.getUsn()));
            } else {
                done.add(new SubmissionRow(u.getId(), u.getName(), u.getUsn(), sub.getSubmittedAt().toString(),
                        sub.getStatus(), sub.getText() == null ? "" : sub.getText(),
                        sub.getFileName() == null ? "" : sub.getFileName()));
            }
        }
        long late = done.stream().filter(r -> r.status().equals("LATE")).count();
        return new SubmissionsView(assignmentId, done.size(), done.size() + missing.size(), done.size() - late, late,
                done, missing);
    }

    public FacultyAssignment create(Long facultyId, CreateRequest r) {
        Subject subject = subjects.findById(r.subjectId() == null ? -1L : r.subjectId())
                .orElseThrow(() -> ApiException.badRequest("Select a valid subject"));
        if (!subject.getFaculty().getId().equals(facultyId)) {
            throw ApiException.forbidden("Unauthorized: this subject is not assigned to you.");
        }
        String title = r.title() == null ? "" : r.title().trim();
        if (title.isEmpty()) throw ApiException.badRequest("Title is required");
        LocalDate deadline;
        try {
            deadline = LocalDate.parse(r.deadline() == null ? "" : r.deadline().trim());
        } catch (DateTimeParseException ex) {
            throw ApiException.badRequest("Deadline must be a real date in YYYY-MM-DD format");
        }
        if (deadline.isBefore(Dates.today())) throw ApiException.badRequest("Deadline cannot be in the past");

        Assignment a = new Assignment();
        a.setSubject(subject);
        a.setCreatedBy(subject.getFaculty());
        a.setTitle(title);
        a.setDescription(r.description() == null ? "" : r.description().trim());
        a.setDueDate(deadline);
        a.setTotalMarks(r.totalMarks());
        a = assignments.save(a);
        return new FacultyAssignment(a.getId(), subject.getId(), subject.getName(), subject.getCode(), a.getTitle(),
                a.getDescription(), a.getDueDate().toString(), a.getTotalMarks(), subject.getFaculty().getName(), 0,
                users.findByRoleAndDepartmentAndSemesterAndActiveTrueOrderByUsn(Role.STUDENT, subject.getDepartment(),
                        subject.getSemester()).size());
    }
}
