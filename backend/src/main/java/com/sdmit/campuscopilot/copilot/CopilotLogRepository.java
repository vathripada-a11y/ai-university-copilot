package com.sdmit.campuscopilot.copilot;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CopilotLogRepository extends JpaRepository<CopilotLog, Long> {

    List<CopilotLog> findTop200ByOrderByTimestampDescIdDesc();
}
