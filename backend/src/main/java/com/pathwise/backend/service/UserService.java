package com.pathwise.backend.service;

import com.pathwise.backend.dto.translation.UserLanguageDto;
import com.pathwise.backend.entity.User;
import com.pathwise.backend.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Slf4j
public class UserService {

    private final UserRepository userRepository;
    private final TranslationService translationService;

    public UserLanguageDto getUserPreference(String email) {
        String userEmail = (email != null && !email.isBlank()) ? email.trim().toLowerCase() : "2003adshaya@gmail.com";
        User user = userRepository.findByEmail(userEmail).orElseGet(() -> {
            User newUser = User.builder()
                    .email(userEmail)
                    .fullName("Student User")
                    .role("USER")
                    .preferredLanguage("en")
                    .build();
            return userRepository.save(newUser);
        });

        return UserLanguageDto.builder()
                .email(user.getEmail())
                .preferredLanguage(user.getPreferredLanguage() != null ? user.getPreferredLanguage() : "en")
                .build();
    }

    @Transactional
    public UserLanguageDto updateUserLanguage(String email, String language) {
        String userEmail = (email != null && !email.isBlank()) ? email.trim().toLowerCase() : "2003adshaya@gmail.com";
        String validLanguage = translationService.sanitizeLanguage(language);

        User user = userRepository.findByEmail(userEmail).orElseGet(() -> {
            return User.builder()
                    .email(userEmail)
                    .fullName("Student User")
                    .role("USER")
                    .build();
        });

        user.setPreferredLanguage(validLanguage);
        User saved = userRepository.save(user);
        log.info("Updated language preference for user {} to {}", userEmail, validLanguage);

        return UserLanguageDto.builder()
                .email(saved.getEmail())
                .preferredLanguage(saved.getPreferredLanguage())
                .build();
    }
}
