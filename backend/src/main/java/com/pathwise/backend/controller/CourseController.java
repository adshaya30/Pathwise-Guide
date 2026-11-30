package com.pathwise.backend.controller;

import com.pathwise.backend.entity.Course;
import com.pathwise.backend.service.CourseService;
import com.pathwise.backend.service.TranslationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/courses")
@RequiredArgsConstructor
@CrossOrigin(origins = {"http://localhost:3000", "http://localhost:5173"}, allowCredentials = "true")
public class CourseController {

    private final CourseService courseService;
    private final TranslationService translationService;

    @GetMapping
    public ResponseEntity<List<Course>> getCourses(
            @RequestParam(value = "language", required = false) String language,
            @RequestHeader(value = "Accept-Language", required = false) String acceptLanguage
    ) {
        String lang = (language != null && !language.isBlank()) ? language : acceptLanguage;
        List<Course> courses = courseService.getAllCourses().stream()
                .filter(c -> Boolean.TRUE.equals(c.getIsActive()))
                .map(c -> translationService.applyTranslation(c, lang))
                .toList();
        return ResponseEntity.ok(courses);
    }

    @GetMapping("/{id}")
    public ResponseEntity<Course> getCourseById(
            @PathVariable UUID id,
            @RequestParam(value = "language", required = false) String language,
            @RequestHeader(value = "Accept-Language", required = false) String acceptLanguage
    ) {
        String lang = (language != null && !language.isBlank()) ? language : acceptLanguage;
        try {
            Course c = courseService.getCourseById(id);
            return ResponseEntity.ok(translationService.applyTranslation(c, lang));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }
}
