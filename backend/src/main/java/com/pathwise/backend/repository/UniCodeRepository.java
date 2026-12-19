package com.pathwise.backend.repository;

import com.pathwise.backend.entity.UniCode;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface UniCodeRepository extends JpaRepository<UniCode, UUID> {
    interface CourseStream {
        String getUniCode();
        String getStreamName();
    }

    @Query("select u.code as uniCode, c.streamName as streamName from UniCode u " +
           "join Course c on c.id = u.courseId where c.streamName is not null")
    List<CourseStream> findCourseStreams();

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

