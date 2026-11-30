package com.pathwise.backend.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    @GetMapping("/csrf")
    public CsrfToken csrf(CsrfToken token) {
        return token;
    }

    // Fail closed until verified enrollment and session authentication are integrated.
    @PostMapping({"/register", "/login", "/verify-otp", "/resend-otp",
                  "/forgot-password", "/reset-password", "/refresh", "/logout"})
    public ResponseEntity<Map<String, Object>> unavailable() {
        return ResponseEntity.status(503).body(Map.of(
            "success", false, "message", "Authentication temporarily unavailable"));
    }
}
