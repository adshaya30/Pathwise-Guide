package com.pathwise.backend.service;

import com.pathwise.backend.entity.AuthChallenge;
import com.pathwise.backend.repository.AuthChallengeRepository;
import com.pathwise.backend.repository.UserRepository;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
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
    private final ObjectProvider<JavaMailSender> mail;
    private final SecureRandom random = new SecureRandom();
    @Value("${pathwise.auth.mail-from:}") private String from;
    @Value("${pathwise.auth.otp-pepper:}") private String pepper;

    public AuthChallengeService(AuthChallengeRepository challenges, UserRepository users,
            PasswordEncoder encoder, ObjectProvider<JavaMailSender> mail) {
        this.challenges = challenges;
        this.users = users;
        this.encoder = encoder;
        this.mail = mail;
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
        var sender = mail.getIfAvailable();
        if (sender == null || from.isBlank()) throw new IllegalStateException("Email delivery not configured");
        var message = new SimpleMailMessage();
        message.setFrom(from);
        message.setTo(user.getEmail());
        message.setSubject("PathWise verification code");
        message.setText("Your verification code is " + code + ". It expires in five minutes. Do not share it.");
        sender.send(message);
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
