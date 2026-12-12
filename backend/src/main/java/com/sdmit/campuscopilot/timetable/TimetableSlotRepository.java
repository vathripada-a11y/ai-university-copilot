package com.sdmit.campuscopilot.timetable;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.DayOfWeek;
import java.util.List;

public interface TimetableSlotRepository extends JpaRepository<TimetableSlot, Long> {

    List<TimetableSlot> findByFacultyId(Long facultyId);

    List<TimetableSlot> findByFacultyIdAndDayOfWeek(Long facultyId, DayOfWeek dayOfWeek);

    List<TimetableSlot> findBySubjectDepartmentAndSubjectSemester(String department, int semester);

    List<TimetableSlot> findByDayOfWeek(DayOfWeek dayOfWeek);

    boolean existsBySubjectIdAndDayOfWeek(Long subjectId, DayOfWeek dayOfWeek);
}
