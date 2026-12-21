package com.pathwise.backend;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.web.context.WebApplicationContext;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = "pathwise.auth.student-email-verification-required=false")
class SecurityAuthorizationTest {
    @Autowired WebApplicationContext context;
    @Autowired com.pathwise.backend.repository.UserRepository users;

    @org.junit.jupiter.api.BeforeEach
    void seedStudent() {
        var student = users.findByEmail("student@example.test").orElseGet(() ->
            com.pathwise.backend.entity.User.builder().email("student@example.test").build());
        student.setRole("USER");
        student.setEmailVerified(true);
        student.setAccountLocked(false);
        student.setPasswordHash("test-only-placeholder");
        users.save(student);
    }

    @Test
    void deletedAccountSessionIsRejected() throws Exception {
        MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build()
            .perform(get("/api/user/preference").with(user("missing@example.test").roles("USER")))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void guestCannotReadAdminDocuments() throws Exception {
        MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build()
            .perform(get("/api/admin/documents")).andExpect(status().isUnauthorized());
    }

    @Test
    void unverifiedStudentSessionCanReadProfileButNotAdminData() throws Exception {
        var student = users.findByEmail("student@example.test").orElseThrow();
        student.setEmailVerified(false);
        users.save(student);
        var mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        mvc.perform(get("/api/auth/me").with(user("student@example.test").roles("USER")))
            .andExpect(status().isOk()).andExpect(jsonPath("$.data.user.emailVerified").value(false));
        mvc.perform(get("/api/admin/documents").with(user("student@example.test").roles("USER")))
            .andExpect(status().isForbidden());
        student.setAccountLocked(true);
        users.save(student);
        mvc.perform(get("/api/auth/me").with(user("student@example.test").roles("USER")))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void studentCannotReadAdminDocuments() throws Exception {
        MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build()
            .perform(get("/api/admin/documents").with(user("student@example.test").roles("USER")))
            .andExpect(status().isForbidden());
    }

    @Test
    void loginRequiresCsrf() throws Exception {
        MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build()
            .perform(post("/api/auth/login").contentType("application/json").content("{}"))
            .andExpect(status().isForbidden());
    }

    @Test
    void guestCannotReadProfile() throws Exception {
        MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build()
            .perform(get("/api/user/preference")).andExpect(status().isUnauthorized());
    }
    @Test
    void studentCannotIndexHandbook() throws Exception {
        MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build()
            .perform(post("/api/advisor/index/00000000-0000-0000-0000-000000000001")
                .with(user("student@example.test").roles("USER")).with(csrf()))
            .andExpect(status().isForbidden());
    }

    @Test
    void guestChatRequiresCsrf() throws Exception {
        MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build()
            .perform(post("/api/chat/message").contentType("application/json").content("{}"))
            .andExpect(status().isForbidden());
    }
    @Test
    void anonymousPersonalEndpointsRequireLogin() throws Exception {
        var mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        for (String path : new String[]{"/api/saved-courses", "/api/after-al/results", "/api/chat/history/test"}) {
            mvc.perform(get(path)).andExpect(status().isUnauthorized());
        }
        mvc.perform(get("/api/courses")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/universities")).andExpect(status().isUnauthorized());
    }
}
