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
public class AfterAlCatalogResponseDto {
    private EligibilityResultDto summary;
    private String filter;
    private String search;
    private int totalReturned;
    private List<CourseViewDto> courses;
}
