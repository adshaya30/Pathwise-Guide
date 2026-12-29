package com.pathwise.backend.service;

import com.pathwise.backend.entity.UniCode;
import java.util.List;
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

    @Test
    void beforeAlAnswersSkipRepeatedGreetingsAndSeparateTheVerdict() {
        assertEquals("**ஆம்**\nகாரணம்", HybridAdvisorService.directReply("படிக்க முடியுமா?", "வணக்கம்!\n**ஆம்** காரணம்"));
        assertEquals("**No**\nReason", HybridAdvisorService.directReply("Hi, can I apply?", "Hi! **No** Reason"));
        assertEquals("**නැහැ**\nහේතුව", HybridAdvisorService.directReply("පුළුවන්ද?", "ආයුබෝවන්! **නැහැ** හේතුව"));
        assertEquals("Hello!", HybridAdvisorService.directReply("Hi", "Hello!"));
        assertEquals("Cannot confirm yet", HybridAdvisorService.directReply("Can I apply?", "Cannot confirm yet"));
    }

    @Test
    void beforeAlTreatsJaffnaAsOriginAndDoesNotRequireAScore() {
        UniCode target = new UniCode();
        target.setUniversityName("University of Moratuwa");
        target.setCourseName("Medicine");
        UniCode other = new UniCode();
        other.setUniversityName("University of Jaffna");
        other.setCourseName("Medicine");
        String question = "Can I study Medicine at Moratuwa University from Jaffna?";
        assertFalse(HybridAdvisorService.asksForCutoff(question));
        assertTrue(HybridAdvisorService.asksForCutoff("What was the Z-score cutoff?"));
        assertEquals(List.of(target), HybridAdvisorService.pathwayMatches(List.of(other, target), question));
        assertTrue(HybridAdvisorService.pathwayMatches(List.of(other), question).isEmpty());
        assertFalse(HybridAdvisorService.beforeAlFallback(question, "").contains("Z-Score"));
    }

    @Test void onlyCitedEvidenceIsReturnedOnce() {
        var evidence = java.util.Set.of(77,78);
        var result = HybridAdvisorService.validateCitations("[UGC Handbook Page 77] [UGC Handbook Page 77]", evidence);
        assertTrue(result.valid());
        assertEquals(List.of(77), result.pages());
        for (String invalid : List.of("[UGC Handbook Page 99]", "[Handbook Page 77]", "Page 99", "[UGC Handbook Page X]")) {
            assertFalse(HybridAdvisorService.validateCitations(invalid, evidence).valid());
        }
        assertFalse(HybridAdvisorService.validateCitations("[UGC Handbook Page 77]", java.util.Set.of()).valid());
    }
}
