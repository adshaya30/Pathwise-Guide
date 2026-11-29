package com.pathwise.backend.controller;

import com.pathwise.backend.entity.UniversityTranslation;
import com.pathwise.backend.service.TranslationService;
import com.pathwise.backend.service.UniCodeService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/universities")
@RequiredArgsConstructor
@CrossOrigin(origins = {"http://localhost:3000", "http://localhost:5173"}, allowCredentials = "true")
public class UniversityController {

    private final UniCodeService uniCodeService;
    private final TranslationService translationService;

    @GetMapping
    public ResponseEntity<List<Map<String, String>>> getUniversities(
            @RequestParam(value = "language", required = false) String language,
            @RequestHeader(value = "Accept-Language", required = false) String acceptLanguage
    ) {
        String lang = (language != null && !language.isBlank()) ? language : acceptLanguage;
        String sanitized = translationService.sanitizeLanguage(lang);
        Map<String, UniversityTranslation> translations = translationService.getApprovedUniversityTranslations(sanitized);

        List<String> distinctUnis = uniCodeService.getAllUniCodes().stream()
                .map(u -> u.getUniversityName() != null ? u.getUniversityName().trim() : "")
                .filter(n -> !n.isEmpty())
                .distinct()
                .sorted()
                .toList();

        List<Map<String, String>> result = distinctUnis.stream().map(uni -> {
            Map<String, String> item = new HashMap<>();
            item.put("originalName", uni);
            UniversityTranslation ut = translations.get(uni.toLowerCase());
            item.put("name", (ut != null && ut.getDisplayName() != null && !ut.getDisplayName().isBlank()) ? ut.getDisplayName() : uni);
            item.put("language", sanitized);
            return item;
        }).toList();

        return ResponseEntity.ok(result);
    }
}
