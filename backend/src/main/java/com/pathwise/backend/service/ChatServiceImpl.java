package com.pathwise.backend.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.pathwise.backend.dto.AdvisorChatRequest;
import com.pathwise.backend.dto.AdvisorChatResponse;
import com.pathwise.backend.dto.afteral.ChatMessageDto;
import com.pathwise.backend.dto.afteral.ChatRequestDto;
import com.pathwise.backend.dto.afteral.ChatResponseDto;
import com.pathwise.backend.entity.ChatMessage;
import com.pathwise.backend.repository.ChatMessageRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.time.OffsetDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.concurrent.CompletableFuture;

@Service
@RequiredArgsConstructor
@Slf4j
public class ChatServiceImpl implements ChatService {

    private final ChatMessageRepository chatMessageRepository;
    private final HybridAdvisorService advisorService;
    private final ObjectMapper objectMapper;
    private final java.util.concurrent.ExecutorService streamExecutor = new java.util.concurrent.ThreadPoolExecutor(2, 4, 30, java.util.concurrent.TimeUnit.SECONDS, new java.util.concurrent.ArrayBlockingQueue<>(16), new java.util.concurrent.ThreadPoolExecutor.AbortPolicy());
    @jakarta.annotation.PreDestroy
    void stopStreams() { streamExecutor.shutdownNow(); }

    @Override
    public ChatResponseDto sendMessage(ChatRequestDto request, String userEmail) {
        String sessionId = (request.getSessionId() != null && !request.getSessionId().isBlank())
                ? request.getSessionId().trim()
                : UUID.randomUUID().toString();

        String userMsg = request.getMessage() != null ? request.getMessage().trim() : "";

        if (userMsg.isBlank() || userMsg.length() > 2000 || sessionId.length() > 128) {
            throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.BAD_REQUEST, "Invalid chat message");
        }
        // 1. Prepare user chat message
        ChatMessage userEntity = ChatMessage.builder()
                .sessionId(sessionId)
                .userEmail(userEmail)
                .anonymousId(request.getAnonymousId())
                .sender("USER")
                .content(userMsg)
                .build();


        Double studentZ = null;
        if (request.getZScore() != null) {
            studentZ = request.getZScore().doubleValue();
        }

        // 2. Query Hybrid Advisor
        AdvisorChatRequest advisorReq = AdvisorChatRequest.builder()
                .question(userMsg)
                .district(request.getDistrict())
                .stream(request.getStream())
                .zScore(studentZ)
                .build();

        AdvisorChatResponse advisorRes = advisorService.askAdvisor(advisorReq);
        String reply = advisorRes.getAnswer();

        String statusBadge = "Hybrid Advisor";
        if (advisorRes.getStructuredMatchesCount() > 0) {
            statusBadge = "Official Cutoff Match";
        } else if (advisorRes.getRagChunksCount() > 0) {
            statusBadge = "UGC Handbook Verified";
        }

        List<String> followUps = List.of(
                "What are the minimum cutoffs for this course in my district?",
                "Which state universities offer this degree programme?",
                "Are there any special O/L or aptitude test requirements?"
        );

        // 3. Save AI message
        ChatMessage aiEntity = ChatMessage.builder()
                .sessionId(sessionId)
                .userEmail(userEmail)
                .anonymousId(request.getAnonymousId())
                .sender("AI")
                .content(reply)
                .statusBadge(statusBadge)
                .build();
        if (userEmail != null) chatMessageRepository.saveAll(List.of(userEntity, aiEntity));

        return ChatResponseDto.builder()
                .sessionId(sessionId)
                .reply(reply)
                .statusBadge(statusBadge)
                .matchedDegrees(List.of())
                .matchedUniversities(List.of())
                .suggestedFollowUps(followUps)
                .timestamp(OffsetDateTime.now().format(DateTimeFormatter.ISO_OFFSET_DATE_TIME))
                .build();
    }

    @Override
    public SseEmitter streamMessage(ChatRequestDto request, String userEmail) {
        SseEmitter emitter = new SseEmitter(120_000L); // 2 minute timeout
        String sessionId = (request.getSessionId() != null && !request.getSessionId().isBlank())
                ? request.getSessionId().trim()
                : UUID.randomUUID().toString();

        request.setSessionId(sessionId);
        try {
        CompletableFuture.runAsync(() -> {
            try {
                ChatResponseDto response = sendMessage(request, userEmail);
                String fullReply = response.getReply();

                // Chunk the reply for typing animation
                String[] words = fullReply.split(" ");
                StringBuilder chunk = new StringBuilder();

                for (int i = 0; i < words.length; i++) {
                    chunk.append(words[i]).append(" ");
                    if ((i + 1) % 4 == 0 || i == words.length - 1) {
                        Map<String, Object> delta = Map.of(
                                "chunk", chunk.toString(),
                                "sessionId", sessionId
                        );
                        emitter.send(SseEmitter.event().data(objectMapper.writeValueAsString(delta)));
                        chunk.setLength(0);

                    }
                }

                // Send complete event
                Map<String, Object> complete = Map.of(
                        "complete", true,
                        "sessionId", sessionId,
                        "reply", fullReply,
                        "statusBadge", response.getStatusBadge(),
                        "suggestedFollowUps", response.getSuggestedFollowUps()
                );
                emitter.send(SseEmitter.event().data(objectMapper.writeValueAsString(complete)));
                emitter.complete();
            } catch (Exception e) {
                log.error("Streaming error: {}", e.getMessage(), e);
                emitter.completeWithError(e);
            }
        }, streamExecutor);
        } catch (java.util.concurrent.RejectedExecutionException ex) {
            throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE, "AI service busy");
        }

        return emitter;
    }

    @Override
    @Transactional(readOnly = true)
    public List<ChatMessageDto> getSessionHistory(String sessionId, String userEmail, String anonymousId) {
        if (sessionId == null || sessionId.isBlank()) return List.of();
        List<ChatMessage> list = userEmail != null ? chatMessageRepository.findBySessionIdAndUserEmailOrderByCreatedAtAsc(sessionId, userEmail) : anonymousId != null ? chatMessageRepository.findBySessionIdAndAnonymousIdAndUserEmailIsNullOrderByCreatedAtAsc(sessionId, anonymousId) : List.of();
        DateTimeFormatter dtf = DateTimeFormatter.ISO_OFFSET_DATE_TIME;
        return list.stream()
                .map(m -> ChatMessageDto.builder()
                        .id(m.getId() != null ? m.getId().toString() : null)
                        .sender(m.getSender())
                        .content(m.getContent())
                        .statusBadge(m.getStatusBadge())
                        .createdAt(m.getCreatedAt() != null ? m.getCreatedAt().format(dtf) : null)
                        .build())
                .toList();
    }

    @Override
    @Transactional
    public void clearSession(String sessionId, String userEmail, String anonymousId) {
        if (sessionId != null && !sessionId.isBlank()) {
            if (userEmail != null) chatMessageRepository.deleteBySessionIdAndUserEmail(sessionId, userEmail);
            else if (anonymousId != null) chatMessageRepository.deleteBySessionIdAndAnonymousIdAndUserEmailIsNull(sessionId, anonymousId);
        }
    }
}
