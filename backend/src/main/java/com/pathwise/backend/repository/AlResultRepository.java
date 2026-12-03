package com.pathwise.backend.repository;

import com.pathwise.backend.entity.AlResult;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface AlResultRepository extends JpaRepository<AlResult, UUID> {
    Optional<AlResult> findTopByUserEmailOrderByUpdatedAtDesc(String userEmail);
    Optional<AlResult> findTopByAnonymousIdAndUserEmailIsNullOrderByUpdatedAtDesc(String anonymousId);
}
