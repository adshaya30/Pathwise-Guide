package com.pathwise.backend;

import com.pathwise.backend.service.StudentGuides;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class StudentGuidesTest {
    @Test void existingUsersAndAdminsDoNotGetOnboarding() {
        assertTrue(StudentGuides.pending("USER", null).isEmpty());
        assertTrue(StudentGuides.pending("USER", "legacy|notice|").isEmpty());
        assertTrue(StudentGuides.pending("ADMIN", StudentGuides.SIGNUP).isEmpty());
        assertFalse(StudentGuides.known("ai|saved"));
    }

    @Test void completionIsPerFeature() {
        var start = StudentGuides.pending("USER", StudentGuides.SIGNUP);
        assertTrue(start.contains("language"));
        assertTrue(start.contains("dashboard"));
        var remaining = StudentGuides.pending("USER", StudentGuides.SIGNUP + "language|ai|");
        assertFalse(remaining.contains("language"));
        assertFalse(remaining.contains("ai"));
        assertTrue(remaining.contains("dashboard"));
        assertEquals(start.size() - 2, remaining.size());
    }
}
