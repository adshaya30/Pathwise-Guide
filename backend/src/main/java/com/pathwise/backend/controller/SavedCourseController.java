package com.pathwise.backend.controller;

import com.pathwise.backend.dto.afteral.SavedCourseDto;
import com.pathwise.backend.service.SavedCourseService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/saved-courses")
@RequiredArgsConstructor
@Slf4j
public class SavedCourseController {

    private final SavedCourseService savedCourseService;

    @GetMapping
    public ResponseEntity<List<SavedCourseDto>> getSavedCourses(
            java.security.Principal principal
    ) {
        return ResponseEntity.ok(savedCourseService.getSavedCourses(principal.getName(), null));
    }

    @PostMapping
    public ResponseEntity<SavedCourseDto> saveCourse(
            @RequestBody Map<String, String> body,
            java.security.Principal principal
    ) {
        String uniCode = body.get("uniCode");
        return ResponseEntity.ok(savedCourseService.saveCourse(principal.getName(), null, uniCode));
    }

    @DeleteMapping("/{uniCode}")
    public ResponseEntity<Void> removeCourse(
            @PathVariable String uniCode,
            java.security.Principal principal
    ) {
        savedCourseService.removeCourse(principal.getName(), null, uniCode);
        return ResponseEntity.ok().build();
    }

}
