package com.pathwise.backend.dto.translation;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TranslationStatsDto {
    private long totalCourses;
    private long approvedTamilCourses;
    private long approvedSinhalaCourses;
    private long draftCourseTranslations;
    private long totalUniversities;
    private long approvedTamilUniversities;
    private long approvedSinhalaUniversities;
    private long draftUniversityTranslations;
}
