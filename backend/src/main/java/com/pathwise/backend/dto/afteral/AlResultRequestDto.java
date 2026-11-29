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
public class AlResultRequestDto {
    private String stream;
    private String examYear;
    private String district;
    private Integer attemptNumber;
    private String subject1;
    private String subject1Grade;
    private String subject2;
    private String subject2Grade;
    private String subject3;
    private String subject3Grade;
    private String englishGrade;
    private Integer cgtMarks;
    private BigDecimal zScore;
    private String olEnglish;
    private String olMathematics;
    private String olScience;
    private String olLanguage;
    private String anonymousId;
}
