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
    private final com.pathwise.backend.service.GuestMigrationService guestMigration;
    private final org.springframework.session.FindByIndexNameSessionRepository<? extends org.springframework.session.Session> sessionRepository;
    private final com.pathwise.backend.service.AuthChallengeService challenges;
    private final UserDetailsService details;
    private final PasswordEncoder passwords;
    private final HttpSessionSecurityContextRepository sessions = new HttpSessionSecurityContextRepository();

    public AuthController(UserRepository users, UserDetailsService details, PasswordEncoder passwords, com.pathwise.backend.service.AuthChallengeService challenges, org.springframework.session.FindByIndexNameSessionRepository<? extends org.springframework.session.Session> sessionRepository, com.pathwise.backend.service.GuestMigrationService guestMigration) {
        this.guestMigration = guestMigration;
        this.sessionRepository = sessionRepository;
        this.challenges = challenges;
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
            if (user.getAuthorities().stream().anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()))) {
                var account = users.findByEmail(email).orElseThrow();
                String otp = body.get("otp");
                if (otp == null || otp.isBlank()) {
                    challenges.issue(account.getId(), com.pathwise.backend.entity.AuthChallenge.Purpose.ADMIN_LOGIN);
                    return ResponseEntity.status(428).body(Map.of("success", false, "message", "ADMIN_OTP_REQUIRED"));
                }
                if (!challenges.consume(account.getId(), com.pathwise.backend.entity.AuthChallenge.Purpose.ADMIN_LOGIN, otp)) return invalid();
            }
            var old = request.getSession(false);
            String guestId = old == null || old.getAttribute("SPRING_SECURITY_CONTEXT") != null ? null : (String) old.getAttribute("pathwiseGuestId");
            guestMigration.migrate(email, guestId);
            if (old != null) old.invalidate();
            var fresh = request.getSession(true);
            fresh.setMaxInactiveInterval(1800);
            
            var context = SecurityContextHolder.createEmptyContext();
            context.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(user.getUsername(), null, user.getAuthorities()));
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

    @org.springframework.transaction.annotation.Transactional
    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody Map<String,String> body) {
        String email = body.getOrDefault("email", "").strip().toLowerCase(Locale.ROOT);
        String password = body.getOrDefault("password", "");
        if (email.length() > 150 || !email.matches("[^\\s@]+@[^\\s@]+\\.[^\\s@]+") || password.length() < 15 || password.length() > 128)
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "Valid email and password of 15 to 128 characters required"));
        if (users.existsByEmail(email)) return ResponseEntity.status(409).body(Map.of("success", false, "message", "Unable to register this account"));
        var user = users.save(com.pathwise.backend.entity.User.builder().email(email)
            .fullName("PathWise Student").role("USER").preferredLanguage("en")
            .passwordHash(passwords.encode(password)).emailVerified(false).build());
        challenges.issue(user.getId(), com.pathwise.backend.entity.AuthChallenge.Purpose.EMAIL_VERIFICATION);
        return ResponseEntity.ok(Map.of("success", true, "message", "Verification required",
            "data", Map.of("user", Map.of("id", user.getId().toString(), "email", email, "role", "USER", "emailVerified", false, "accountLocked", false))));
    }

    @org.springframework.transaction.annotation.Transactional
    @PostMapping("/verify-otp")
    public ResponseEntity<?> verify(@RequestBody Map<String,String> body) {
        String email = body.getOrDefault("email", "").strip().toLowerCase(Locale.ROOT);
        if (!"EMAIL_VERIFICATION".equals(body.getOrDefault("type", "EMAIL_VERIFICATION"))) return invalid();
        var user = users.findByEmail(email).orElse(null);
        if (user == null || user.isEmailVerified() || user.isAccountLocked() ||
            !challenges.consume(user.getId(), com.pathwise.backend.entity.AuthChallenge.Purpose.EMAIL_VERIFICATION, body.get("otp"))) return invalid();
        user.setEmailVerified(true);
        users.save(user);
        return ResponseEntity.ok(Map.of("success", true, "message", "Email verified. Please sign in.",
            "data", Map.of("user", Map.of("id", user.getId().toString(), "email", email, "role", user.getRole(), "emailVerified", true, "accountLocked", false))));
    }

    @PostMapping("/resend-otp")
    public ResponseEntity<?> resend(@RequestBody Map<String,String> body) {
        String email = body.getOrDefault("email", "").strip().toLowerCase(Locale.ROOT);
        if (!"EMAIL_VERIFICATION".equals(body.getOrDefault("type", "EMAIL_VERIFICATION"))) return invalid();
        users.findByEmail(email).filter(u -> !u.isEmailVerified() && !u.isAccountLocked() && u.getPasswordHash() != null)
            .ifPresent(u -> challenges.issue(u.getId(), com.pathwise.backend.entity.AuthChallenge.Purpose.EMAIL_VERIFICATION));
        return ResponseEntity.ok(Map.of("success", true, "message", "If eligible, a verification code will be sent."));
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<?> forgot(@RequestBody Map<String,String> body) {
        String email = body.getOrDefault("email", "").strip().toLowerCase(Locale.ROOT);
        users.findByEmail(email).filter(u -> !u.isAccountLocked() && (u.isEmailVerified() || (u.getPasswordHash() == null && "USER".equals(u.getRole()))))
            .ifPresent(u -> challenges.issue(u.getId(), com.pathwise.backend.entity.AuthChallenge.Purpose.PASSWORD_RESET));
        return ResponseEntity.ok(Map.of("success", true, "message", "If eligible, password reset instructions will be sent."));
    }

    @org.springframework.transaction.annotation.Transactional
    @PostMapping("/reset-password")
    public ResponseEntity<?> reset(@RequestBody Map<String,String> body) {
        String email = body.getOrDefault("email", "").strip().toLowerCase(Locale.ROOT);
        String password = body.getOrDefault("newPassword", "");
        if (password.length() < 15 || password.length() > 128)
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "Password must contain 15 to 128 characters"));
        var user = users.findByEmail(email).orElse(null);
        if (user == null || user.isAccountLocked() || (!user.isEmailVerified() && !(user.getPasswordHash() == null && "USER".equals(user.getRole()))) ||
            !challenges.consume(user.getId(), com.pathwise.backend.entity.AuthChallenge.Purpose.PASSWORD_RESET, body.get("otp"))) return invalid();
        user.setPasswordHash(passwords.encode(password));
        user.setEmailVerified(true);
        users.save(user);
        sessionRepository.findByPrincipalName(email).keySet().forEach(sessionRepository::deleteById);
        return ResponseEntity.ok(Map.of("success", true, "message", "Password updated. Please sign in."));
    }

    @PostMapping("/refresh")
    public ResponseEntity<?> unavailable() {
        return ResponseEntity.status(503).body(Map.of("success", false, "message", "Authentication operation temporarily unavailable"));
    }
}
