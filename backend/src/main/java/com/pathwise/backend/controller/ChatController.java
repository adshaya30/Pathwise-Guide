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
@CrossOrigin(origins = {"http://localhost:3000", "http://localhost:5173"}, allowCredentials = "true")
@RequiredArgsConstructor
@Slf4j
public class ChatController {

    private final ChatService chatService;

    @PostMapping("/message")
    public ResponseEntity<ChatResponseDto> sendMessage(
            @RequestBody ChatRequestDto request,
            @RequestHeader(value = "X-Anonymous-Id", required = false) String anonymousIdHeader
    ) {
        if (request.getAnonymousId() == null || request.getAnonymousId().isBlank()) {
            request.setAnonymousId(anonymousIdHeader);
        }
        return ResponseEntity.ok(chatService.sendMessage(request, null));
    }

    @PostMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter streamMessage(
            @RequestBody ChatRequestDto request,
            @RequestHeader(value = "X-Anonymous-Id", required = false) String anonymousIdHeader
    ) {
        if (request.getAnonymousId() == null || request.getAnonymousId().isBlank()) {
            request.setAnonymousId(anonymousIdHeader);
        }
        return chatService.streamMessage(request, null);
    }

    @GetMapping("/history/{sessionId}")
    public ResponseEntity<List<ChatMessageDto>> getHistory(
            @PathVariable String sessionId,
            @RequestHeader(value = "X-Anonymous-Id", required = false) String anonymousIdHeader
    ) {
        return ResponseEntity.ok(chatService.getSessionHistory(sessionId, null, anonymousIdHeader));
    }

    @DeleteMapping("/session/{sessionId}")
    public ResponseEntity<Map<String, Object>> clearSession(
            @PathVariable String sessionId,
            @RequestHeader(value = "X-Anonymous-Id", required = false) String anonymousIdHeader
    ) {
        chatService.clearSession(sessionId, null, anonymousIdHeader);
        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "Chat session cleared successfully"
        ));
    }
}
