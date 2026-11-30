package com.pathwise.backend.service;

import com.pathwise.backend.entity.Course;
import com.pathwise.backend.entity.UniCode;
import com.pathwise.backend.repository.CourseRepository;
import com.pathwise.backend.repository.UniCodeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class UniCodeService {

    private final UniCodeRepository uniCodeRepository;
    private final CourseRepository courseRepository;
    private final com.pathwise.backend.repository.CutoffRepository cutoffRepository;

    public List<UniCode> getAllUniCodes() {
        return uniCodeRepository.findAllByOrderByCodeAsc();
    }

    public UniCode getUniCodeById(UUID id) {
        return uniCodeRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("UniCode not found: " + id));
    }

    @Transactional
    public UniCode createUniCode(UniCode uniCode) {
        // Populate course name if courseId is given
        if (uniCode.getCourseId() != null) {
            courseRepository.findById(uniCode.getCourseId())
                    .ifPresent(c -> uniCode.setCourseName(c.getName()));
        }
        return uniCodeRepository.save(uniCode);
    }

    @Transactional
    public UniCode updateUniCode(UUID id, UniCode updated) {
        UniCode existing = getUniCodeById(id);
        existing.setCode(updated.getCode());
        existing.setCourseId(updated.getCourseId());
        existing.setCourseName(updated.getCourseName());
        existing.setUniversityName(updated.getUniversityName());
        existing.setIntake(updated.getIntake());
        existing.setDegreeProgram(updated.getDegreeProgram());
        existing.setDuration(updated.getDuration());
        existing.setAptitudeTest(updated.getAptitudeTest());

        if (existing.getCourseId() != null) {
            courseRepository.findById(existing.getCourseId())
                    .ifPresent(c -> existing.setCourseName(c.getName()));
        }

        UniCode saved = uniCodeRepository.save(existing);

        // Cascade UniCode / CourseName / UniversityName updates to Cutoffs
        if (cutoffRepository != null) {
            try {
                List<com.pathwise.backend.entity.Cutoff> connectedCutoffs = cutoffRepository.findByUniCodeId(id);
                for (com.pathwise.backend.entity.Cutoff c : connectedCutoffs) {
                    boolean changed = false;
                    if (saved.getCode() != null && !saved.getCode().equals(c.getUniCode())) {
                        c.setUniCode(saved.getCode());
                        changed = true;
                    }
                    if (saved.getCourseName() != null && !saved.getCourseName().equals(c.getCourseName())) {
                        c.setCourseName(saved.getCourseName());
                        changed = true;
                    }
                    if (saved.getUniversityName() != null && !saved.getUniversityName().equals(c.getUniversityName())) {
                        c.setUniversityName(saved.getUniversityName());
                        changed = true;
                    }
                    if (changed) {
                        cutoffRepository.save(c);
                    }
                }
            } catch (Exception ignored) {}
        }

        return saved;
    }

    @Transactional
    public void deleteUniCode(UUID id) {
        uniCodeRepository.deleteById(id);
    }
}
