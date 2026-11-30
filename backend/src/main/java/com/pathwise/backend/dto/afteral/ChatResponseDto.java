package com.pathwise.backend.dto.afteral;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ChatResponseDto {
    private String sessionId;
    private String reply;
    private String statusBadge;
    private List<String> matchedDegrees;
    private List<String> matchedUniversities;
    private List<String> suggestedFollowUps;
    private String timestamp;
}
