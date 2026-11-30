package com.pathwise.backend.controller.admin;

import com.pathwise.backend.dto.translation.CourseTranslationDto;
import com.pathwise.backend.dto.translation.TranslationStatsDto;
import com.pathwise.backend.dto.translation.UniversityTranslationDto;
import com.pathwise.backend.service.TranslationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin/translations")
@RequiredArgsConstructor
@CrossOrigin(origins = {"http://localhost:3000", "http://localhost:5173"}, allowCredentials = "true")
@Slf4j
public class AdminTranslationController {

    private final TranslationService translationService;

    @GetMapping("/courses")
    public ResponseEntity<List<CourseTranslationDto>> getCourseTranslations(
            @RequestParam(required = false) String language,
            @RequestParam(required = false) String status
    ) {
        return ResponseEntity.ok(translationService.getAllCourseTranslations(language, status));
    }

    @GetMapping("/universities")
    public ResponseEntity<List<UniversityTranslationDto>> getUniversityTranslations(
            @RequestParam(required = false) String language,
            @RequestParam(required = false) String status
    ) {
        return ResponseEntity.ok(translationService.getAllUniversityTranslations(language, status));
    }

    @PostMapping("/courses")
    public ResponseEntity<CourseTranslationDto> saveCourseTranslation(
            @RequestBody CourseTranslationDto dto
    ) {
        return ResponseEntity.ok(translationService.saveOrUpdateCourseTranslation(dto));
    }

    @PostMapping("/universities")
    public ResponseEntity<UniversityTranslationDto> saveUniversityTranslation(
            @RequestBody UniversityTranslationDto dto
    ) {
        return ResponseEntity.ok(translationService.saveOrUpdateUniversityTranslation(dto));
    }

    @PutMapping("/courses/{id}/status")
    public ResponseEntity<Map<String, Object>> updateCourseTranslationStatus(
            @PathVariable UUID id,
            @RequestParam String status
    ) {
        boolean updated = translationService.updateCourseTranslationStatus(id, status);
        if (!updated) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(Map.of("success", true, "id", id, "status", status.toUpperCase()));
    }

    @PutMapping("/universities/{id}/status")
    public ResponseEntity<Map<String, Object>> updateUniversityTranslationStatus(
            @PathVariable UUID id,
            @RequestParam String status
    ) {
        boolean updated = translationService.updateUniversityTranslationStatus(id, status);
        if (!updated) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(Map.of("success", true, "id", id, "status", status.toUpperCase()));
    }

    @GetMapping("/stats")
    public ResponseEntity<TranslationStatsDto> getTranslationStats() {
        return ResponseEntity.ok(translationService.getTranslationStats());
    }

    @PostMapping("/seed")
    public ResponseEntity<Map<String, Object>> seedTranslations() {
        translationService.seedDefaultTranslationsIfEmpty();
        return ResponseEntity.ok(Map.of("success", true, "stats", translationService.getTranslationStats()));
    }

    @GetMapping("/missing")
    public ResponseEntity<Map<String, Object>> getMissingTranslations(
            @RequestParam(defaultValue = "ta") String language
    ) {
        return ResponseEntity.ok(translationService.getMissingTranslations(language));
    }
}
