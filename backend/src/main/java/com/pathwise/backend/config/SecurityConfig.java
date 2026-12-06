package com.pathwise.backend.config;

import com.pathwise.backend.repository.UserRepository;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;

@Configuration
public class SecurityConfig {
    @Bean
    UserDetailsService userDetailsService(UserRepository users) {
        return email -> users.findByEmail(email)
            .filter(u -> u.getPasswordHash() != null && u.isEmailVerified() && !u.isAccountLocked())
            .map(u -> org.springframework.security.core.userdetails.User.withUsername(u.getEmail())
                .password(u.getPasswordHash())
                .roles("ADMIN".equals(u.getRole()) ? "ADMIN" : "USER")
                .build())
            .orElseThrow(() -> new UsernameNotFoundException("Invalid credentials"));
    }

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http.cors(cors -> {})
            .logout(logout -> logout.disable())
            .csrf(csrf -> csrf.csrfTokenRepository(CookieCsrfTokenRepository.withHttpOnlyFalse()))
            .authorizeHttpRequests(auth -> auth
                .dispatcherTypeMatchers(jakarta.servlet.DispatcherType.ERROR).permitAll()
                .requestMatchers("/api/admin/**", "/api/advisor/index/**", "/api/advisor/stats").hasRole("ADMIN")
                .requestMatchers(HttpMethod.GET, "/api/health", "/api/health/**", "/api/after-al/cutoffs", "/api/after-al/cutoffs/filters",
                    "/api/after-al/filters", "/api/auth/csrf").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/auth/login", "/api/auth/register", "/api/auth/verify-otp", "/api/auth/resend-otp", "/api/auth/forgot-password", "/api/auth/reset-password").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/auth/me").authenticated()
                .requestMatchers(HttpMethod.POST, "/api/auth/logout").authenticated()
                .requestMatchers("/api/auth/**").denyAll()
                .requestMatchers("/api/saved-courses/merge").denyAll()
                .requestMatchers(HttpMethod.POST, "/api/chat/message", "/api/chat/stream", "/api/advisor/chat").permitAll()
                .requestMatchers("/api/courses/**", "/api/universities/**", "/api/academic/**", "/api/user/**", "/api/saved-courses/**", "/api/chat/**", "/api/advisor/chat", "/api/after-al/**").authenticated()
                .anyRequest().denyAll())
            .exceptionHandling(errors -> errors
                .authenticationEntryPoint((req, res, ex) -> res.sendError(401))
                .accessDeniedHandler((req, res, ex) -> res.sendError(403)));
        return http.build();
    }
}
