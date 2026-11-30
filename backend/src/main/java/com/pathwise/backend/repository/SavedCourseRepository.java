package com.pathwise.backend.repository;

import com.pathwise.backend.entity.SavedCourse;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface SavedCourseRepository extends JpaRepository<SavedCourse, UUID> {
    List<SavedCourse> findByUserEmailOrderBySavedAtDesc(String userEmail);
    List<SavedCourse> findByAnonymousIdAndUserEmailIsNullOrderBySavedAtDesc(String anonymousId);
    Optional<SavedCourse> findByUserEmailAndUniCode(String userEmail, String uniCode);
    Optional<SavedCourse> findByAnonymousIdAndUniCodeAndUserEmailIsNull(String anonymousId, String uniCode);
    void deleteByUserEmailAndUniCode(String userEmail, String uniCode);
    void deleteByAnonymousIdAndUniCodeAndUserEmailIsNull(String anonymousId, String uniCode);
}
