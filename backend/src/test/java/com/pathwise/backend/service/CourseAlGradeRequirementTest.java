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
        return evaluate(code, name, stream, subjects, grades, score, cutoff, aptitude, null, null);
    }

    private MatchedUniCodeDto evaluate(String code, String name, String stream, String[] subjects,
            String[] grades, String score, String cutoff, boolean aptitude, String english, String maths) {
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
        result.setOlEnglish(english);
        result.setOlMathematics(maths);
        result.setZScore(new BigDecimal(score));
        var requirements = mock(OlRequirementRepository.class);
        when(requirements.findAll()).thenReturn(List.of(OlRequirement.builder()
                .courseOfStudy("Project Management").english("B").build()));
        return new EligibilityEngineServiceImpl(programmes, cutoffs, mock(CourseRepository.class), requirements)
                .evaluateEligibility(result).getEligibleUniCodes().stream().findFirst().orElse(null);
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
        assertNull(item);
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
        assertNull(evaluate("104","Information Communication Technology","Biological Science",
                new String[]{"Biology","Physics","Chemistry"}, new String[]{"A","A","A"},
                "2.5",null,false));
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
        assertNull(evaluate("098","Translation Studies","Arts",new String[]{"English","Geography","History"},
                new String[]{"C","S","S"},"2","1",false));
    }

    @Test void computingAndEngineeringCheckTheSpecificSubjectCombination() {
        String[] subjects = {"Combined Mathematics","Physics","ICT"};
        for (String code : List.of("012","014","015","099")) {
            assertEquals("ELIGIBLE", evaluate(code,"Example","Physical Science",subjects,
                    new String[]{"S","C","S"},"2","1",false).getEligibilityStatus(), code);
        }
        assertEquals("NOT_ELIGIBLE", evaluate("012","Example","Physical Science",subjects,
                new String[]{"S","S","A"},"2","1",false).getEligibilityStatus());
        for (String code : List.of("008","013","104")) {
            assertNull(evaluate(code,"Example","Physical Science",subjects,
                    new String[]{"S","S","A"},"2","1",false), code);
        }
    }

    @Test void technologyAndPracticalTests() {
        String[] subjects = {"Engineering Technology","Science for Technology","ICT"};
        String[] grades = {"S","S","S"};
        assertEquals("ELIGIBLE", evaluate("102","ET","Technology",subjects,grades,"2","1",false).getEligibilityStatus());
        assertNull(evaluate("103","BST","Technology",subjects,grades,"2","1",false));
        assertEquals("NEEDS_REVIEW", evaluate("082","Sports","Technology",subjects,grades,"2","1",false).getEligibilityStatus());
    }

    private String pharmacy(String chemistry, String english) {
        return evaluate("051","Pharmacy","Biological Science",new String[]{"Biology","Chemistry","Physics"},
                new String[]{"A",chemistry,"A"},"2.3","1.5",false,english,null).getEligibilityStatus();
    }

    @Test void pharmacyRequiresChemistryCreditAndOrdinaryEnglishPass() {
        assertEquals("NOT_ELIGIBLE", pharmacy("S","C"));
        assertEquals("NOT_ELIGIBLE", pharmacy("C","F"));
        assertEquals("NEEDS_REVIEW", pharmacy("C",null));
        assertEquals("ELIGIBLE", pharmacy("C","S"));
    }

    @Test void indigenousMedicineRequiresPhysics() {
        for (String code : List.of("032","033","036")) {
            assertNull(evaluate(code,"Medicine and Surgery","Biological Science",
                new String[]{"Biology","Chemistry","Agricultural Science"},new String[]{"A","A","A"},
                "2","1",false));
        }
    }

    @Test void crossStreamIctRequiresTwoOrdinaryCreditsAndAnApprovedAdvancedCredit() {
        String[] subjects = {"ICT","Economics","Accounting"};
        assertEquals("NOT_ELIGIBLE", evaluate("038","ICT","Commerce",subjects,new String[]{"S","A","A"},
            "2","1",false,"C","C").getEligibilityStatus());
        assertEquals("NOT_ELIGIBLE", evaluate("038","ICT","Commerce",subjects,new String[]{"C","A","A"},
            "2","1",false,"C","S").getEligibilityStatus());
        assertEquals("ELIGIBLE", evaluate("038","ICT","Commerce",subjects,new String[]{"C","A","A"},
            "2","1",false,"C","C").getEligibilityStatus());
    }

    @Test void programmeSpecificReviewsAndCommerceRules() {
        String[] subjects = {"Accounting","Business Studies","ICT"};
        String[] grades = {"A","A","A"};
        assertEquals("ELIGIBLE", evaluate("127","Accounting Information Systems","Commerce",subjects,grades,"2","1",false).getEligibilityStatus());
        assertNull(evaluate("133","Banking and Insurance","Commerce",subjects,grades,"2","1",false));
        assertEquals("NEEDS_REVIEW", evaluate("999","Unreviewed","Commerce",subjects,grades,"2","1",false).getEligibilityStatus());
        assertEquals("NEEDS_REVIEW", evaluate("037","Nursing","Biological Science",new String[]{"Biology","Chemistry","Physics"},
            grades,"2","1",false,"C","C").getEligibilityStatus());
        assertEquals("NEEDS_REVIEW", evaluate("136","Data Science","Physical Science",new String[]{"Combined Mathematics","Physics","ICT"},
            grades,"2","1",false).getEligibilityStatus());
    }

    @Test void crossStreamProgrammesCheckCreditsAndPracticalTests() {
        String[] subjects = {"Combined Mathematics", "Physics", "ICT"};
        for (String code : List.of("038","075","096","091","026","065","113")) {
            assertEquals("ELIGIBLE", evaluate(code,"Example","Physical Science",subjects,new String[]{"C","S","C"},
                    "2","1",false,"C","C").getEligibilityStatus(), code);
        }
        assertEquals("NOT_ELIGIBLE", evaluate("091","IT and Management","Physical Science",subjects,
                new String[]{"C","S","S"},"2","1",false,"C","C").getEligibilityStatus());
        for (String code : List.of("100","141")) {
            assertEquals("NEEDS_REVIEW", evaluate(code,"Example","Physical Science",subjects,
                    new String[]{"S","S","S"},"2","1",false).getEligibilityStatus(), code);
        }
    }

    @Test void managementDoesNotInheritProjectManagementRequirements() {
        assertEquals("ELIGIBLE", evaluate("016","Management","Commerce",
                new String[]{"Accounting","Business Studies","Economics"},new String[]{"S","S","S"},
                "2","1",false).getEligibilityStatus());
    }

    @Test void missingAlGradeRequiresReviewRatherThanInventingAFailure() {
        assertEquals("NEEDS_REVIEW", medicine("C",null,"C","2","1").getEligibilityStatus());
    }

    // One complete sample per encoded programme. Additional tests above cover boundaries and omissions.
    @Test void programmeExamplesCoverTheCurrentRuleSet() {
        var examples = java.util.Map.of(
            "001 002 003 058 032 033 036 035 037 051 052 053 054 062 083 115 116 138 " +
            "006 007 050 067 073 088 055 086 094 095 004 039 093 005 087 118 064 065 076 106 135 139",
            new String[]{"Biological Science", "Biology", "Chemistry", "Physics"},
            "008 009 010 057 143 013 015 014 026 059 060 113",
            new String[]{"Physical Science", "Combined Mathematics", "Physics", "Chemistry"},
            "012 038 075 096 099 108 117 119 136 091",
            new String[]{"Physical Science", "Combined Mathematics", "Physics", "ICT"},
            "102 104", new String[]{"Technology", "Engineering Technology", "Science for Technology", "ICT"},
            "103", new String[]{"Technology", "Bio-systems Technology", "Science for Technology", "ICT"},
            "016 017 018 028 077 127 133 101 110",
            new String[]{"Commerce", "Accounting", "Economics", "ICT"},
            "034 079 081 082 098 100 114 132 134 141",
            new String[]{"Arts", "Tamil", "English", "History"}
        );
        var seen = new java.util.HashSet<String>();
        var review = java.util.Set.of("034", "037", "081", "082", "100", "141");
        examples.forEach((codes, sample) -> {
            for (String code : codes.split(" ")) {
                assertTrue(seen.add(code), code);
                var item = evaluate(code, "Programme " + code, sample[0], java.util.Arrays.copyOfRange(sample,1,4),
                        new String[]{"C","C","C"}, "1.5","1.5",false,"C","C");
                assertEquals(review.contains(code) ? "NEEDS_REVIEW" : "ELIGIBLE", item.getEligibilityStatus(), code);
            }
        });
        assertEquals(84, seen.size());
    }

    @Test void artsCoursesCheckLanguageGradesSubjectsAndAptitude() {
        String[] combo = {"Tamil","English","History"};
        String[] pass = {"C","S","S"};
        for (String code : List.of("019","021","029","031","105","128")) {
            assertEquals("ELIGIBLE", evaluate(code,"Programme","Arts",combo,pass,"2","1",false,"C","C").getEligibilityStatus(),code);
        }
        for (String code : List.of("020","041")) {
            assertEquals("NEEDS_REVIEW", evaluate(code,"Programme","Arts",combo,pass,"2","1",false,"C","C").getEligibilityStatus(),code);
        }
        for (String code : List.of("063","084")) {
            assertNull(evaluate(code,"Programme","Arts",combo,pass,"2","1",false),code);
            assertEquals("ELIGIBLE", evaluate(code,"Programme","Arts",new String[]{"Arabic","Islam","History"},pass,"2","1",false).getEligibilityStatus(),code);
        }
        assertEquals("NOT_ELIGIBLE", evaluate("128","Arts IT","Arts",combo,pass,"2","1",false,"C","S").getEligibilityStatus());
        assertEquals("NOT_ELIGIBLE", evaluate("029","Communication","Arts",combo,pass,"2","1",false,"S","C").getEligibilityStatus());
        assertNull(evaluate("019","Arts","Arts",new String[]{"French","Japanese","German"},pass,"2","1",false));
        for (String pair : List.of("068:Music (Carnatic)","069:Dance (Bharatha)","071:Drama & Theatre (Tamil)",
                "070:Art","072:Art","085:Art")) {
            String[] parts = pair.split(":");
            assertEquals("NEEDS_REVIEW", evaluate(parts[0],"Programme","Arts",new String[]{parts[1],"Tamil","History"},
                    pass,"2","1",false).getEligibilityStatus(),pair);
        }
    }

    @Test void crossStreamAndProgrammeSpecificHandbookExamples() {
        String[] a = {"A","A","A"};
        String[] physical = {"Combined Mathematics","Physics","Chemistry"};
        for (var code : List.of("022","066","090","092","109","111","142"))
            assertEquals("ELIGIBLE", evaluate(code,"Fixture","Physical Science",physical,a,"2","1",false,"A","A").getEligibilityStatus(),code);
        for (var code : List.of("011","023","024","025","056","097","107","137"))
            assertEquals("NEEDS_REVIEW", evaluate(code,"Fixture","Physical Science",physical,a,"2","1",false,"A","A").getEligibilityStatus(),code);
        for (var code : List.of("129","130"))
            assertEquals("ELIGIBLE", evaluate(code,"Fixture","Biological Science",new String[]{"Biology","Chemistry","Physics"},a,"2","1",false).getEligibilityStatus());
        assertEquals("NOT_ELIGIBLE",evaluate("027","MIT","Physical Science",physical,a,"2","1",false,"C","C").getEligibilityStatus());
        assertEquals("ELIGIBLE",evaluate("027","MIT","Physical Science",physical,a,"2","1",false,"C","B").getEligibilityStatus());
        assertEquals("NOT_ELIGIBLE",evaluate("030","Planning","Physical Science",physical,a,"2","1",false,"C","C").getEligibilityStatus());
        assertEquals("ELIGIBLE",evaluate("030","Planning","Physical Science",physical,a,"2","1",false,"B","C").getEligibilityStatus());
        assertEquals("NOT_ELIGIBLE",evaluate("131","Finance","Commerce",new String[]{"Economics","Accounting","Business Studies"},
                new String[]{"C","A","A"},"2","1",false).getEligibilityStatus());
        assertEquals("ELIGIBLE",evaluate("131","Finance","Arts",new String[]{"Economics","Tamil","History"},a,"2","1",false).getEligibilityStatus());
        assertEquals("NOT_ELIGIBLE",evaluate("025","Law","Physical Science",physical,new String[]{"C","S","S"},"2","1",false).getEligibilityStatus());
    }

    @Test void ambiguousEntriesAndUnknownProgrammesStayVisibleForReview() {
        String[] a = {"A","A","A"};
        assertEquals("NEEDS_REVIEW", evaluate("022","TV","Commerce",new String[]{"English","French","Geography"},a,"2","1",false).getEligibilityStatus());
        assertEquals("NEEDS_REVIEW", evaluate("022","TV","Technology",new String[]{"ET","BST","ICT"},a,"2","1",false).getEligibilityStatus());
        assertEquals("NEEDS_REVIEW", evaluate("999","Medicine","Physical Science",new String[]{"Combined Mathematics","Physics","Chemistry"},a,"2","1",false).getEligibilityStatus());
        assertNull(evaluate("016","Management","Commerce",new String[]{"English","French","Geography"},a,"2","1",false));
        for (String code: List.of("102","103","104"))
            assertNull(evaluate(code,"Tech","Technology",new String[]{"ET","BST","ICT"},a,"2","1",false));
    }
}
