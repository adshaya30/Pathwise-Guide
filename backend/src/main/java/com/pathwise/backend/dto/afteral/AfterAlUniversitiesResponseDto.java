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
public class AfterAlUniversitiesResponseDto {
    private EligibilityResultDto summary;
    private int totalUniversities;
    private List<UniversityGroupDto> universities;
}
