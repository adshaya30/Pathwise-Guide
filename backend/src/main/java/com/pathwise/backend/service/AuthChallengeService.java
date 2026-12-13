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

    private void requireSecret() {
        if (pepper.length() < 32) throw new IllegalStateException("OTP secret not configured");
    }

    @Transactional
    public boolean issue(UUID userId, AuthChallenge.Purpose purpose) {
        requireSecret();
        var user = users.findById(userId).orElseThrow();
        var now = Instant.now();
        var challenge = challenges.findByUserIdAndPurpose(userId, purpose).orElseGet(AuthChallenge::new);
        if (challenge.getIssuedAt() != null && challenge.getIssuedAt().plusSeconds(60).isAfter(now)) return false;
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
        try {
            mail.post().uri("/v3/smtp/email")
                .header("api-key", apiKey)
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("sender", Map.of("name", "PathWise Guide", "email", from),
                    "to", List.of(Map.of("email", user.getEmail())),
                    "subject", "PathWise verification code",
                    "textContent", "Your verification code is " + code + ". It expires in five minutes. Do not share it."))
                .retrieve().toBodilessEntity();
        } catch (org.springframework.web.client.RestClientException ex) {
            throw new org.springframework.web.server.ResponseStatusException(
                org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE, "Email delivery temporarily unavailable");
        }
        return true;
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
