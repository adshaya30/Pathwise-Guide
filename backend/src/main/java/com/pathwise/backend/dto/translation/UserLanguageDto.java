package com.pathwise.backend.dto.translation;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserLanguageDto {
    private String email;

    @NotBlank(message = "Language code is required")
    @Pattern(regexp = "^(en|ta|si)$", message = "Language must be 'en', 'ta', or 'si'")
    private String preferredLanguage;
}
