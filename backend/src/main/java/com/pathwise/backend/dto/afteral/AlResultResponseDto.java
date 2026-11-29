package com.pathwise.backend.dto.afteral;

import com.pathwise.backend.entity.AlResult;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.format.DateTimeFormatter;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AlResultResponseDto {
    private String id;
    private String userEmail;
    private String anonymousId;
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
    private String createdAt;
    private String updatedAt;
    private EligibilityResultDto eligibilitySummary;

    public static AlResultResponseDto fromEntity(AlResult entity) {
        if (entity == null) return null;
        DateTimeFormatter dtf = DateTimeFormatter.ISO_OFFSET_DATE_TIME;
        return AlResultResponseDto.builder()
                .id(entity.getId() != null ? entity.getId().toString() : null)
                .userEmail(entity.getUserEmail())
                .anonymousId(entity.getAnonymousId())
                .stream(entity.getStream())
                .examYear(entity.getExamYear())
                .district(entity.getDistrict())
                .attemptNumber(entity.getAttemptNumber())
                .subject1(entity.getSubject1())
                .subject1Grade(entity.getSubject1Grade())
                .subject2(entity.getSubject2())
                .subject2Grade(entity.getSubject2Grade())
                .subject3(entity.getSubject3())
                .subject3Grade(entity.getSubject3Grade())
                .englishGrade(entity.getEnglishGrade())
                .cgtMarks(entity.getCgtMarks())
                .zScore(entity.getZScore())
                .olEnglish(entity.getOlEnglish())
                .olMathematics(entity.getOlMathematics())
                .olScience(entity.getOlScience())
                .olLanguage(entity.getOlLanguage())
                .createdAt(entity.getCreatedAt() != null ? entity.getCreatedAt().format(dtf) : null)
                .updatedAt(entity.getUpdatedAt() != null ? entity.getUpdatedAt().format(dtf) : null)
                .build();
    }
}
