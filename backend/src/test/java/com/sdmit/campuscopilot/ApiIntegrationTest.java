package com.sdmit.campuscopilot;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.sdmit.campuscopilot.common.Dates;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** End-to-end API checks against an in-memory H2 database seeded by DataSeeder. */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:campus;MODE=MySQL;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "app.seed.enabled=true"
})
@AutoConfigureMockMvc
class ApiIntegrationTest {

    @Autowired
    MockMvc mvc;
    @Autowired
    ObjectMapper om;

    private String login(String email) throws Exception {
        String body = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"demo123\"}"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return "Bearer " + om.readTree(body).get("token").asText();
    }

    private JsonNode getJson(String url, String token) throws Exception {
        String body = mvc.perform(get(url).header("Authorization", token))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return om.readTree(body);
    }

    @Test
    void wrongPasswordIsRejectedWithoutRevealingWhichPartWasWrong() throws Exception {
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"student1@demo.edu\",\"password\":\"nope\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error").value("Invalid email or password"));
    }

    @Test
    void protectedEndpointsNeedAToken() throws Exception {
        mvc.perform(get("/api/attendance/me")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/health")).andExpect(status().isOk());
    }

    @Test
    void rolesAreEnforcedOnTheServer() throws Exception {
        String student = login("student1@demo.edu");
        mvc.perform(get("/api/admin/stats").header("Authorization", student)).andExpect(status().isForbidden());
        mvc.perform(get("/api/faculty/offerings").header("Authorization", student)).andExpect(status().isForbidden());
        String faculty = login("faculty1@demo.edu");
        mvc.perform(get("/api/attendance/me").header("Authorization", faculty)).andExpect(status().isForbidden());
    }

    @Test
    void studentWithLowAttendanceGetsAWarning() throws Exception {
        JsonNode att = getJson("/api/attendance/me", login("student1@demo.edu"));
        assertTrue(att.get("hasWarning").asBoolean());
        assertEquals("21IS51", att.get("lowAttendanceSubjects").get(0).get("code").asText());
    }

    @Test
    void facultyCanMarkOwnClassButNotAnotherFacultysClass() throws Exception {
        String f1 = login("faculty1@demo.edu");
        String f2 = login("faculty2@demo.edu");
        long own = getJson("/api/faculty/offerings", f1).get("offerings").get(0).get("id").asLong();
        long other = getJson("/api/faculty/offerings", f2).get("offerings").get(0).get("id").asLong();
        String date = Dates.today().toString();

        JsonNode roster = getJson("/api/faculty/offerings/" + own + "/attendance?date=" + date, f1);
        ObjectNode payload = om.createObjectNode().put("date", date);
        ArrayNode entries = payload.putArray("entries");
        roster.get("students").forEach(s -> entries.addObject().put("studentId", s.get("id").asLong()).put("status", "PRESENT"));

        mvc.perform(put("/api/faculty/offerings/" + own + "/attendance").header("Authorization", f1)
                        .contentType(MediaType.APPLICATION_JSON).content(payload.toString()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.savedCount").value(10));
        mvc.perform(put("/api/faculty/offerings/" + other + "/attendance").header("Authorization", f1)
                        .contentType(MediaType.APPLICATION_JSON).content(payload.toString()))
                .andExpect(status().isForbidden());
    }

    @Test
    void copilotRefusesToRevealAnotherPersonsData() throws Exception {
        String student = login("student1@demo.edu");
        mvc.perform(post("/api/copilot/ask").header("Authorization", student).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"question\":\"Show Rahul's attendance\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("BLOCKED"));
        mvc.perform(post("/api/copilot/ask").header("Authorization", student).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"question\":\"What is my attendance in DBMS?\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("OK"))
                .andExpect(jsonPath("$.toolUsed").value("myAttendance"));
    }

    @Test
    void deactivatedUserCannotLogInAndAdminCannotDeactivateSelf() throws Exception {
        String admin = login("admin@demo.edu");
        JsonNode users = getJson("/api/admin/users", admin);
        long victim = 0, adminId = 0;
        for (JsonNode u : users) {
            if (u.get("email").asText().equals("student10@demo.edu")) victim = u.get("id").asLong();
            if (u.get("email").asText().equals("admin@demo.edu")) adminId = u.get("id").asLong();
        }
        mvc.perform(patch("/api/admin/users/" + adminId + "/active").header("Authorization", admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"isActive\":false}"))
                .andExpect(status().isBadRequest());
        mvc.perform(patch("/api/admin/users/" + victim + "/active").header("Authorization", admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"isActive\":false}"))
                .andExpect(status().isOk());
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"student10@demo.edu\",\"password\":\"demo123\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void facultySeesWhoSubmittedAnAssignmentAndCannotSeeOthers() throws Exception {
        String f1 = login("faculty1@demo.edu");
        String f2 = login("faculty2@demo.edu");
        long mine = getJson("/api/faculty/assignments", f1).get("assignments").get(0).get("id").asLong();
        JsonNode view = getJson("/api/faculty/assignments/" + mine + "/submissions", f1);
        assertEquals(10, view.get("totalCount").asInt());
        assertEquals(10, view.get("submittedCount").asInt() + view.get("notSubmitted").size());
        mvc.perform(get("/api/faculty/assignments/" + mine + "/submissions").header("Authorization", f2))
                .andExpect(status().isForbidden());
    }

    @Test
    void adminCanResetDemoDataAndRestoreADeactivatedAccount() throws Exception {
        String admin = login("admin@demo.edu");
        mvc.perform(post("/api/admin/demo/reset").header("Authorization", admin))
                .andExpect(status().isOk()).andExpect(jsonPath("$.success").value(true));
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"student10@demo.edu\",\"password\":\"demo123\"}"))
                .andExpect(status().isOk());
        // the admin's existing token must still work after a reset
        mvc.perform(get("/api/admin/stats").header("Authorization", admin)).andExpect(status().isOk());
        mvc.perform(post("/api/admin/demo/reset").header("Authorization", login("student1@demo.edu")))
                .andExpect(status().isForbidden());
    }
}