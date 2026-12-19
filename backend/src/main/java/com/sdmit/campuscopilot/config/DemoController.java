package com.sdmit.campuscopilot.config;

import lombok.RequiredArgsConstructor;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
@ConditionalOnProperty(name = "app.demo.enabled", havingValue = "true")
@RequiredArgsConstructor
public class DemoController {

    private final DataSeeder dataSeeder;

    @PostMapping("/demo/reset")
    public java.util.Map<String, Boolean> resetDemo() {
        dataSeeder.reset();
        return java.util.Map.of("success", true);
    }
}
