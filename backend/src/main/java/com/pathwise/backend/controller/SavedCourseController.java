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
@CrossOrigin(origins = {"http://localhost:3000", "http://localhost:5173"}, allowCredentials = "true")
@RequiredArgsConstructor
@Slf4j
public class SavedCourseController {

    private final SavedCourseService savedCourseService;

    @GetMapping
    public ResponseEntity<List<SavedCourseDto>> getSavedCourses(
            @RequestHeader(value = "X-Anonymous-Id", required = false) String anonymousIdHeader,
            @RequestParam(value = "anonymousId", required = false) String anonymousIdParam
    ) {
        String anonymousId = (anonymousIdParam != null && !anonymousIdParam.isBlank())
                ? anonymousIdParam
                : anonymousIdHeader;
        return ResponseEntity.ok(savedCourseService.getSavedCourses(null, anonymousId));
    }

    @PostMapping
    public ResponseEntity<SavedCourseDto> saveCourse(
            @RequestBody Map<String, String> body,
            @RequestHeader(value = "X-Anonymous-Id", required = false) String anonymousIdHeader
    ) {
        String anonymousId = (anonymousIdHeader != null && !anonymousIdHeader.isBlank())
                ? anonymousIdHeader
                : body.get("anonymousId");
        String uniCode = body.get("uniCode");
        return ResponseEntity.ok(savedCourseService.saveCourse(null, anonymousId, uniCode));
    }

    @DeleteMapping("/{uniCode}")
    public ResponseEntity<Void> removeCourse(
            @PathVariable String uniCode,
            @RequestHeader(value = "X-Anonymous-Id", required = false) String anonymousIdHeader,
            @RequestParam(value = "anonymousId", required = false) String anonymousIdParam
    ) {
        String anonymousId = (anonymousIdParam != null && !anonymousIdParam.isBlank())
                ? anonymousIdParam
                : anonymousIdHeader;
        savedCourseService.removeCourse(null, anonymousId, uniCode);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/merge")
    public ResponseEntity<Map<String, Object>> merge(
            @RequestBody Map<String, String> body,
            @RequestHeader(value = "X-Anonymous-Id", required = false) String anonymousIdHeader
    ) {
        String anonymousId = (body.get("anonymousId") != null && !body.get("anonymousId").isBlank())
                ? body.get("anonymousId")
                : anonymousIdHeader;
        int merged = savedCourseService.mergeAnonymousToUser(body.get("userEmail"), anonymousId);
        return ResponseEntity.ok(Map.of("merged", merged));
    }
}
