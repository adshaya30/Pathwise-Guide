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
    SecurityFilterChain securityFilterChain(HttpSecurity http, UserRepository users) throws Exception {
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
        http.addFilterBefore(new org.springframework.web.filter.OncePerRequestFilter() {
            @Override protected void doFilterInternal(jakarta.servlet.http.HttpServletRequest req, jakarta.servlet.http.HttpServletResponse res, jakarta.servlet.FilterChain chain) throws jakarta.servlet.ServletException, java.io.IOException {
                var auth = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
                if (auth != null && auth.isAuthenticated() && !(auth instanceof org.springframework.security.authentication.AnonymousAuthenticationToken)) {
                    var account = users.findByEmail(auth.getName()).orElse(null);
                    boolean admin = auth.getAuthorities().stream().anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
                    if (account == null || account.isAccountLocked() || !account.isEmailVerified() || account.getPasswordHash() == null || admin != "ADMIN".equals(account.getRole())) {
                        new org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler().logout(req, res, auth);
                        res.sendError(401);
                        return;
                    }
                }
                chain.doFilter(req, res);
            }
        }, org.springframework.security.web.access.intercept.AuthorizationFilter.class);
        return http.build();
    }
}
