package com.sdmit.campuscopilot.academic;

import com.sdmit.campuscopilot.user.User;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** A course offering. Students of the same department + semester are enrolled in it. */
@Entity
@Table(name = "subjects")
@Getter
@Setter
@NoArgsConstructor
public class Subject {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 20)
    private String code;

    @Column(nullable = false, length = 150)
    private String name;

    @Column(name = "short_name", length = 40)
    private String shortName;

    @Column(nullable = false)
    private int credits;

    @Column(nullable = false, length = 60)
    private String department;

    @Column(nullable = false)
    private int semester;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "faculty_id", nullable = false)
    private User faculty;
}
