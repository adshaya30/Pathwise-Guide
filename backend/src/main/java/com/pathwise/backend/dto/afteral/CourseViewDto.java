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
public class CourseViewDto {
    private String uniCode;
    private String courseCode;
    private String courseName;
    private String degreeProgram;
    private String universityName;
    private String stream;
    private String mediumOfInstruction;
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

    public static CourseViewDto fromMatched(EligibilityResultDto.MatchedUniCodeDto matched) {
        if (matched == null) return null;
        return CourseViewDto.builder()
                .uniCode(matched.getUniCode())
                .courseCode(matched.getCourseCode())
                .courseName(matched.getCourseName())
                .degreeProgram(matched.getDegreeProgram())
                .universityName(matched.getUniversityName())
                .stream(matched.getStream())
                .mediumOfInstruction(matched.getMediumOfInstruction())
                .cutoffZScore(matched.getCutoffZScore())
                .studentZScore(matched.getStudentZScore())
                .zScoreDifference(matched.getZScoreDifference())
                .chanceCategory(matched.getChanceCategory())
                .eligibilityStatus(matched.getEligibilityStatus())
                .selectionMethod(matched.getSelectionMethod())
                .hasAptitudeTest(matched.isHasAptitudeTest())
                .prerequisitesMet(matched.getPrerequisitesMet())
                .olRequirementsMet(matched.getOlRequirementsMet())
                .olRequirementsSummary(matched.getOlRequirementsSummary())
                .proposedIntake(matched.getProposedIntake())
                .disadvantagedQuotaApplied(matched.isDisadvantagedQuotaApplied())
                .durationYears(matched.getDurationYears())
                .durationLabel(matched.getDurationLabel())
                .facultyOrSelection(matched.getFacultyOrSelection())
                .alPrerequisitesSummary(matched.getAlPrerequisitesSummary())
                .alMinimumGrade(matched.getAlMinimumGrade())
                .aptitudeTestNotes(matched.getAptitudeTestNotes())
                .build();
    }
}
