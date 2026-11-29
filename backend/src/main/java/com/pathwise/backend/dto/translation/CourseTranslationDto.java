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
public class CourseTranslationDto {
    private UUID id;
    private UUID courseId;
    private String courseCode;
    private String originalCourseName;
    private String languageCode;
    private String courseName;
    private String degreeTitle;
    private String description;
    private String minimumEligibility;
    private String status; // DRAFT, APPROVED
}
