package com.pathwise.backend.service;

import com.pathwise.backend.dto.afteral.*;

import java.util.List;

public interface AlResultService {
    AlResultResponseDto saveResults(AlResultRequestDto requestDto, String userEmail, String anonymousId);
    AlResultResponseDto getLatestResults(String userEmail, String anonymousId);
    EligibilityResultDto evaluateLatestEligibility(String userEmail, String anonymousId);
    List<CutoffResponseDto> getCutoffMarks(String academicYear, String district, String search);
    List<String> getDistinctAcademicYears();
    List<String> getDistinctDistricts();
    AfterAlCatalogResponseDto getEligibleCourses(String userEmail, String anonymousId, String filter, String search);
    AfterAlUniversitiesResponseDto getUniversities(String userEmail, String anonymousId, String filter, String search);
    AfterAlCatalogResponseDto compareCourses(String userEmail, String anonymousId, List<String> uniCodes);
    AfterAlCatalogResponseDto getCourseDetail(String userEmail, String anonymousId, String uniCode);
}
