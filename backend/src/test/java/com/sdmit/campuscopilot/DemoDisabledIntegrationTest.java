package com.sdmit.campuscopilot;

import com.sdmit.campuscopilot.security.JwtService;
import com.sdmit.campuscopilot.user.Role;
import com.sdmit.campuscopilot.user.User;
import com.sdmit.campuscopilot.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:campus_demo_disabled;MODE=MySQL;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=test_only_db_password",
        "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "app.demo.enabled=false",
        "JWT_SECRET=test_only_jwt_secret_at_least_32_bytes_long",
        "DB_URL=jdbc:h2:mem:campus_demo_disabled;MODE=MySQL;DB_CLOSE_DELAY=-1",
        "DB_USER=sa",
        "DB_PASSWORD=test_only_db_password"
})
@AutoConfigureMockMvc
class DemoDisabledIntegrationTest {

    @Autowired
    MockMvc mvc;
    @Autowired
    UserRepository users;
    @Autowired
    JwtService jwtService;

    @Test
    void demoResetIs404ForAdminAndNoDemoUsersAreSeeded() throws Exception {
        assertTrue(users.findByEmailIgnoreCase("student1@demo.edu").isEmpty());
        assertTrue(users.findByEmailIgnoreCase("admin@demo.edu").isEmpty());

        User admin = new User();
        admin.setName("Manual Admin");
        admin.setEmail("manual-admin@example.edu");
        admin.setPasswordHash("unused");
        admin.setRole(Role.ADMIN);
        admin.setDepartment("ISE");
        admin.setActive(true);
        users.saveAndFlush(admin);

        assertTrue(users.findAll().stream().noneMatch(u -> u.getEmail().endsWith("@demo.edu")));

        mvc.perform(post("/api/admin/demo/reset")
                        .header("Authorization", "Bearer " + jwtService.generateToken(admin)))
                .andExpect(status().isNotFound());
    }
}
