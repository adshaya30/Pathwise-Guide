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

@SpringBootTest
class SecurityAuthorizationTest {
    @Autowired WebApplicationContext context;

    @Test
    void guestCannotReadAdminDocuments() throws Exception {
        MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build()
            .perform(get("/api/admin/documents")).andExpect(status().isUnauthorized());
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
