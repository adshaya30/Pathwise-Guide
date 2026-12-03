package com.pathwise.backend.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;

@Component
public class AuthRateLimitFilter extends OncePerRequestFilter {
    private record Window(long expires, int count) {}
    private final Map<String, Window> windows = new HashMap<>();

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !"POST".equals(request.getMethod()) ||
            !request.getServletPath().startsWith("/api/auth/") ||
            request.getServletPath().equals("/api/auth/logout");
    }

    private synchronized boolean allow(String key) {
        long now = System.currentTimeMillis();
        windows.entrySet().removeIf(e -> e.getValue().expires() <= now);
        Window old = windows.get(key);
        if (old == null) {
            if (windows.size() >= 10000) return false;
            windows.put(key, new Window(now + 60000, 1));
            return true;
        }
        if (old.count() >= 10) return false;
        windows.put(key, new Window(old.expires(), old.count() + 1));
        return true;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
            FilterChain chain) throws ServletException, IOException {
        if (!allow(request.getRemoteAddr())) {
            response.setStatus(429);
            response.setHeader("Retry-After", "60");
            response.setContentType("application/json");
            response.getWriter().write("{\"success\":false,\"message\":\"Too many requests. Try again later.\"}");
            return;
        }
        chain.doFilter(request, response);
    }
}
