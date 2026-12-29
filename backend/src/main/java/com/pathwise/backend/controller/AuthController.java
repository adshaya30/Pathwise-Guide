package com.pathwise.backend.controller;

import com.pathwise.backend.service.StudentGuides;
import com.pathwise.backend.config.StudentSessionCookies;
import com.pathwise.backend.repository.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import com.pathwise.backend.service.LoginAccounts;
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
    private static final org.slf4j.Logger log = org.slf4j.LoggerFactory.getLogger(AuthController.class);
    private final UserRepository users;
    private record LoginWindow(long expires, int failures) {}
    private final java.util.Map<String, LoginWindow> loginFailures = new java.util.HashMap<>();
    private synchronized boolean loginAllowed(String email) {
        long now = System.currentTimeMillis();
        loginFailures.entrySet().removeIf(e -> e.getValue().expires() <= now);
        var w = loginFailures.get(email);
        return w == null ? loginFailures.size() < 10000 : w.failures() < 5;
    }
    private synchronized void failedLogin(String email) {
        var w = loginFailures.get(email);
        if (w == null && loginFailures.size() >= 10000) return;
        loginFailures.put(email, new LoginWindow(w == null ? System.currentTimeMillis() + 600000 : w.expires(), w == null ? 1 : w.failures() + 1));
    }
    private synchronized void clearFailures(String email) { loginFailures.remove(email); }
    private final org.springframework.session.FindByIndexNameSessionRepository<? extends org.springframework.session.Session> sessionRepository;
    private final com.pathwise.backend.service.AuthChallengeService challenges;
    private final LoginAccounts details;
    private final PasswordEncoder passwords;
    private final HttpSessionSecurityContextRepository sessions = new HttpSessionSecurityContextRepository();

    public AuthController(UserRepository users, LoginAccounts details, PasswordEncoder passwords, com.pathwise.backend.service.AuthChallengeService challenges, org.springframework.session.FindByIndexNameSessionRepository<? extends org.springframework.session.Session> sessionRepository) {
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
        if (!loginAllowed(email)) return ResponseEntity.status(429).body(Map.of("success", false, "message", "Too many login attempts. Try again later."));
        try {
            long start = System.nanoTime();
            var account = details.requireActive(email);
            var user = details.principal(account);
            long loaded = System.nanoTime();
            if (!passwords.matches(password, user.getPassword())) { failedLogin(email); return invalid(); }
            long verified = System.nanoTime();
            if (user.getAuthorities().stream().anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()))) {
                String otp = body.get("otp");
                if (otp == null || otp.isBlank()) {
                    var window = challenges.issueWithWindow(account.getId(), com.pathwise.backend.entity.AuthChallenge.Purpose.ADMIN_LOGIN);
                    return ResponseEntity.status(428).body(Map.of("success", false, "message", "ADMIN_OTP_REQUIRED", "challenge", window));
                }
                if (!challenges.consume(account.getId(), com.pathwise.backend.entity.AuthChallenge.Purpose.ADMIN_LOGIN, otp)) return invalid();
            }
            clearFailures(email);
            long sessionStart = System.nanoTime();
            var old = request.getSession(false);
            if (old != null) old.invalidate();
            var fresh = request.getSession(true);
            boolean remember = "USER".equals(account.getRole()) && Boolean.parseBoolean(body.get("rememberMe"));
            fresh.setMaxInactiveInterval(remember ? StudentSessionCookies.WEEK : 1800);
            if (remember) request.setAttribute(StudentSessionCookies.PERSIST, Boolean.TRUE);
            
            var context = SecurityContextHolder.createEmptyContext();
            context.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(user.getUsername(), null, user.getAuthorities()));
            SecurityContextHolder.setContext(context);
            sessions.saveContext(context, request, response);
            long saved = System.nanoTime();
            log.info("login_timing lookup_ms={} password_ms={} challenge_ms={} session_setup_ms={} controller_ms={}",
                (loaded - start) / 1_000_000, (verified - loaded) / 1_000_000,
                (sessionStart - verified) / 1_000_000, (saved - sessionStart) / 1_000_000,
                (saved - start) / 1_000_000);
            return profile(account);
        } catch (UsernameNotFoundException ex) {
            failedLogin(email);
            return invalid();
        }
    }

    private ResponseEntity<?> invalid() {
        return ResponseEntity.status(401).body(Map.of("success", false, "message", "Invalid credentials"));
    }

    @GetMapping("/me")
    public ResponseEntity<?> me(HttpServletRequest request) {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) return invalid();
        // Reuse the account checked by SecurityConfig on this request only.
        var checked = request.getAttribute(LoginAccounts.class.getName());
        if (checked instanceof com.pathwise.backend.entity.User account && auth.getName().equals(account.getEmail()))
            return profile(account);
        return invalid();
    }

    private ResponseEntity<?> profile(com.pathwise.backend.entity.User u) {
        return ResponseEntity.ok(Map.of(
            "success", true, "data", Map.of("user", Map.of(
                "id", u.getId().toString(), "email", u.getEmail(), "role", u.getRole(),
                "fullName", u.getFullName() == null ? "" : u.getFullName(),
                "emailVerified", u.isEmailVerified(), "accountLocked", u.isAccountLocked(),
                "pendingGuides", StudentGuides.pending(u.getRole(), u.getGuideHistory()),
                "preferredLanguage", u.getPreferredLanguage() == null ? "en" : u.getPreferredLanguage()
            ))));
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
        if (email.length() > 150 || !email.matches("[^\\s@]+@[^\\s@]+\\.[^\\s@]+") || password.length() < 8 || password.length() > 128)
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "Valid email and password of 8 to 128 characters required"));
        if (users.existsByEmail(email)) return ResponseEntity.status(409).body(Map.of("success", false, "message", "Unable to register this account"));
        var user = users.save(com.pathwise.backend.entity.User.builder().email(email)
            .guideHistory(StudentGuides.SIGNUP)
            .fullName("PathWise Student").role("USER").preferredLanguage("en")
            .passwordHash(passwords.encode(password)).emailVerified(false).build());
        boolean verificationRequired = details.studentEmailVerificationRequired();
        if (verificationRequired)
            challenges.issue(user.getId(), com.pathwise.backend.entity.AuthChallenge.Purpose.EMAIL_VERIFICATION);
        return ResponseEntity.ok(Map.of("success", true,
            "message", verificationRequired ? "Verification required" : "Account created. Please sign in.",
            "data", Map.of("verificationRequired", verificationRequired,
                "user", Map.of("id", user.getId().toString(), "email", email, "role", "USER", "emailVerified", false, "accountLocked", false))));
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
        if ("PASSWORD_RESET".equals(body.get("type"))) return forgot(body);
        if (!"EMAIL_VERIFICATION".equals(body.getOrDefault("type", "EMAIL_VERIFICATION"))) return invalid();
        users.findByEmail(email).filter(u -> !u.isEmailVerified() && !u.isAccountLocked() && u.getPasswordHash() != null)
            .ifPresent(u -> challenges.issue(u.getId(), com.pathwise.backend.entity.AuthChallenge.Purpose.EMAIL_VERIFICATION));
        return ResponseEntity.ok(Map.of("success", true, "message", "If eligible, a verification code will be sent."));
    }

    private boolean canRecover(com.pathwise.backend.entity.User user) {
        if (user == null || user.isAccountLocked()) return false;
        // A student may prove inbox ownership during recovery instead of signup.
        return user.isEmailVerified() || ("USER".equals(user.getRole())
            && (!details.studentEmailVerificationRequired() || user.getPasswordHash() == null));
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<?> forgot(@RequestBody Map<String,String> body) {
        String email = body.getOrDefault("email", "").strip().toLowerCase(Locale.ROOT);
        users.findByEmail(email).filter(this::canRecover)
            .ifPresent(u -> challenges.issue(u.getId(), com.pathwise.backend.entity.AuthChallenge.Purpose.PASSWORD_RESET));
        return ResponseEntity.ok(Map.of("success", true, "message", "If eligible, password reset instructions will be sent."));
    }

    @org.springframework.transaction.annotation.Transactional
    @PostMapping("/reset-password")
    public ResponseEntity<?> reset(@RequestBody Map<String,String> body) {
        String email = body.getOrDefault("email", "").strip().toLowerCase(Locale.ROOT);
        String password = body.getOrDefault("newPassword", "");
        if (password.length() < 8 || password.length() > 128)
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "Password must contain 8 to 128 characters"));
        var user = users.findByEmail(email).orElse(null);
        if (!canRecover(user) ||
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
