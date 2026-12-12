package com.sdmit.campuscopilot.academic;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SubjectRepository extends JpaRepository<Subject, Long> {

    List<Subject> findByDepartmentAndSemesterOrderByCode(String department, int semester);

    List<Subject> findByFacultyIdOrderByCode(Long facultyId);
}
