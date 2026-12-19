package com.sdmit.campuscopilot.config;

import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;

@Component
public class JwtSecretValidator {

    private static final String OLD_COMMITTED_DEFAULT =
            "dev_secret_key_change_in_production_min_256_bits_length_1234567890";

    private final String secret;

    public JwtSecretValidator(@Value("${app.jwt.secret}") String secret) {
        this.secret = secret;
    }

    @PostConstruct
    public void validate() {
        if (secret == null || secret.isBlank()) {
            throw new IllegalStateException("JWT_SECRET must be set to a non-empty value");
        }
        if (secret.equals(OLD_COMMITTED_DEFAULT)) {
            throw new IllegalStateException("JWT_SECRET must not equal the old committed default");
        }
        if (secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException("JWT_SECRET must be at least 32 bytes");
        }
    }
}
