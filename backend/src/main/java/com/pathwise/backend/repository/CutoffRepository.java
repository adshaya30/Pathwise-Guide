package com.pathwise.backend.repository;

import com.pathwise.backend.entity.Cutoff;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface CutoffRepository extends JpaRepository<Cutoff, UUID> {
    List<Cutoff> findByAcademicYearOrderByUniCodeAsc(String academicYear);
    List<Cutoff> findByUniCode(String uniCode);
    List<Cutoff> findByUniCodeId(UUID uniCodeId);
    Optional<Cutoff> findByUniCodeIdAndAcademicYear(UUID uniCodeId, String academicYear);
    Optional<Cutoff> findByUniCodeAndAcademicYear(String uniCode, String academicYear);
    Optional<Cutoff> findByCourseNameIgnoreCaseAndUniversityNameIgnoreCaseAndAcademicYear(String courseName, String universityName, String academicYear);
    Optional<Cutoff> findFirstByUniCodeIdAndAcademicYear(UUID uniCodeId, String academicYear);
    Optional<Cutoff> findFirstByUniCodeIgnoreCaseAndAcademicYear(String uniCode, String academicYear);
    Optional<Cutoff> findFirstByCourseNameIgnoreCaseAndUniversityNameIgnoreCaseAndAcademicYear(String courseName, String universityName, String academicYear);
    List<Cutoff> findAllByOrderByAcademicYearDescUniCodeAsc();
}

