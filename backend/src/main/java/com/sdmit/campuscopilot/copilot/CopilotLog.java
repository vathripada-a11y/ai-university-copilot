package com.sdmit.campuscopilot.copilot;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/** Request metadata for the admin audit page. Answers and user identities are deliberately not stored. */
@Entity
@Table(name = "copilot_logs")
@Getter
@Setter
@NoArgsConstructor
public class CopilotLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 20)
    private String role;

    @Column(nullable = false, length = 600)
    private String question;

    @Column(name = "tool_used", length = 60)
    private String toolUsed;

    /** OK, BLOCKED or UNKNOWN */
    @Column(nullable = false, length = 10)
    private String status;

    @Column(nullable = false)
    private LocalDateTime timestamp;
}
