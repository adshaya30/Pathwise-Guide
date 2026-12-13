package com.pathwise.backend.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class AuthConfigurationCheck {
    @Bean
    ApplicationRunner validateAuthConfiguration(
        @Value("${pathwise.auth.require-config:false}") boolean required,
        @Value("${pathwise.auth.otp-pepper:}") String pepper,
        @Value("${pathwise.auth.brevo-api-key:}") String key,
        @Value("${pathwise.auth.mail-from:}") String sender) {
        return args -> {
            if (required && (pepper.length() < 32 || key.isBlank() || !sender.matches("[^\\s@]+@[^\\s@]+\\.[^\\s@]+"))) {
                throw new IllegalStateException("Authentication email configuration is incomplete");
            }
        };
    }
}
