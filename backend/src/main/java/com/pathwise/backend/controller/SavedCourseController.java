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
            java.security.Principal principal, jakarta.servlet.http.HttpServletRequest servletRequest
    ) {
        String anonymousId = principal == null ? guestId(servletRequest) : null;
        return ResponseEntity.ok(savedCourseService.getSavedCourses(principal == null ? null : principal.getName(), anonymousId));
    }

    @PostMapping
    public ResponseEntity<SavedCourseDto> saveCourse(
            @RequestBody Map<String, String> body,
            java.security.Principal principal, jakarta.servlet.http.HttpServletRequest servletRequest
    ) {
        String anonymousId = principal == null ? guestId(servletRequest) : null;
        String uniCode = body.get("uniCode");
        return ResponseEntity.ok(savedCourseService.saveCourse(principal == null ? null : principal.getName(), anonymousId, uniCode));
    }

    @DeleteMapping("/{uniCode}")
    public ResponseEntity<Void> removeCourse(
            @PathVariable String uniCode,
            java.security.Principal principal, jakarta.servlet.http.HttpServletRequest servletRequest
    ) {
        String anonymousId = principal == null ? guestId(servletRequest) : null;
        savedCourseService.removeCourse(principal == null ? null : principal.getName(), anonymousId, uniCode);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/merge")
    public ResponseEntity<Map<String, Object>> merge(
            @RequestBody Map<String, String> body,
            java.security.Principal principal, jakarta.servlet.http.HttpServletRequest servletRequest
    ) {
        String anonymousId = principal == null ? guestId(servletRequest) : null;
        if (principal == null) return ResponseEntity.status(401).build();
        int merged = savedCourseService.mergeAnonymousToUser(principal.getName(), guestId(servletRequest));
        return ResponseEntity.ok(Map.of("merged", merged));
    }
    private String guestId(jakarta.servlet.http.HttpServletRequest request) {
        var session = request.getSession(true);
        synchronized (session) {
            String id = (String) session.getAttribute("pathwiseGuestId");
            if (id == null) {
                id = java.util.UUID.randomUUID().toString();
                session.setAttribute("pathwiseGuestId", id);
            }
            return id;
        }
    }
}
