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
@CrossOrigin(origins = {"http://localhost:3000", "http://localhost:5173"}, allowCredentials = "true")
@RequiredArgsConstructor
@Slf4j
public class AlResultController {

    private final AlResultService alResultService;
    private final com.pathwise.backend.service.TranslationService translationService;

    @PostMapping("/results")
    public ResponseEntity<AlResultResponseDto> saveResults(
            @RequestBody AlResultRequestDto requestDto,
            @RequestHeader(value = "X-Anonymous-Id", required = false) String anonymousIdHeader,
            @RequestHeader(value = "Authorization", required = false) String authHeader
    ) {
        String anonymousId = (requestDto.getAnonymousId() != null && !requestDto.getAnonymousId().isBlank())
                ? requestDto.getAnonymousId()
                : anonymousIdHeader;
        AlResultResponseDto response = alResultService.saveResults(requestDto, null, anonymousId);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/results")
    public ResponseEntity<AlResultResponseDto> getLatestResults(
            @RequestHeader(value = "X-Anonymous-Id", required = false) String anonymousIdHeader,
            @RequestParam(value = "anonymousId", required = false) String anonymousIdParam
    ) {
        String anonymousId = (anonymousIdParam != null && !anonymousIdParam.isBlank())
                ? anonymousIdParam
                : anonymousIdHeader;
        AlResultResponseDto response = alResultService.getLatestResults(null, anonymousId);
        if (response == null) {
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.ok(response);
    }

    @PostMapping("/evaluate")
    public ResponseEntity<EligibilityResultDto> evaluateLatest(
            @RequestHeader(value = "X-Anonymous-Id", required = false) String anonymousIdHeader,
            @RequestParam(value = "anonymousId", required = false) String anonymousIdParam
    ) {
        String anonymousId = (anonymousIdParam != null && !anonymousIdParam.isBlank())
                ? anonymousIdParam
                : anonymousIdHeader;
        return ResponseEntity.ok(alResultService.evaluateLatestEligibility(null, anonymousId));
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
            @RequestHeader(value = "X-Anonymous-Id", required = false) String anonymousIdHeader,
            @RequestParam(value = "anonymousId", required = false) String anonymousIdParam
    ) {
        String anonymousId = (anonymousIdParam != null && !anonymousIdParam.isBlank())
                ? anonymousIdParam
                : anonymousIdHeader;
        String lang = (language != null && !language.isBlank()) ? language : acceptLanguage;
        AfterAlCatalogResponseDto response = alResultService.getEligibleCourses(null, anonymousId, filter, search);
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
            @RequestHeader(value = "X-Anonymous-Id", required = false) String anonymousIdHeader,
            @RequestParam(value = "anonymousId", required = false) String anonymousIdParam
    ) {
        String anonymousId = (anonymousIdParam != null && !anonymousIdParam.isBlank())
                ? anonymousIdParam
                : anonymousIdHeader;
        String lang = (language != null && !language.isBlank()) ? language : acceptLanguage;
        AfterAlUniversitiesResponseDto response = alResultService.getUniversities(null, anonymousId, filter, search);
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
            @RequestHeader(value = "X-Anonymous-Id", required = false) String anonymousIdHeader,
            @RequestParam(value = "anonymousId", required = false) String anonymousIdParam
    ) {
        String anonymousId = (anonymousIdParam != null && !anonymousIdParam.isBlank())
                ? anonymousIdParam
                : anonymousIdHeader;
        String lang = (language != null && !language.isBlank()) ? language : acceptLanguage;
        AfterAlCatalogResponseDto response = alResultService.compareCourses(null, anonymousId, request.getUniCodes());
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
            @RequestHeader(value = "X-Anonymous-Id", required = false) String anonymousIdHeader,
            @RequestParam(value = "anonymousId", required = false) String anonymousIdParam
    ) {
        String anonymousId = (anonymousIdParam != null && !anonymousIdParam.isBlank())
                ? anonymousIdParam
                : anonymousIdHeader;
        String lang = (language != null && !language.isBlank()) ? language : acceptLanguage;
        AfterAlCatalogResponseDto response = alResultService.getCourseDetail(null, anonymousId, uniCode);
        if (response != null && response.getCourses() != null) {
            translationService.translateCourseViews(response.getCourses(), lang);
        }
        return ResponseEntity.ok(response);
    }
}
