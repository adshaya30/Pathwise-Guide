package com.pathwise.backend;

import com.pathwise.backend.config.PasswordConfig;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class PasswordConfigTest {
    @Test
    void hashesAndVerifiesPasswordsWithUniqueSalts() {
        var encoder = new PasswordConfig().passwordEncoder();
        String password = "a-long-test-password";
        String first = encoder.encode(password);
        String second = encoder.encode(password);
        assertTrue(first.startsWith("$argon2id$"));
        assertNotEquals(first, second);
        assertTrue(encoder.matches(password, first));
        assertFalse(encoder.matches("wrong-password", first));
    }
}
