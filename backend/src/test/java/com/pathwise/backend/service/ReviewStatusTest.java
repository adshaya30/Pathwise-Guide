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
        UniCodeRepository programmes = mock(UniCodeRepository.class);
        CutoffRepository cutoffs = mock(CutoffRepository.class);
        OlRequirementRepository requirements = mock(OlRequirementRepository.class);
        UniCode course = new UniCode();
        course.setCode("123A");
        course.setCourseName("Example");
        course.setUniversityName("Example University");
        course.setAptitudeTest(aptitude);
        when(programmes.findAll()).thenReturn(List.of(course));
        when(cutoffs.findAllByOrderByAcademicYearDescUniCodeAsc()).thenReturn(List.of(
                Cutoff.builder().academicYear("2025/26").uniCode("123A").jaffna(new BigDecimal("1.5")).build()));
        when(requirements.findAll()).thenReturn(List.of(
                OlRequirement.builder().uniCodes("123A").english("C").mathematics("S").build()));
        AlResult result = new AlResult();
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

    @Test void confirmedFailuresTakePriorityOverReview() {
        assertEquals("NOT_ELIGIBLE", evaluate("S", null, true, "1.6").getEligibilityStatus());
        assertEquals("NOT_ELIGIBLE", evaluate(null, "S", true, "1.4").getEligibilityStatus());
    }
}
