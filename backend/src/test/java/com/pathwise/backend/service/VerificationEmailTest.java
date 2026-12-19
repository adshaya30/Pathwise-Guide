package com.pathwise.backend.service;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class VerificationEmailTest {
    @Test
    void rendersThePurposeAndOneSixDigitCodeInTheBrandedEmail() {
        String html = AuthChallengeService.verificationEmail("Verify your email address", "012345");
        assertTrue(html.contains("Verify your email address"));
        assertTrue(html.contains(">012345<"));
        assertEquals(html.indexOf("012345"), html.lastIndexOf("012345"));
        assertTrue(html.contains("5 minutes"));
        assertTrue(html.contains("#00452e"));
        assertFalse(html.contains("#1b497d"));
    }
}
