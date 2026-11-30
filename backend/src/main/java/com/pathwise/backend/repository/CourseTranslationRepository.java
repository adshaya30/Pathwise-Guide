package com.pathwise.backend.repository;

import com.pathwise.backend.entity.CourseTranslation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface CourseTranslationRepository extends JpaRepository<CourseTranslation, UUID> {
    List<CourseTranslation> findByCourseId(UUID courseId);
    Optional<CourseTranslation> findByCourseIdAndLanguageCode(UUID courseId, String languageCode);
    Optional<CourseTranslation> findByCourseIdAndLanguageCodeAndStatus(UUID courseId, String languageCode, String status);
    List<CourseTranslation> findByLanguageCode(String languageCode);
    List<CourseTranslation> findByStatus(String status);
}
