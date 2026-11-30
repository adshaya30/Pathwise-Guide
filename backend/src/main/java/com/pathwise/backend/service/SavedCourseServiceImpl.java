package com.pathwise.backend.service;

import com.pathwise.backend.dto.afteral.SavedCourseDto;
import com.pathwise.backend.entity.SavedCourse;
import com.pathwise.backend.repository.SavedCourseRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Slf4j
public class SavedCourseServiceImpl implements SavedCourseService {

    private final SavedCourseRepository savedCourseRepository;

    @Override
    @Transactional(readOnly = true)
    public List<SavedCourseDto> getSavedCourses(String userEmail, String anonymousId) {
        List<SavedCourse> list;
        if (userEmail != null && !userEmail.isBlank()) {
            list = savedCourseRepository.findByUserEmailOrderBySavedAtDesc(userEmail);
        } else if (anonymousId != null && !anonymousId.isBlank()) {
            list = savedCourseRepository.findByAnonymousIdAndUserEmailIsNullOrderBySavedAtDesc(anonymousId);
        } else {
            return List.of();
        }

        DateTimeFormatter dtf = DateTimeFormatter.ISO_OFFSET_DATE_TIME;
        return list.stream()
                .map(s -> SavedCourseDto.builder()
                        .uniCode(s.getUniCode())
                        .savedAt(s.getSavedAt() != null ? s.getSavedAt().format(dtf) : null)
                        .build())
                .toList();
    }

    @Override
    @Transactional
    public SavedCourseDto saveCourse(String userEmail, String anonymousId, String uniCode) {
        if (uniCode == null || uniCode.isBlank()) {
            throw new IllegalArgumentException("uniCode cannot be blank");
        }

        String code = uniCode.trim();
        Optional<SavedCourse> existing;
        if (userEmail != null && !userEmail.isBlank()) {
            existing = savedCourseRepository.findByUserEmailAndUniCode(userEmail, code);
        } else {
            existing = savedCourseRepository.findByAnonymousIdAndUniCodeAndUserEmailIsNull(anonymousId, code);
        }

        SavedCourse entity;
        if (existing.isPresent()) {
            entity = existing.get();
        } else {
            entity = SavedCourse.builder()
                    .userEmail(userEmail)
                    .anonymousId(anonymousId)
                    .uniCode(code)
                    .build();
            entity = savedCourseRepository.save(entity);
        }

        DateTimeFormatter dtf = DateTimeFormatter.ISO_OFFSET_DATE_TIME;
        return SavedCourseDto.builder()
                .uniCode(entity.getUniCode())
                .savedAt(entity.getSavedAt() != null ? entity.getSavedAt().format(dtf) : null)
                .build();
    }

    @Override
    @Transactional
    public void removeCourse(String userEmail, String anonymousId, String uniCode) {
        if (uniCode == null || uniCode.isBlank()) return;
        String code = uniCode.trim();
        if (userEmail != null && !userEmail.isBlank()) {
            savedCourseRepository.deleteByUserEmailAndUniCode(userEmail, code);
        } else if (anonymousId != null && !anonymousId.isBlank()) {
            savedCourseRepository.deleteByAnonymousIdAndUniCodeAndUserEmailIsNull(anonymousId, code);
        }
    }

    @Override
    @Transactional
    public int mergeAnonymousToUser(String userEmail, String anonymousId) {
        if (userEmail == null || anonymousId == null) return 0;
        List<SavedCourse> anonCourses = savedCourseRepository.findByAnonymousIdAndUserEmailIsNullOrderBySavedAtDesc(anonymousId);
        int merged = 0;
        for (SavedCourse sc : anonCourses) {
            if (sc.getUserEmail() != null) continue;
            Optional<SavedCourse> userExisting = savedCourseRepository.findByUserEmailAndUniCode(userEmail, sc.getUniCode());
            if (userExisting.isEmpty()) {
                sc.setUserEmail(userEmail);
                sc.setAnonymousId(null);
                savedCourseRepository.save(sc);
                merged++;
            } else {
                savedCourseRepository.delete(sc);
            }
        }
        return merged;
    }
}
