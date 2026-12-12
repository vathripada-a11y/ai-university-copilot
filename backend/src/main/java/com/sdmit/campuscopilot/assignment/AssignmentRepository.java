package com.sdmit.campuscopilot.assignment;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AssignmentRepository extends JpaRepository<Assignment, Long> {

    List<Assignment> findBySubjectDepartmentAndSubjectSemesterOrderByDueDateAsc(String department, int semester);

    List<Assignment> findByCreatedByIdOrderByDueDateDesc(Long facultyId);
}
