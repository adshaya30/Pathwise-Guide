package com.pathwise.backend.service;

import com.pathwise.backend.entity.*;
import com.pathwise.backend.repository.*;
import java.math.BigDecimal;
import java.util.*;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class HandbookMatrixTest {
    private record Example(String code, String stream, String first, String second, String third) {}
    private static final List<Example> EXAMPLES = List.of(
        new Example("008","Physical Science","Physics","Combined Mathematics","Chemistry"),
        new Example("004","Biological Science","Agricultural Science","Mathematics","Chemistry"),
        new Example("016","Commerce","Accounting","Business Studies","Economics"),
        new Example("112","Arts","Tamil","History","English"),
        new Example("102","Technology","Engineering Technology","Science for Technology","ICT"),
        new Example("103","Technology","Bio-systems Technology","Science for Technology","ICT"),
        new Example("022","Other Stream","Economics","Physics","English")
    );

    @Test void districtBoundariesAndGeneralPaperIndependence() throws Exception {
        var districts = List.of("Colombo","Gampaha","Kalutara","Kandy","Matale","Nuwara Eliya",
            "Galle","Matara","Hambantota","Jaffna","Kilinochchi","Mannar","Vavuniya","Mullaitivu",
            "Batticaloa","Ampara","Trincomalee","Kurunegala","Puttalam","Anuradhapura","Polonnaruwa",
            "Badulla","Monaragala","Ratnapura","Kegalle");
        int evaluated = 0;
        for (var e : EXAMPLES) {
            var codes = mock(UniCodeRepository.class);
            var cutoffs = mock(CutoffRepository.class);
            var course = new UniCode();
            course.setCode(e.code()+"A");
            course.setCourseName("Fixture");
            course.setUniversityName("Test");
            var table = Cutoff.builder().academicYear("2025/26").uniCode(course.getCode()).build();
            // Distinct synthetic values detect district swaps, including negative cutoffs.
            for (int i=0; i<districts.size(); i++) {
                String column = districts.get(i).replace(" ","");
                Cutoff.class.getMethod("set"+column, BigDecimal.class).invoke(table,BigDecimal.valueOf(i-2,1));
            }
            when(codes.findAll()).thenReturn(List.of(course));
            when(cutoffs.findAllByOrderByAcademicYearDescUniCodeAsc()).thenReturn(List.of(table));
            var service = new EligibilityEngineServiceImpl(codes,cutoffs,mock(CourseRepository.class),mock(OlRequirementRepository.class));
            for (int i=0; i<districts.size(); i++) {
                for (int delta : new int[]{-1,0,1}) {
                    for (Integer cgt : new Integer[]{null,0,29,30,65,100}) {
                        var z = BigDecimal.valueOf(i-2,1).add(BigDecimal.valueOf(delta,4));
                        var r = AlResult.builder().stream(e.stream()).district(districts.get(i)).examYear("2025/26")
                            .subject1(e.first()).subject1Grade("B").subject2(e.second()).subject2Grade("A")
                            .subject3(e.third()).subject3Grade("S").zScore(z).cgtMarks(cgt).build();
                        var summary = service.evaluateEligibility(r);
                        var rows = summary.getEligibleUniCodes();
                        String context = e.code()+" "+districts.get(i)+" "+z+" CGT "+cgt;
                        assertEquals(1,rows.size(),context);
                        assertEquals(delta >= 0, summary.isEligible(),context);
                        assertEquals(delta < 0 ? "NOT_ELIGIBLE" : "ELIGIBLE",rows.get(0).getEligibilityStatus(),context);
                        r.setSubject1Grade("F");
                        assertEquals("NOT_ELIGIBLE",service.evaluateEligibility(r).getEligibleUniCodes().get(0).getEligibilityStatus(),context);
                        evaluated+=2;
                    }
                }
            }
        }
        assertEquals(6300,evaluated);
    }
}
