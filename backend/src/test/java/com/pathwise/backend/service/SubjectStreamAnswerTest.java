package com.pathwise.backend.service;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class SubjectStreamAnswerTest {
    @Test
    void givesOneConsistentStreamInAllThreeLanguages() {
        for (String question : new String[]{
                "Which A/L stream includes Combined Mathematics, Physics and Chemistry?",
                "இணைந்த கணிதம், பௌதிகவியல், இரசாயனவியல் ஆகியவை எந்த உயர்தரப் பிரிவில் வரும்? தமிழில் பதில் தரவும்.",
                "සංයුක්ත ගණිතය, භෞතික විද්‍යාව සහ රසායන විද්‍යාව අයත් උසස් පෙළ විෂය ධාරාව කුමක්ද?"}) {
            String answer = SubjectStreamAnswer.forQuestion(question);
            assertNotNull(answer);
            assertTrue(answer.contains("Physical Science"));
            assertFalse(answer.contains("Technology"));
        }
    }

    @Test
    void leavesOtherQuestionsToTheAdvisor() {
        assertNull(SubjectStreamAnswer.forQuestion("Which stream includes Maths, Physics and ICT?"));
        assertNull(SubjectStreamAnswer.forQuestion("Which stream without Combined Maths, Physics and Chemistry?"));
        assertNull(SubjectStreamAnswer.forQuestion("Can I do Engineering with Combined Maths, Physics and Chemistry?"));
    }
}
