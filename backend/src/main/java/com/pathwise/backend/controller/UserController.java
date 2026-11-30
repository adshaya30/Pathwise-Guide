package com.pathwise.backend.controller;

import com.pathwise.backend.dto.translation.UserLanguageDto;
import com.pathwise.backend.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/user")
@RequiredArgsConstructor
@CrossOrigin(origins = {"http://localhost:3000", "http://localhost:5173"}, allowCredentials = "true")
@Slf4j
public class UserController {

    private final UserService userService;

    @GetMapping("/preference")
    public ResponseEntity<UserLanguageDto> getUserPreference(
            @RequestParam(required = false) String email,
            @RequestHeader(value = "X-User-Email", required = false) String headerEmail
    ) {
        String effectiveEmail = (email != null && !email.isBlank()) ? email : headerEmail;
        return ResponseEntity.ok(userService.getUserPreference(effectiveEmail));
    }

    @PutMapping("/language")
    public ResponseEntity<UserLanguageDto> updateUserLanguage(
            @Valid @RequestBody UserLanguageDto request,
            @RequestHeader(value = "X-User-Email", required = false) String headerEmail
    ) {
        String effectiveEmail = (request.getEmail() != null && !request.getEmail().isBlank())
                ? request.getEmail()
                : headerEmail;
        UserLanguageDto updated = userService.updateUserLanguage(effectiveEmail, request.getPreferredLanguage());
        return ResponseEntity.ok(updated);
    }
}
