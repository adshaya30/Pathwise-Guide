package com.pathwise.backend.service;

import com.pathwise.backend.repository.AlResultRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class GuestMigrationService {
    private final AlResultRepository results;
    private final SavedCourseService savedCourses;

    public GuestMigrationService(AlResultRepository results, SavedCourseService savedCourses) {
        this.results = results;
        this.savedCourses = savedCourses;
    }

    @Transactional
    public void migrate(String email, String guestId) {
        if (guestId == null || email == null) return;
        savedCourses.mergeAnonymousToUser(email, guestId);
        if (results.findTopByUserEmailOrderByUpdatedAtDesc(email).isEmpty()) {
            results.findTopByAnonymousIdAndUserEmailIsNullOrderByUpdatedAtDesc(guestId)
                .ifPresent(result -> {
                    result.setUserEmail(email);
                    result.setAnonymousId(null);
                    results.save(result);
                });
        }
    }
}
