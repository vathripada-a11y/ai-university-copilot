package com.sdmit.campuscopilot.user;

import com.sdmit.campuscopilot.common.ApiException;
import com.sdmit.campuscopilot.notice.NoticeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
@Transactional
public class UserService {

    private static final Pattern EMAIL = Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");

    private final UserRepository users;
    private final NoticeRepository notices;
    private final PasswordEncoder passwordEncoder;

    public record AdminStats(long totalStudents, long totalFaculty, long noticesPublished, long activeUsers) {
    }

    @Transactional(readOnly = true)
    public AdminStats stats() {
        return new AdminStats(users.countByRole(Role.STUDENT), users.countByRole(Role.FACULTY),
                notices.count(), users.countByActiveTrue());
    }

    @Transactional(readOnly = true)
    public List<UserDto> listAll() {
        return users.findAll().stream().map(UserDto::from).toList();
    }

    public UserDto create(String name, String email, String roleName, String password) {
        String cleanName = name == null ? "" : name.trim();
        String cleanEmail = email == null ? "" : email.trim().toLowerCase();
        if (cleanName.isEmpty()) throw ApiException.badRequest("Name is required");
        if (cleanEmail.isEmpty()) throw ApiException.badRequest("Email is required");
        if (!EMAIL.matcher(cleanEmail).matches()) throw ApiException.badRequest("Enter a valid email address");
        Role role = parseRole(roleName);
        if (password == null || password.length() < 6) {
            throw ApiException.badRequest("Password must be at least 6 characters");
        }
        if (users.existsByEmailIgnoreCase(cleanEmail)) throw ApiException.conflict("A user with this email already exists");

        User user = new User();
        user.setName(cleanName);
        user.setEmail(cleanEmail);
        user.setPasswordHash(passwordEncoder.encode(password));
        user.setRole(role);
        user.setActive(true);
        user.setDepartment("ISE");
        if (role == Role.STUDENT) {
            user.setSemester(5);
            user.setSection("A");
        }
        return UserDto.from(users.save(user));
    }

    public UserDto updateRole(Long userId, String roleName) {
        Role role = parseRole(roleName);
        User user = find(userId);
        user.setRole(role);
        return UserDto.from(user);
    }

    public UserDto setActive(Long actingAdminId, Long userId, boolean active) {
        User user = find(userId);
        if (!active && user.getId().equals(actingAdminId)) {
            throw ApiException.badRequest("You cannot deactivate your own account");
        }
        user.setActive(active);
        return UserDto.from(user);
    }

    private User find(Long id) {
        return users.findById(id).orElseThrow(() -> ApiException.notFound("User not found"));
    }

    private Role parseRole(String roleName) {
        try {
            return Role.valueOf(roleName == null ? "" : roleName.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw ApiException.badRequest("Role must be STUDENT, FACULTY or ADMIN");
        }
    }
}
