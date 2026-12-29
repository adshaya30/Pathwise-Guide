package com.pathwise.backend.service;

import java.util.List;
import java.util.stream.Stream;

/** Stable feature IDs shared with QuickGuide. Only registration enrolls a student. */
public final class StudentGuides {
    private StudentGuides() {}

    public static final String SIGNUP = "signup|";
    private static final List<String> ONBOARDING = List.of(
        "language", "dashboard", "results", "eligibility", "explorer", "scores",
        "saved", "ai", "before", "subjects"
    );
    // Add a new, versioned feature ID here only when announcing it to existing students too.
    private static final List<String> ANNOUNCEMENTS = List.of();

    public static boolean known(String feature) {
        return ONBOARDING.contains(feature) || forEveryone(feature);
    }

    public static boolean forEveryone(String feature) {
        return ANNOUNCEMENTS.contains(feature);
    }

    public static List<String> pending(String role, String history) {
        if (!"USER".equals(role)) return List.of();
        var onboarding = history != null && history.startsWith(SIGNUP)
            ? ONBOARDING.stream() : Stream.<String>empty();
        return Stream.concat(onboarding, ANNOUNCEMENTS.stream())
            .filter(feature -> history == null || !history.contains("|" + feature + "|"))
            .toList();
    }
}
