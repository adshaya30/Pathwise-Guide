package com.pathwise.backend.service;

import com.pathwise.backend.entity.AuthChallenge;
import com.pathwise.backend.repository.AuthChallengeRepository;
import com.pathwise.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.client.RestClient;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import java.net.http.HttpClient;
import java.time.Duration;
import java.util.Map;
import java.util.List;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Locale;
import java.util.UUID;

@Service
public class AuthChallengeService {
    private final AuthChallengeRepository challenges;
    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final RestClient mail;
    @Value("${pathwise.auth.brevo-api-key:}") private String apiKey;
    private final SecureRandom random = new SecureRandom();
    @Value("${pathwise.auth.mail-from:}") private String from;
    @Value("${pathwise.auth.otp-pepper:}") private String pepper;

    public AuthChallengeService(AuthChallengeRepository challenges, UserRepository users,
            PasswordEncoder encoder) {
        this.challenges = challenges;
        this.users = users;
        this.encoder = encoder;
        var factory = new JdkClientHttpRequestFactory(HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build());
        factory.setReadTimeout(Duration.ofSeconds(10));
        this.mail = RestClient.builder().requestFactory(factory).baseUrl("https://api.brevo.com").build();
    }

    static String verificationEmail(String heading, String code) {
        return """
            <!doctype html>
            <html lang="en"><head><meta name="viewport" content="width=device-width,initial-scale=1"></head>
            <body style="margin:0;background:#fff3df;color:#05291f;font-family:Arial,sans-serif">
            <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" bgcolor="#fff3df">
            <tr><td align="center" style="padding:24px 12px">
            <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" bgcolor="#fffbf0"
                   style="max-width:520px;border:1px solid #d5d6b9;border-radius:16px;overflow:hidden">
            <tr><td align="center" bgcolor="#00452e" style="padding:22px;border-bottom:4px solid #ffbd22">
              <div style="font:bold 30px Georgia,serif;color:#fffbf0">PathWise</div>
            </td></tr>
            <tr><td style="padding:26px 22px;color:#05291f;font-size:16px;line-height:1.5">
              <h1 style="margin:0 0 10px;font:bold 24px Georgia,serif;color:#00452e">%s</h1>
              <p style="margin:0 0 20px">Enter this code in PathWise to continue.</p>
              <div style="background:#fff0c7;border:1px solid #e6bb54;border-radius:12px;padding:16px 4px;text-align:center">
                <strong style="display:block;color:#00452e;font-size:32px;line-height:1.3;letter-spacing:4px;white-space:nowrap">%s</strong>
                <div style="font-size:14px;color:#435e50;margin-top:6px">Expires in 5 minutes</div>
              </div>
              <p style="margin:20px 0 4px;font-weight:bold">Never share this code with anyone.</p>
              <p style="margin:0;color:#435e50;font-size:14px">If you didn’t request this code, you can ignore this email.</p>
            </td></tr>
            <tr><td align="center" style="border-top:1px solid #d5d6b9;padding:16px;color:#00452e;font-size:14px">The PathWise Team</td></tr>
            </table></td></tr></table></body></html>
            """.formatted(heading, code);
    }

    private void requireSecret() {
        if (pepper.length() < 32) throw new IllegalStateException("OTP secret not configured");
    }

    public record ChallengeWindow(boolean sent, long expiresIn, long resendIn) {}

    private ChallengeWindow window(AuthChallenge challenge, boolean sent) {
        Instant now = Instant.now();
        return new ChallengeWindow(sent,
            Math.max(0, Duration.between(now, challenge.getExpiresAt()).toSeconds()),
            Math.max(0, (Duration.between(now, challenge.getIssuedAt().plusSeconds(60)).toMillis() + 999) / 1000));
    }

    @Transactional
    public boolean issue(UUID userId, AuthChallenge.Purpose purpose) {
        return issueWithWindow(userId, purpose).sent();
    }

    @Transactional
    public ChallengeWindow issueWithWindow(UUID userId, AuthChallenge.Purpose purpose) {
        requireSecret();
        var user = users.findById(userId).orElseThrow();
        var now = Instant.now();
        var challenge = challenges.findByUserIdAndPurpose(userId, purpose).orElseGet(AuthChallenge::new);
        if (challenge.getIssuedAt() != null && challenge.getIssuedAt().plusSeconds(60).isAfter(now)) {
            return window(challenge, false);
        }
        String code = String.format(Locale.ROOT, "%06d", random.nextInt(1000000));
        challenge.setUserId(userId);
        challenge.setPurpose(purpose);
        challenge.setVerifierHash(encoder.encode(pepper + ":" + code));
        challenge.setIssuedAt(now);
        challenge.setExpiresAt(now.plusSeconds(300));
        challenge.setFailedAttempts(0);
        challenge.setConsumedAt(null);
        challenges.saveAndFlush(challenge);
        if (apiKey.isBlank() || from.isBlank()) throw new IllegalStateException("Email delivery not configured");
        String heading = switch (purpose) {
            case PASSWORD_RESET -> "Reset your password";
            case ADMIN_LOGIN -> "Confirm your admin sign-in";
            default -> "Verify your email address";
        };
        String html = verificationEmail(heading, code);
        try {
            mail.post().uri("/v3/smtp/email")
                .header("api-key", apiKey)
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("sender", Map.of("name", "PathWise Guide", "email", from),
                    "to", List.of(Map.of("email", user.getEmail())),
                    "subject", "PathWise - " + heading,
                    "htmlContent", html,
                    "textContent", "Your verification code is " + code + ". It expires in five minutes. Do not share it."))
                .retrieve().toBodilessEntity();
        } catch (org.springframework.web.client.RestClientException ex) {
            throw new org.springframework.web.server.ResponseStatusException(
                org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE, "Email delivery temporarily unavailable");
        }
        return window(challenge, true);
    }

    @Transactional
    public boolean consume(UUID userId, AuthChallenge.Purpose purpose, String code) {
        requireSecret();
        if (code == null || !code.matches("[0-9]{6}")) return false;
        var challenge = challenges.findByUserIdAndPurpose(userId, purpose).orElse(null);
        var now = Instant.now();
        if (challenge == null || challenge.getConsumedAt() != null ||
            !challenge.getExpiresAt().isAfter(now) || challenge.getFailedAttempts() >= 5) return false;
        if (!encoder.matches(pepper + ":" + code, challenge.getVerifierHash())) {
            challenge.setFailedAttempts(challenge.getFailedAttempts() + 1);
            return false;
        }
        challenge.setConsumedAt(now);
        return true;
    }
}
