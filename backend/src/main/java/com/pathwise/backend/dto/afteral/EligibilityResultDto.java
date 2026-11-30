package com.pathwise.backend.dto.afteral;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class EligibilityResultDto {

    @JsonProperty("isEligible")
    private boolean isEligible;

    private String ineligibilityReason;
    private String district;
    private String studentDistrict;
    private String stream;
    private String studentStream;
    private BigDecimal studentZScore;
    private Integer attemptNumber;

    @JsonProperty("isDisadvantagedDistrict")
    private boolean isDisadvantagedDistrict;

    private int totalEligibleUniCodes;
    private int totalEligibleCourses;
    private int highChanceCount;
    private int moderateChanceCount;
    private int reachChanceCount;
    private int targetChanceCount;

    private String academicYear;
    private List<MatchedUniCodeDto> eligibleUniCodes;
    private List<MatchedUniCodeDto> eligibleCourses;
    private String summaryMessage;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class MatchedUniCodeDto {
        private String uniCode;
        private String courseCode;
        private String courseName;
        private String degreeProgram;
        private String universityName;
        private String stream;
        private String mediumOfInstruction;
        private String district;
        private String academicYear;
        private BigDecimal cutoffZScore;
        private BigDecimal studentZScore;
        private BigDecimal zScoreDifference;
        private String chanceCategory;
        private String eligibilityStatus;
        private String selectionMethod;
        private boolean hasAptitudeTest;
        private String prerequisitesMet;
        private Boolean olRequirementsMet;
        private String olRequirementsSummary;
        private Integer proposedIntake;
        private boolean disadvantagedQuotaApplied;
        private String durationYears;
        private String durationLabel;
        private String facultyOrSelection;
        private String alPrerequisitesSummary;
        private String alMinimumGrade;
        private String aptitudeTestNotes;
    }
}
