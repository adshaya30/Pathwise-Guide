package com.pathwise.backend;

import com.pathwise.backend.entity.User;
import com.pathwise.backend.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.jdbc.Sql;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@Transactional
@Sql("/db/stability/V3__student_announcements.sql")
class AnnouncementTest {
    @Autowired WebApplicationContext context;
    @Autowired UserRepository users;

    @Test
    void restrictsPublishingAndIsolatesReads() throws Exception {
        var mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        for (String name : new String[]{"admin", "first", "other"}) {
            users.saveAndFlush(User.builder().email(name + "@notice.test").fullName(name)
                .role(name.equals("admin") ? "ADMIN" : "USER").emailVerified(true)
                .passwordHash("test-placeholder").build());
        }
        var admin = user("admin@notice.test").roles("ADMIN");
        var student = user("first@notice.test").roles("USER");
        String inbox = "/api/user/notifications";
        String publish = "/api/admin/announcements";
        String id = java.util.UUID.randomUUID().toString();
        String json = """
            {"id":"%s","audience":"AFTER","title":"Results","body":"Check grades","destination":"RESULTS"}
            """.formatted(id);
        mvc.perform(get(inbox).param("portal","AFTER")).andExpect(status().isUnauthorized());
        mvc.perform(post(publish).with(student).with(csrf()).contentType("application/json").content(json))
            .andExpect(status().isForbidden());
        mvc.perform(post(publish).with(admin).with(csrf()).contentType("application/json").content(json))
            .andExpect(status().isCreated());
        mvc.perform(get(inbox).param("portal","BEFORE").with(student)).andExpect(jsonPath("$").isEmpty());
        for (int i=0; i<2; i++) {
            mvc.perform(post(inbox + "/read").param("portal","AFTER").with(student).with(csrf())
                .contentType("application/json").content("{\"ids\":[\"" + id + "\"]}"))
                .andExpect(status().isNoContent());
        }
        mvc.perform(get(inbox).param("portal","AFTER").with(student)).andExpect(jsonPath("$[0].read_at").exists());
        mvc.perform(get(inbox).param("portal","AFTER").with(user("other@notice.test").roles("USER")))
            .andExpect(jsonPath("$[0].title").value("Results")).andExpect(jsonPath("$[0].read_at").doesNotExist());
        mvc.perform(delete(publish + "/" + id).with(admin).with(csrf())).andExpect(status().isNoContent());
        mvc.perform(get(inbox).param("portal","AFTER").with(student)).andExpect(jsonPath("$").isEmpty());
    }
}
