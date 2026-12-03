package com.pathwise.backend.controller;

import com.pathwise.backend.dto.afteral.ChatMessageDto;
import com.pathwise.backend.dto.afteral.ChatRequestDto;
import com.pathwise.backend.dto.afteral.ChatResponseDto;
import com.pathwise.backend.service.ChatService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/chat")
@RequiredArgsConstructor
@Slf4j
public class ChatController {

    private final ChatService chatService;

    @PostMapping("/message")
    public ResponseEntity<ChatResponseDto> sendMessage(
            @RequestBody ChatRequestDto request,
            java.security.Principal principal, jakarta.servlet.http.HttpServletRequest servletRequest
    ) {
        request.setAnonymousId(principal == null ? guestId(servletRequest) : null);
        return ResponseEntity.ok(chatService.sendMessage(request, principal == null ? null : principal.getName()));
    }

    @PostMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter streamMessage(
            @RequestBody ChatRequestDto request,
            java.security.Principal principal, jakarta.servlet.http.HttpServletRequest servletRequest
    ) {
        request.setAnonymousId(principal == null ? guestId(servletRequest) : null);
        return chatService.streamMessage(request, principal == null ? null : principal.getName());
    }

    @GetMapping("/history/{sessionId}")
    public ResponseEntity<List<ChatMessageDto>> getHistory(
            @PathVariable String sessionId,
            java.security.Principal principal, jakarta.servlet.http.HttpServletRequest servletRequest
    ) {
        return ResponseEntity.ok(chatService.getSessionHistory(sessionId, principal == null ? null : principal.getName(), principal == null ? guestId(servletRequest) : null));
    }

    @DeleteMapping("/session/{sessionId}")
    public ResponseEntity<Map<String, Object>> clearSession(
            @PathVariable String sessionId,
            java.security.Principal principal, jakarta.servlet.http.HttpServletRequest servletRequest
    ) {
        chatService.clearSession(sessionId, principal == null ? null : principal.getName(), principal == null ? guestId(servletRequest) : null);
        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "Chat session cleared successfully"
        ));
    }
    private String guestId(jakarta.servlet.http.HttpServletRequest request) {
        var session = request.getSession(true);
        synchronized (session) {
            String id = (String) session.getAttribute("pathwiseGuestId");
            if (id == null) {
                id = java.util.UUID.randomUUID().toString();
                session.setAttribute("pathwiseGuestId", id);
            }
            return id;
        }
    }
}
