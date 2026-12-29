package com.pathwise.backend.service;

import com.pathwise.backend.entity.*;
import com.pathwise.backend.repository.*;
import com.pathwise.backend.dto.afteral.EligibilityResultDto.MatchedUniCodeDto;
import java.math.BigDecimal;
import java.util.List;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class CourseAlGradeRequirementTest {
    private MatchedUniCodeDto evaluate(String code, String name, String stream,
                                      String[] subjects, String[] grades, String score, String cutoff, boolean aptitude) {
        UniCodeRepository programmes = mock(UniCodeRepository.class);
        CutoffRepository cutoffs = mock(CutoffRepository.class);
        UniCode course = new UniCode();
        course.setCode(code + "A");
        course.setCourseName(name);
        course.setUniversityName("Example University");
        course.setAptitudeTest(aptitude);
        when(programmes.findAll()).thenReturn(List.of(course));
        if (cutoff != null) {
            when(cutoffs.findAllByOrderByAcademicYearDescUniCodeAsc()).thenReturn(List.of(
                    Cutoff.builder().academicYear("2025/2026").uniCode(code + "A").jaffna(new BigDecimal(cutoff)).build()));
        } else {
            when(cutoffs.findAllByOrderByAcademicYearDescUniCodeAsc()).thenReturn(List.of());
        }
        AlResult result = new AlResult();
        result.setDistrict("Jaffna");
        result.setStream(stream);
        result.setSubject1(subjects[0]); result.setSubject1Grade(grades[0]);
        result.setSubject2(subjects[1]); result.setSubject2Grade(grades[1]);
        result.setSubject3(subjects[2]); result.setSubject3Grade(grades[2]);
        result.setCgtMarks(31);
        result.setZScore(new BigDecimal(score));
        return new EligibilityEngineServiceImpl(programmes, cutoffs, mock(CourseRepository.class), mock(OlRequirementRepository.class))
                .evaluateEligibility(result).getEligibleUniCodes().get(0);
    }

    private MatchedUniCodeDto medicine(String a, String b, String c, String z, String cutoff) {
        return evaluate("001", "Medicine", "Biological Science",
                new String[]{"Biology", "Physics", "Chemistry"}, new String[]{a,b,c}, z, cutoff, false);
    }

    @Test void medicineRejectsOneCreditEvenWhenCutoffIsMetOrUnavailable() {
        for (String cutoff : new String[]{"1.8897", null}) {
            var item = medicine("C", "S", "S", "2.5000", cutoff);
            assertEquals("NOT_ELIGIBLE", item.getEligibilityStatus());
            assertTrue(item.getPrerequisitesMet().contains("two C grades"));
            assertTrue(item.getAlMinimumGrade().contains("two C grades"));
        }
    }

    @Test void medicineAcceptsTwoCreditsAndOnePassInAnyOrderButRequiresCutoff() {
        for (String[] grades : List.of(new String[]{"C","C","S"}, new String[]{"S","A","B"}, new String[]{"C","S","C"})) {
            assertEquals("ELIGIBLE", medicine(grades[0],grades[1],grades[2],"1.8897","1.8897").getEligibilityStatus());
            assertEquals("NOT_ELIGIBLE", medicine(grades[0],grades[1],grades[2],"1.8896","1.8897").getEligibilityStatus());
            assertEquals("NEEDS_REVIEW", medicine(grades[0],grades[1],grades[2],"2.5",null).getEligibilityStatus());
        }
    }

    @Test void medicineDoesNotAcceptAgriculturalScienceInPlaceOfPhysics() {
        var item = evaluate("001","Medicine","Biological Science",
                new String[]{"Biology","Agricultural Science","Chemistry"}, new String[]{"A","A","A"},
                "2.5","1.8897",false);
        assertEquals("NOT_ELIGIBLE", item.getEligibilityStatus());
    }

    @Test void preserveThreePassMinimumForOtherMedicineProgrammes() {
        assertEquals("ELIGIBLE", evaluate("032","Ayurveda Medicine and Surgery","Biological Science",
                new String[]{"Biology","Physics","Chemistry"}, new String[]{"S","S","S"},
                "1.8","1.5",false).getEligibilityStatus());
    }

    @Test void artsCreditMustBeInTheSpecifiedSubjectAndAptitudeStillApplies() {
        for (String[] course : List.of(
                new String[]{"068","Music","Music (Oriental)"},
                new String[]{"069","Dance","Dance (Indigenous)"},
                new String[]{"070","Art & Design","Art"},
                new String[]{"071","Drama & Theatre","Drama & Theatre"},
                new String[]{"072","Visual & Technological Arts","Art"},
                new String[]{"085","Visual Arts","Art"})) {
            String[] subjects = {course[2], "History", "Geography"};
            assertEquals("NOT_ELIGIBLE", evaluate(course[0],course[1],"Arts",subjects,
                    new String[]{"S","A","A"},"2.5","1.5",true).getEligibilityStatus());
            assertEquals("NEEDS_REVIEW", evaluate(course[0],course[1],"Arts",subjects,
                    new String[]{"C","S","S"},"2.5","1.5",true).getEligibilityStatus());
        }
    }

    @Test void ictProgrammeRequiresAnActualAlIctPass() {
        assertEquals("NOT_ELIGIBLE", evaluate("104","Information Communication Technology","Biological Science",
                new String[]{"Biology","Physics","Chemistry"}, new String[]{"A","A","A"},
                "2.5",null,false).getEligibilityStatus());
        assertEquals("ELIGIBLE", evaluate("104","Information Communication Technology","Technology",
                new String[]{"Information & Communication Technology (ICT)","Engineering Technology","Science for Technology"},
                new String[]{"S","S","S"}, "1.8","1.5",false).getEligibilityStatus());
    }

    @Test void translationNeedsCreditInAnAlLanguageNotAnUnrelatedSubject() {
        String[] subjects = {"Tamil","History","Geography"};
        assertEquals("NOT_ELIGIBLE", evaluate("098","Translation Studies","Arts",subjects,
                new String[]{"S","A","A"},"2.5","1.5",false).getEligibilityStatus());
        assertEquals("NEEDS_REVIEW", evaluate("098","Translation Studies","Arts",subjects,
                new String[]{"C","S","S"},"2.5","1.5",false).getEligibilityStatus());
    }

    @Test void languageAlternativesRequireTamilOrSinhalaCredit() {
        assertEquals("ELIGIBLE", evaluate("098","Translation Studies","Arts",new String[]{"Tamil","English","History"},
                new String[]{"C","S","S"},"2","1",false).getEligibilityStatus());
        assertEquals("NOT_ELIGIBLE", evaluate("098","Translation Studies","Arts",new String[]{"English","Geography","History"},
                new String[]{"C","S","S"},"2","1",false).getEligibilityStatus());
    }

    @Test void computingAndEngineeringCheckTheSpecificSubjectCombination() {
        String[] subjects = {"Combined Mathematics","Physics","ICT"};
        for (String code : List.of("012","014","015","099")) {
            assertEquals("ELIGIBLE", evaluate(code,"Example","Physical Science",subjects,
                    new String[]{"S","C","S"},"2","1",false).getEligibilityStatus(), code);
        }
        for (String code : List.of("008","012","013","104")) {
            assertEquals("NOT_ELIGIBLE", evaluate(code,"Example","Physical Science",subjects,
                    new String[]{"S","S","A"},"2","1",false).getEligibilityStatus(), code);
        }
    }

    @Test void technologyAndPracticalTests() {
        String[] subjects = {"Engineering Technology","Science for Technology","ICT"};
        String[] grades = {"S","S","S"};
        assertEquals("ELIGIBLE", evaluate("102","ET","Technology",subjects,grades,"2","1",false).getEligibilityStatus());
        assertEquals("NOT_ELIGIBLE", evaluate("103","BST","Technology",subjects,grades,"2","1",false).getEligibilityStatus());
        assertEquals("NEEDS_REVIEW", evaluate("082","Sports","Technology",subjects,grades,"2","1",false).getEligibilityStatus());
    }
}
