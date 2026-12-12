package com.sdmit.campuscopilot.notice;

import com.sdmit.campuscopilot.user.User;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;

@Entity
@Table(name = "notices")
@Getter
@Setter
@NoArgsConstructor
public class Notice {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String content;

    /** ALL, STUDENTS, FACULTY or "SECTION A" style. */
    @Column(nullable = false, length = 30)
    private String audience;

    @Column(nullable = false, length = 30)
    private String category = "GENERAL";

    @Column(nullable = false, length = 10)
    private String priority = "MEDIUM";

    @Column(name = "published_date", nullable = false)
    private LocalDate publishedDate;

    @Column(name = "published_by", nullable = false, length = 150)
    private String publishedBy;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "author_id")
    private User author;
}
