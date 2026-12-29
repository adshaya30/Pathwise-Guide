package com.pathwise.backend.service;

import com.pathwise.backend.entity.*;
import com.pathwise.backend.repository.*;
import com.pathwise.backend.dto.afteral.EligibilityResultDto.MatchedUniCodeDto;
import java.math.BigDecimal;
import java.util.List;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class ReviewStatusTest {
    private MatchedUniCodeDto evaluate(String english, String maths, boolean aptitude, String score) {
        return evaluate(english, maths, aptitude, score, Cutoff.builder().academicYear("2025/26").uniCode("002A").jaffna(new BigDecimal("1.5")).build());
    }

    private MatchedUniCodeDto evaluate(String english, String maths, boolean aptitude, String score, Cutoff cutoff) {
        return evaluate(english, maths, aptitude, score, cutoff, 30);
    }

    private MatchedUniCodeDto evaluate(String english, String maths, boolean aptitude, String score, Cutoff cutoff, Integer marks) {
        UniCodeRepository programmes = mock(UniCodeRepository.class);
        CutoffRepository cutoffs = mock(CutoffRepository.class);
        OlRequirementRepository requirements = mock(OlRequirementRepository.class);
        UniCode course = new UniCode();
        course.setCode("002A");
        course.setCourseName("Dental Surgery");
        course.setUniversityName("Example University");
        course.setAptitudeTest(aptitude);
        when(programmes.findAll()).thenReturn(List.of(course));
        when(cutoffs.findAllByOrderByAcademicYearDescUniCodeAsc()).thenReturn(cutoff == null ? List.of() : List.of(cutoff));
        when(requirements.findAll()).thenReturn(List.of(
                OlRequirement.builder().uniCodes("002A").english("C").mathematics("S").build()));
        AlResult result = new AlResult();
        result.setSubject1("Biology"); result.setSubject1Grade("S");
        result.setSubject2("Chemistry"); result.setSubject2Grade("S");
        result.setSubject3("Physics"); result.setSubject3Grade("S");
        result.setCgtMarks(marks);
        result.setDistrict("Jaffna");
        result.setZScore(new BigDecimal(score));
        result.setOlEnglish(english);
        result.setOlMathematics(maths);
        return new EligibilityEngineServiceImpl(programmes, cutoffs, mock(CourseRepository.class), requirements)
                .evaluateEligibility(result).getEligibleUniCodes().get(0);
    }

    @Test void reviewExplainsMissingGradesAndTestsSeparatelyOrTogether() {
        for (boolean aptitude : List.of(false, true)) {
            var missing = evaluate(null, "S", aptitude, "1.5");
            assertEquals("NEEDS_REVIEW", missing.getEligibilityStatus());
            assertTrue(missing.getPrerequisitesMet().contains("English"));
            assertEquals(aptitude, missing.getPrerequisitesMet().contains("aptitude"));
        }
        var testOnly = evaluate("C", "S", true, "1.5");
        assertEquals("NEEDS_REVIEW", testOnly.getEligibilityStatus());
        assertFalse(testOnly.getPrerequisitesMet().contains("Enter"));
        assertEquals("ELIGIBLE", evaluate("C", "S", false, "1.5").getEligibilityStatus());
    }

    @Test void missingDistrictCutoffCannotMakeCourseEligible() {
        for (Cutoff cutoff : new Cutoff[] { null, Cutoff.builder().academicYear("2025/26").uniCode("002A").build() }) {
            var item = evaluate("C", "S", false, "0.2315", cutoff);
            assertEquals("NEEDS_REVIEW", item.getEligibilityStatus());
            assertEquals("NEEDS_REVIEW", item.getChanceCategory());
            assertNull(item.getCutoffZScore());
            assertNull(item.getZScoreDifference());
            assertTrue(item.getPrerequisitesMet().contains("District cutoff unavailable"));
            assertEquals("NOT_ELIGIBLE", evaluate("S", "S", false, "0.2315", cutoff).getEligibilityStatus());
        }
    }

    @Test void realZeroAndNegativeCutoffsAreNotMissing() {
        for (String numeric : List.of("0.0000", "-0.1000")) {
            Cutoff cutoff = Cutoff.builder().academicYear("2025/26").uniCode("002A").jaffna(new BigDecimal(numeric)).build();
            var item = evaluate("C", "S", false, "0.2315", cutoff);
            assertEquals("ELIGIBLE", item.getEligibilityStatus());
            assertEquals(0, item.getCutoffZScore().compareTo(new BigDecimal(numeric)));
            assertEquals("NOT_ELIGIBLE", evaluate("C", "S", false, "-0.2000", cutoff).getEligibilityStatus());
        }
    }

    @Test void confirmedFailuresTakePriorityOverReview() {
        assertEquals("NOT_ELIGIBLE", evaluate("S", null, true, "1.6").getEligibilityStatus());
        assertEquals("NOT_ELIGIBLE", evaluate(null, "S", true, "1.4").getEligibilityStatus());
    }

    @Test void missingCgtAndOldCutoffsRequireReview() {
        Cutoff cutoff = Cutoff.builder().academicYear("2025/26").uniCode("002A").jaffna(new BigDecimal("1.5")).build();
        assertEquals("NEEDS_REVIEW", evaluate("C","S",false,"1.6",cutoff,null).getEligibilityStatus());
        cutoff.setAcademicYear("2024/25");
        assertEquals("NEEDS_REVIEW", evaluate("C","S",false,"1.6",cutoff,30).getEligibilityStatus());
    }

    @Test void resultSubmissionRejectsDuplicateAliasesAndMissingGrades() {
        var dto = com.pathwise.backend.dto.afteral.AlResultRequestDto.builder()
            .district("Jaffna").stream("Technology").examYear("2025/26").zScore(BigDecimal.ZERO)
            .subject1("ICT").subject1Grade("S").subject2("Engineering Technology").subject2Grade("B")
            .subject3("Science for Technology").subject3Grade("A").build();
        assertDoesNotThrow(() -> AlResultServiceImpl.validateResults(dto));
        dto.setSubject2("Information & Communication Technology (ICT)");
        assertThrows(org.springframework.web.server.ResponseStatusException.class, () -> AlResultServiceImpl.validateResults(dto));
        dto.setSubject2("Engineering Technology");
        dto.setSubject1Grade(null);
        assertThrows(org.springframework.web.server.ResponseStatusException.class, () -> AlResultServiceImpl.validateResults(dto));
    }
}
