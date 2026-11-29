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
public class UniversityGroupDto {
    private String id;
    private String code;
    private String name;
    private int eligibleCount;
    private int needsReviewCount;
    private int notEligibleCount;
    private int totalMatchedCount;
    private List<CourseViewDto> courses;
}
