package com.sdmit.campuscopilot.user;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    long countByRole(Role role);

    long countByActiveTrue();

    List<User> findByRoleOrderByName(Role role);

    List<User> findByRoleAndDepartmentAndSemesterAndActiveTrueOrderByUsn(Role role, String department, Integer semester);
}
