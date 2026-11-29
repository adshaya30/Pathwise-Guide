package com.pathwise.backend.dto.translation;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UniversityTranslationDto {
    private UUID id;
    private String universityName;
    private String languageCode;
    private String displayName;
    private String description;
    private String status; // DRAFT, APPROVED
}
