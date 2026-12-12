package com.sdmit.campuscopilot.user;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(nullable = false, unique = true, length = 150)
    private String email;

    @Column(name = "password_hash", nullable = false, length = 100)
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Role role;

    @Column(nullable = false)
    private boolean active = true;

    @Column(unique = true, length = 20)
    private String usn;

    @Column(nullable = false, length = 60)
    private String department = "ISE";

    private Integer semester;

    @Column(length = 10)
    private String section;

    @Column(length = 120)
    private String designation;

    @Column(length = 30)
    private String phone;

    @Column(length = 500)
    private String avatar;
}
