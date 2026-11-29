package com.pathwise.backend.service;

import com.pathwise.backend.dto.afteral.ChatMessageDto;
import com.pathwise.backend.dto.afteral.ChatRequestDto;
import com.pathwise.backend.dto.afteral.ChatResponseDto;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.List;

public interface ChatService {
    ChatResponseDto sendMessage(ChatRequestDto request, String userEmail);
    SseEmitter streamMessage(ChatRequestDto request, String userEmail);
    List<ChatMessageDto> getSessionHistory(String sessionId, String userEmail, String anonymousId);
    void clearSession(String sessionId, String userEmail, String anonymousId);
}
