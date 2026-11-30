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
        String userEmail = java.util.Objects.requireNonNull(email).trim().toLowerCase(java.util.Locale.ROOT);
        User user = userRepository.findByEmail(userEmail).orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.UNAUTHORIZED));

        return UserLanguageDto.builder()
                .email(user.getEmail())
                .preferredLanguage(user.getPreferredLanguage() != null ? user.getPreferredLanguage() : "en")
                .build();
    }

    @Transactional
    public UserLanguageDto updateUserLanguage(String email, String language) {
        String userEmail = java.util.Objects.requireNonNull(email).trim().toLowerCase(java.util.Locale.ROOT);
        String validLanguage = translationService.sanitizeLanguage(language);

        User user = userRepository.findByEmail(userEmail).orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.UNAUTHORIZED));

        user.setPreferredLanguage(validLanguage);
        User saved = userRepository.save(user);
        log.info("Updated language preference for user {} to {}", userEmail, validLanguage);

        return UserLanguageDto.builder()
                .email(saved.getEmail())
                .preferredLanguage(saved.getPreferredLanguage())
                .build();
    }
}
