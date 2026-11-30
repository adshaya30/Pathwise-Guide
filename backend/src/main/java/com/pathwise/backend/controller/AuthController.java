package com.pathwise.backend.controller;

import com.pathwise.backend.repository.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;
import java.util.Map;
import java.util.Locale;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final UserRepository users;
    private final UserDetailsService details;
    private final PasswordEncoder passwords;
    private final HttpSessionSecurityContextRepository sessions = new HttpSessionSecurityContextRepository();

    public AuthController(UserRepository users, UserDetailsService details, PasswordEncoder passwords) {
        this.users = users;
        this.details = details;
        this.passwords = passwords;
    }

    @GetMapping("/csrf")
    public Map<String,String> csrf(CsrfToken token) {
        return Map.of("token", token.getToken(), "headerName", token.getHeaderName());
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String,String> body, HttpServletRequest request, HttpServletResponse response) {
        String email = body.getOrDefault("email", "").strip().toLowerCase(Locale.ROOT);
        String password = body.getOrDefault("password", "");
        if (email.length() > 150 || password.isEmpty() || password.length() > 128) return invalid();
        try {
            var user = details.loadUserByUsername(email);
            if (!passwords.matches(password, user.getPassword())) return invalid();
            var old = request.getSession(false);
            if (old != null) old.invalidate();
            request.getSession(true).setMaxInactiveInterval(1800);
            var context = SecurityContextHolder.createEmptyContext();
            context.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(user, null, user.getAuthorities()));
            SecurityContextHolder.setContext(context);
            sessions.saveContext(context, request, response);
            return me();
        } catch (UsernameNotFoundException ex) {
            return invalid();
        }
    }

    private ResponseEntity<?> invalid() {
        return ResponseEntity.status(401).body(Map.of("success", false, "message", "Invalid credentials"));
    }

    @GetMapping("/me")
    public ResponseEntity<?> me() {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) return invalid();
        return users.findByEmail(auth.getName()).<ResponseEntity<?>>map(u -> ResponseEntity.ok(Map.of(
            "success", true, "data", Map.of("user", Map.of(
                "id", u.getId().toString(), "email", u.getEmail(), "role", u.getRole(),
                "fullName", u.getFullName() == null ? "" : u.getFullName(),
                "emailVerified", u.isEmailVerified(), "accountLocked", u.isAccountLocked(),
                "preferredLanguage", u.getPreferredLanguage() == null ? "en" : u.getPreferredLanguage()
            ))))).orElseGet(this::invalid);
    }

    @PostMapping("/logout")
    public ResponseEntity<?> logout(HttpServletRequest request, HttpServletResponse response) {
        new org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler()
            .logout(request, response, SecurityContextHolder.getContext().getAuthentication());
        return ResponseEntity.ok(Map.of("success", true, "message", "Logged out"));
    }

    @PostMapping({"/register", "/verify-otp", "/resend-otp", "/forgot-password", "/reset-password", "/refresh"})
    public ResponseEntity<?> unavailable() {
        return ResponseEntity.status(503).body(Map.of("success", false, "message", "Authentication operation temporarily unavailable"));
    }
}
