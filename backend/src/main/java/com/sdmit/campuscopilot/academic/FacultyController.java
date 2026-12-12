package com.sdmit.campuscopilot.academic;

import com.sdmit.campuscopilot.attendance.AttendanceService;
import com.sdmit.campuscopilot.security.AuthUser;
import com.sdmit.campuscopilot.user.Role;
import com.sdmit.campuscopilot.user.User;
import com.sdmit.campuscopilot.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

/** The subjects a faculty member teaches, and each one's student roster with attendance percentages. */
@RestController
@RequestMapping("/api/faculty")
@PreAuthorize("hasRole('FACULTY')")
@RequiredArgsConstructor
public class FacultyController {

    private final SubjectRepository subjects;
    private final UserRepository users;
    private final AttendanceService attendance;

    public record Offering(Long id, String code, String name, String shortName, int credits, int semester,
                           String department, long studentCount) {
    }

    public record OfferingList(List<Offering> offerings, int count) {
    }

    public record RosterStudent(Long id, String name, String usn, double attendancePercentage) {
    }

    public record OfferingRoster(Offering offering, List<RosterStudent> students) {
    }

    private Offering toOffering(Subject s, long students) {
        return new Offering(s.getId(), s.getCode(), s.getName(), s.getShortName(), s.getCredits(), s.getSemester(),
                s.getDepartment(), students);
    }

    @GetMapping("/offerings")
    @Transactional(readOnly = true)
    public OfferingList offerings(@AuthenticationPrincipal AuthUser me) {
        List<Offering> list = subjects.findByFacultyIdOrderByCode(me.id()).stream()
                .map(s -> toOffering(s, users.findByRoleAndDepartmentAndSemesterAndActiveTrueOrderByUsn(
                        Role.STUDENT, s.getDepartment(), s.getSemester()).size()))
                .toList();
        return new OfferingList(list, list.size());
    }

    @GetMapping("/offerings/{subjectId}/roster")
    @Transactional(readOnly = true)
    public OfferingRoster roster(@AuthenticationPrincipal AuthUser me, @PathVariable Long subjectId) {
        Subject subject = attendance.requireOwnedSubject(me.id(), subjectId);
        Map<Long, Double> percentages = attendance.studentPercentages(subject);
        List<RosterStudent> students = users.findByRoleAndDepartmentAndSemesterAndActiveTrueOrderByUsn(
                        Role.STUDENT, subject.getDepartment(), subject.getSemester()).stream()
                .map((User u) -> new RosterStudent(u.getId(), u.getName(), u.getUsn(),
                        percentages.getOrDefault(u.getId(), 0.0)))
                .toList();
        return new OfferingRoster(toOffering(subject, students.size()), students);
    }
}
