package com.sdmit.campuscopilot;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.security.servlet.UserDetailsServiceAutoConfiguration;

@SpringBootApplication(exclude = UserDetailsServiceAutoConfiguration.class)
public class CampusCopilotApplication {

    public static void main(String[] args) {
        SpringApplication.run(CampusCopilotApplication.class, args);
    }
}
