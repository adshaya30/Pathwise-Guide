package com.pathwise.backend.service;

import com.pathwise.backend.dto.afteral.AlResultRequestDto;
import java.math.BigDecimal;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;
import static org.junit.jupiter.api.Assertions.*;

class ArtsSubjectsTest {
    private void validate(String a, String b, String c) {
        AlResultServiceImpl.validateResults(AlResultRequestDto.builder()
            .district("Jaffna").stream("Arts").examYear("2025/26").zScore(BigDecimal.ZERO)
            .subject1(a).subject1Grade("C").subject2(b).subject2Grade("B").subject3(c).subject3Grade("S").build());
    }

    @Test void acceptsAllLanguageExceptionsAndAesthetics() {
        validate("Sinhala", "Tamil", "English");
        validate("English", "Pali", "Sanskrit");
        validate("Japanese", "French", "Hindu Civilization");
        validate("Arabic", "Tamil", "Dance (Bharatha)");
        validate("Art", "Music (Carnatic)", "Home Economics");
        validate("History", "Geography", "Economics");
    }

    @Test void rejectsInvalidSubmissionsWithoutRelyingOnJavascript() {
        for (String trio : new String[]{"French,Japanese,German","Pali,Arabic,Sanskrit",
                "Art,Hinduism,Tamil","History,Islam,Islamic Civilization","Art,Dance (Sinhala),Music (Western)",
                "History,Music (Western),Music (Carnatic)","History,Food Technology,Civil Technology",
                "Physics,Tamil,History","History,English,English Literature","Tamil,Christianity,Christian Civilization"}) {
            var s = trio.split(",");
            assertEquals(400, assertThrows(ResponseStatusException.class,
                    () -> validate(s[0],s[1],s[2]),trio).getStatusCode().value());
        }
    }
}
