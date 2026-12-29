package com.pathwise.backend.service;

public final class AdmissionsCycle {
    private AdmissionsCycle() {}
    public static final String YEAR = "2025/26";

    public static boolean matches(String value) {
        return value != null && value.replace(" ", "").matches("2025[/-](?:20)?26");
    }
}
