package com.pathwise.backend.controller;

import com.pathwise.backend.entity.*;
import com.pathwise.backend.service.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/academic")
@RequiredArgsConstructor
@CrossOrigin
public class PublicAcademicController {

    private final CourseService courseService;
    private final UniCodeService uniCodeService;
    private final CutoffService cutoffService;
    private final StreamService streamService;
    private final ArtsBasketService artsBasketService;
    private final SpecialProvisionService specialProvisionService;
    private final OlRequirementService olRequirementService;
    private final TranslationService translationService;
    private final AcademicRedisCache cache;

    @GetMapping("/courses")
    public ResponseEntity<List<Course>> getActiveCourses(
            @RequestParam(value = "language", required = false) String language,
            @RequestHeader(value = "Accept-Language", required = false) String acceptLanguage
    ) {
        String lang = (language != null && !language.isBlank()) ? language : acceptLanguage;
        String sanitized = translationService.sanitizeLanguage(lang);
        return ResponseEntity.ok(cache.getList("courses:" + sanitized, Course.class, () -> {
            var translations = translationService.getApprovedCourseTranslations(sanitized);
            return courseService.getAllCourses().stream()
                    .filter(Course::getIsActive)
                    .map(c -> translationService.applyApprovedTranslation(c, translations.get(c.getId())))
                    .toList();
        }));
    }

    @GetMapping("/uni-codes")
    public ResponseEntity<List<UniCode>> getUniCodes(
            @RequestParam(value = "language", required = false) String language,
            @RequestHeader(value = "Accept-Language", required = false) String acceptLanguage
    ) {
        String lang = (language != null && !language.isBlank()) ? language : acceptLanguage;
        String sanitized = translationService.sanitizeLanguage(lang);
        return ResponseEntity.ok(cache.getList("uni-codes:" + sanitized, UniCode.class,
                () -> loadUniCodes(sanitized)));
    }

    private List<UniCode> loadUniCodes(String sanitized) {
        List<UniCode> list = uniCodeService.getAllUniCodes();
        if ("en".equals(sanitized)) {
            return list;
        }
        var uniTrans = translationService.getApprovedUniversityTranslations(sanitized);
        var courseTrans = translationService.getApprovedCourseTranslations(sanitized);
        List<UniCode> translatedList = list.stream().map(u -> {
            UniCode copy = UniCode.builder()
                    .id(u.getId())
                    .code(u.getCode())
                    .courseId(u.getCourseId())
                    .courseName(u.getCourseName())
                    .universityName(u.getUniversityName())
                    .intake(u.getIntake())
                    .degreeProgram(u.getDegreeProgram())
                    .duration(u.getDuration())
                    .aptitudeTest(u.getAptitudeTest())
                    .createdAt(u.getCreatedAt())
                    .updatedAt(u.getUpdatedAt())
                    .build();
            if (u.getUniversityName() != null) {
                var ut = uniTrans.get(u.getUniversityName().trim().toLowerCase());
                if (ut != null && ut.getDisplayName() != null && !ut.getDisplayName().isBlank()) {
                    copy.setUniversityName(ut.getDisplayName());
                }
            }
            if (u.getCourseId() != null) {
                var ct = courseTrans.get(u.getCourseId());
                if (ct != null) {
                    if (ct.getCourseName() != null && !ct.getCourseName().isBlank()) {
                        copy.setCourseName(ct.getCourseName());
                    }
                    if (ct.getDegreeTitle() != null && !ct.getDegreeTitle().isBlank()) {
                        copy.setDegreeProgram(ct.getDegreeTitle());
                    }
                }
            }
            return copy;
        }).toList();
        return translatedList;
    }

    @GetMapping("/cutoffs")
    public ResponseEntity<List<Cutoff>> getCutoffs(@RequestParam(required = false) String academicYear) {
        String key = academicYear == null ? "all" : "year:" + academicYear;
        return ResponseEntity.ok(cache.getList("cutoffs:" + key, Cutoff.class,
                () -> cutoffService.getAllCutoffs(academicYear)));
    }

    @GetMapping("/streams")
    public ResponseEntity<List<Stream>> getStreams() {
        return ResponseEntity.ok(cache.getList("streams", Stream.class, streamService::getAllStreams));
    }

    @GetMapping("/baskets")
    public ResponseEntity<List<ArtsBasket>> getBaskets() {
        return ResponseEntity.ok(cache.getList("baskets", ArtsBasket.class, artsBasketService::getAllBaskets));
    }

    @GetMapping("/provisions")
    public ResponseEntity<List<SpecialProvision>> getProvisions() {
        return ResponseEntity.ok(cache.getList("provisions", SpecialProvision.class, specialProvisionService::getAllProvisions));
    }

    @GetMapping("/ol-requirements")
    public ResponseEntity<List<OlRequirement>> getOlRequirements() {
        return ResponseEntity.ok(cache.getList("ol-requirements", OlRequirement.class, olRequirementService::getAllRequirements));
    }

    @GetMapping("/subjects")
    public ResponseEntity<List<Subject>> getSubjects() {
        return ResponseEntity.ok(cache.getList("subjects", Subject.class, streamService::getAllSubjects));
    }

    @GetMapping("/streams/{streamId}/subjects")
    public ResponseEntity<List<StreamSubject>> getStreamSubjects(@PathVariable java.util.UUID streamId) {
        return ResponseEntity.ok(cache.getList("stream-subjects:" + streamId, StreamSubject.class,
                () -> streamService.getSubjectsForStream(streamId)));
    }
}
