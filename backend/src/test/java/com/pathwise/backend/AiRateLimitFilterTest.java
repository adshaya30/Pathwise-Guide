package com.pathwise.backend;

import com.pathwise.backend.config.AiRateLimitFilter;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.mock.web.MockFilterChain;
import static org.junit.jupiter.api.Assertions.*;

class AiRateLimitFilterTest {
    @Test void sharedAiQuotaAndIndependentClients() throws Exception {
        var filter = new AiRateLimitFilter();
        for (int i = 0; i < 13; i++) {
            String path = i % 2 == 0 ? "/api/chat/message" : "/api/advisor/chat";
            var req = new MockHttpServletRequest("POST", path);
            req.setServletPath(path);
            req.setRemoteAddr("192.0.2.1");
            var res = new MockHttpServletResponse();
            filter.doFilter(req, res, new MockFilterChain());
            assertEquals(i < 12 ? 200 : 429, res.getStatus());
        }
        var req = new MockHttpServletRequest("POST", "/api/chat/stream");
        req.setServletPath("/api/chat/stream");
        req.setRemoteAddr("192.0.2.2");
        var res = new MockHttpServletResponse();
        filter.doFilter(req, res, new MockFilterChain());
        assertEquals(200, res.getStatus());
    }
}
