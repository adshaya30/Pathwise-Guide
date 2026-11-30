package com.pathwise.backend.repository;

import com.pathwise.backend.entity.UniCode;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface UniCodeRepository extends JpaRepository<UniCode, UUID> {
    Optional<UniCode> findByCode(String code);
    Optional<UniCode> findFirstByCode(String code);
    Optional<UniCode> findFirstByCodeIgnoreCase(String code);
    List<UniCode> findByCourseId(UUID courseId);
    List<UniCode> findByUniversityNameIgnoreCase(String universityName);
    List<UniCode> findAllByOrderByCodeAsc();
    Optional<UniCode> findByCourseIdAndUniversityNameIgnoreCase(UUID courseId, String universityName);
    Optional<UniCode> findFirstByCourseIdAndUniversityNameIgnoreCase(UUID courseId, String universityName);
    Optional<UniCode> findByCourseNameIgnoreCaseAndUniversityNameIgnoreCase(String courseName, String universityName);
    Optional<UniCode> findFirstByCourseNameIgnoreCaseAndUniversityNameIgnoreCase(String courseName, String universityName);
}

