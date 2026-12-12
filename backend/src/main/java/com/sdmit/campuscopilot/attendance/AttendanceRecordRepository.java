package com.sdmit.campuscopilot.attendance;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;

public interface AttendanceRecordRepository extends JpaRepository<AttendanceRecord, Long> {

    List<AttendanceRecord> findByStudentId(Long studentId);

    List<AttendanceRecord> findBySubjectId(Long subjectId);

    List<AttendanceRecord> findBySubjectIdAndClassDate(Long subjectId, LocalDate classDate);

    boolean existsBySubjectIdAndClassDate(Long subjectId, LocalDate classDate);

    List<AttendanceRecord> findBySubjectIdInAndClassDateBetween(Collection<Long> subjectIds, LocalDate from, LocalDate to);
}
