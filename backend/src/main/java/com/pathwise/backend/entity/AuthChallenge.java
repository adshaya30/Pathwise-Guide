package com.pathwise.backend.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "auth_challenges", uniqueConstraints = @UniqueConstraint(columnNames = {"user_id", "purpose"}))
@Getter
@Setter
public class AuthChallenge {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    @Column(name = "user_id", nullable = false)
    private UUID userId;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private Purpose purpose;
    @Column(nullable = false, length = 255)
    private String verifierHash;
    @Column(nullable = false)
    private Instant issuedAt;
    @Column(nullable = false)
    private Instant expiresAt;
    @Column(nullable = false)
    private int failedAttempts;
    private Instant consumedAt;
    @Version
    private long version;
    public enum Purpose { EMAIL_VERIFICATION, PASSWORD_RESET, ADMIN_LOGIN }
}
