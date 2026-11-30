package com.pathwise.backend.service;

import com.pathwise.backend.entity.Course;
import com.pathwise.backend.repository.CourseRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class CourseService {

    private final CourseRepository courseRepository;
    private final com.pathwise.backend.repository.UniCodeRepository uniCodeRepository;

    public List<Course> getAllCourses() {
        return courseRepository.findAllByOrderByCodeAsc().stream()
                .sorted((a, b) -> compareCourseCodes(a.getCode(), b.getCode()))
                .toList();
    }

    public static int compareCourseCodes(String a, String b) {
        String codeA = a != null ? a.trim() : "";
        String codeB = b != null ? b.trim() : "";

        boolean isStdA = codeA.matches("^\\d{3}[A-Za-z]?$");
        boolean isStdB = codeB.matches("^\\d{3}[A-Za-z]?$");

        if (isStdA && !isStdB) return -1;
        if (!isStdA && isStdB) return 1;

        if (isStdA && isStdB) {
            int numA = Integer.parseInt(codeA.substring(0, 3));
            int numB = Integer.parseInt(codeB.substring(0, 3));
            if (numA != numB) return Integer.compare(numA, numB);
            return codeA.compareToIgnoreCase(codeB);
        }

        return codeA.compareToIgnoreCase(codeB);
    }

    public Course getCourseById(UUID id) {
        return courseRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Course not found: " + id));
    }

    @Transactional
    public Course createCourse(Course course) {
        return courseRepository.save(course);
    }

    @Transactional
    public Course updateCourse(UUID id, Course updated) {
        Course existing = getCourseById(id);
        existing.setCode(updated.getCode());
        existing.setName(updated.getName());
        existing.setStreamId(updated.getStreamId());
        existing.setStreamName(updated.getStreamName());
        existing.setTotalIntake(updated.getTotalIntake());
        existing.setMinimumEligibility(updated.getMinimumEligibility());
        existing.setDurationYears(updated.getDurationYears());
        existing.setDegreeTitle(updated.getDegreeTitle());
        existing.setDetails(updated.getDetails());
        existing.setMinimumRequirements(updated.getMinimumRequirements());
        existing.setIsActive(updated.getIsActive());
        Course saved = courseRepository.save(existing);

        // Cascade Course Name or Code changes to connected UniCodes
        if (uniCodeRepository != null) {
            try {
                List<com.pathwise.backend.entity.UniCode> connectedUniCodes = uniCodeRepository.findByCourseId(id);
                for (com.pathwise.backend.entity.UniCode uc : connectedUniCodes) {
                    boolean changed = false;
                    if (saved.getName() != null && !saved.getName().equals(uc.getCourseName())) {
                        uc.setCourseName(saved.getName());
                        changed = true;
                    }
                    if (saved.getCode() != null && saved.getCode().matches("^[0-9]{3}$")) {
                        String oldCode = uc.getCode();
                        if (oldCode != null && oldCode.length() >= 4) {
                            String suffix = oldCode.substring(3);
                            String newUniCode = saved.getCode() + suffix;
                            if (!newUniCode.equals(oldCode)) {
                                uc.setCode(newUniCode);
                                changed = true;
                            }
                        }
                    }
                    if (changed) {
                        uniCodeRepository.save(uc);
                    }
                }
            } catch (Exception ignored) {}
        }

        return saved;
    }

    @Transactional
    public void deleteCourse(UUID id) {
        courseRepository.deleteById(id);
    }
}

