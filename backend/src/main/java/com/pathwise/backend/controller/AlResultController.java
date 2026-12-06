package com.pathwise.backend.controller;

import com.pathwise.backend.dto.afteral.*;
import com.pathwise.backend.service.AlResultService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/after-al")
@RequiredArgsConstructor
@Slf4j
public class AlResultController {

    private final AlResultService alResultService;
    private final com.pathwise.backend.service.TranslationService translationService;

    @PostMapping("/results")
    public ResponseEntity<AlResultResponseDto> saveResults(
            @RequestBody AlResultRequestDto requestDto,
            java.security.Principal principal
    ) {
        AlResultResponseDto response = alResultService.saveResults(requestDto, principal.getName(), null);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/results")
    public ResponseEntity<AlResultResponseDto> getLatestResults(
            java.security.Principal principal
    ) {
        AlResultResponseDto response = alResultService.getLatestResults(principal.getName(), null);
        if (response == null) {
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.ok(response);
    }

    @PostMapping("/evaluate")
    public ResponseEntity<EligibilityResultDto> evaluateLatest(
            java.security.Principal principal
    ) {
        return ResponseEntity.ok(alResultService.evaluateLatestEligibility(principal.getName(), null));
    }

    @GetMapping("/cutoffs")
    public ResponseEntity<List<CutoffResponseDto>> getCutoffs(
            @RequestParam(value = "academicYear", required = false) String academicYear,
            @RequestParam(value = "district", required = false) String district,
            @RequestParam(value = "search", required = false) String search
    ) {
        return ResponseEntity.ok(alResultService.getCutoffMarks(academicYear, district, search));
    }

    @GetMapping("/cutoffs/filters")
    public ResponseEntity<Map<String, Object>> getCutoffFilters() {
        return ResponseEntity.ok(Map.of(
                "academicYears", alResultService.getDistinctAcademicYears(),
                "districts", alResultService.getDistinctDistricts()
        ));
    }

    @GetMapping("/eligible-courses")
    public ResponseEntity<AfterAlCatalogResponseDto> getEligibleCourses(
            @RequestParam(value = "filter", required = false, defaultValue = "all") String filter,
            @RequestParam(value = "search", required = false) String search,
            @RequestParam(value = "language", required = false) String language,
            @RequestHeader(value = "Accept-Language", required = false) String acceptLanguage,
            java.security.Principal principal
    ) {
        String lang = (language != null && !language.isBlank()) ? language : acceptLanguage;
        AfterAlCatalogResponseDto response = alResultService.getEligibleCourses(principal.getName(), null, filter, search);
        if (response != null && response.getCourses() != null) {
            translationService.translateCourseViews(response.getCourses(), lang);
        }
        return ResponseEntity.ok(response);
    }

    @GetMapping("/universities")
    public ResponseEntity<AfterAlUniversitiesResponseDto> getUniversities(
            @RequestParam(value = "filter", required = false, defaultValue = "all") String filter,
            @RequestParam(value = "search", required = false) String search,
            @RequestParam(value = "language", required = false) String language,
            @RequestHeader(value = "Accept-Language", required = false) String acceptLanguage,
            java.security.Principal principal
    ) {
        String lang = (language != null && !language.isBlank()) ? language : acceptLanguage;
        AfterAlUniversitiesResponseDto response = alResultService.getUniversities(principal.getName(), null, filter, search);
        if (response != null && response.getUniversities() != null) {
            translationService.translateUniversityGroups(response.getUniversities(), lang);
        }
        return ResponseEntity.ok(response);
    }

    @PostMapping("/compare")
    public ResponseEntity<AfterAlCatalogResponseDto> compareCourses(
            @RequestBody CompareCoursesRequestDto request,
            @RequestParam(value = "language", required = false) String language,
            @RequestHeader(value = "Accept-Language", required = false) String acceptLanguage,
            java.security.Principal principal
    ) {
        String lang = (language != null && !language.isBlank()) ? language : acceptLanguage;
        AfterAlCatalogResponseDto response = alResultService.compareCourses(principal.getName(), null, request.getUniCodes());
        if (response != null && response.getCourses() != null) {
            translationService.translateCourseViews(response.getCourses(), lang);
        }
        return ResponseEntity.ok(response);
    }

    @GetMapping("/courses/{uniCode}")
    public ResponseEntity<AfterAlCatalogResponseDto> getCourseDetail(
            @PathVariable String uniCode,
            @RequestParam(value = "language", required = false) String language,
            @RequestHeader(value = "Accept-Language", required = false) String acceptLanguage,
            java.security.Principal principal
    ) {
        String lang = (language != null && !language.isBlank()) ? language : acceptLanguage;
        AfterAlCatalogResponseDto response = alResultService.getCourseDetail(principal.getName(), null, uniCode);
        if (response != null && response.getCourses() != null) {
            translationService.translateCourseViews(response.getCourses(), lang);
        }
        return ResponseEntity.ok(response);
    }
}
