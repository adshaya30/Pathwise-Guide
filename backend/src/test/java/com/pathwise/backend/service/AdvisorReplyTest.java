package com.pathwise.backend.service;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class AdvisorReplyTest {
    @Test
    void keepsExactScoresAndExtraRecordsWithoutGenericAdvice() {
        String reply = HybridAdvisorService.fallbackAnswer("Courses?",
                "### CUTOFFS\n- A -> Min Z-Score (Jaffna): 1.7425\n- B\n- C\n- D\n");
        assertTrue(reply.contains("(Jaffna): 1.7425"));
        assertTrue(reply.endsWith("- B\n- C\n---\n- D"));
        assertFalse(reply.contains("###"));
        assertFalse(reply.contains("Strategic Advice"));
    }

    @Test
    void shortAnswersStayOpenAndMissingRecordsGiveAShortLocalizedRetry() {
        assertFalse(HybridAdvisorService.fallbackAnswer("Law?", "- Law").contains("---"));
        assertTrue(HybridAdvisorService.fallbackAnswer("சட்டம்?", "").contains("மீண்டும்"));
        assertTrue(HybridAdvisorService.fallbackAnswer("නීතිය?", "").contains("නැවත"));
        assertTrue(HybridAdvisorService.fallbackAnswer("Law?", "").contains("try again"));
    }
}
