package com.sdmit.campuscopilot.auth;

import com.sdmit.campuscopilot.common.ApiException;
import com.sdmit.campuscopilot.security.JwtService;
import com.sdmit.campuscopilot.user.User;
import com.sdmit.campuscopilot.user.UserDto;
import com.sdmit.campuscopilot.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public LoginResponse login(String email, String password) {
        String normalized = email == null ? "" : email.trim().toLowerCase();
        User user = users.findByEmailIgnoreCase(normalized).orElse(null);
        // Same message for unknown email and wrong password so accounts cannot be enumerated.
        if (user == null || !passwordEncoder.matches(password, user.getPasswordHash())) {
            throw ApiException.unauthorized("Invalid email or password");
        }
        if (!user.isActive()) {
            throw ApiException.forbidden("Account deactivated");
        }
        return new LoginResponse(jwtService.generateToken(user), UserDto.from(user));
    }

    public record LoginResponse(String token, UserDto user) {
    }
}
