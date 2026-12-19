package com.pathwise.backend.dto.afteral;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CutoffResponseDto {
    private String id;
    private String academicYear;
    private String degree;
    private String streamName;
    private String university;
    private String district;
    private BigDecimal zScore;
    private String status;
    private String mediumOfInstruction;
}
