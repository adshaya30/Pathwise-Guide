package com.pathwise.backend.repository;

import com.pathwise.backend.entity.UniversityTranslation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface UniversityTranslationRepository extends JpaRepository<UniversityTranslation, UUID> {
    List<UniversityTranslation> findByUniversityName(String universityName);
    Optional<UniversityTranslation> findByUniversityNameAndLanguageCode(String universityName, String languageCode);
    Optional<UniversityTranslation> findByUniversityNameAndLanguageCodeAndStatus(String universityName, String languageCode, String status);
    List<UniversityTranslation> findByLanguageCode(String languageCode);
    List<UniversityTranslation> findByStatus(String status);
}
