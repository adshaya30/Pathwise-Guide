package com.pathwise.backend.repository;

import com.pathwise.backend.entity.ChatMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface ChatMessageRepository extends JpaRepository<ChatMessage, UUID> {
    List<ChatMessage> findBySessionIdOrderByCreatedAtAsc(String sessionId);
    List<ChatMessage> findBySessionIdAndUserEmailOrderByCreatedAtAsc(String sessionId, String userEmail);
    List<ChatMessage> findBySessionIdAndAnonymousIdAndUserEmailIsNullOrderByCreatedAtAsc(String sessionId, String anonymousId);
    void deleteBySessionIdAndUserEmail(String sessionId, String userEmail);
    void deleteBySessionIdAndAnonymousIdAndUserEmailIsNull(String sessionId, String anonymousId);
}
