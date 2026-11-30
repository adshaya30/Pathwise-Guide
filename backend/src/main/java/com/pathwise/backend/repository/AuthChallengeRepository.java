package com.pathwise.backend.repository;

import com.pathwise.backend.entity.AuthChallenge;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import java.util.Optional;
import java.util.UUID;

public interface AuthChallengeRepository extends JpaRepository<AuthChallenge, UUID> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<AuthChallenge> findByUserIdAndPurpose(UUID userId, AuthChallenge.Purpose purpose);
}
