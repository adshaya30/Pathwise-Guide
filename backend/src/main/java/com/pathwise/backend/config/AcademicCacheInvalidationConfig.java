package com.pathwise.backend.config;

import com.pathwise.backend.service.AcademicRedisCache;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.util.Set;

@Configuration
public class AcademicCacheInvalidationConfig implements WebMvcConfigurer {
    private final AcademicRedisCache cache;
    private static final Set<String> WRITES = Set.of("POST", "PUT", "PATCH", "DELETE");

    public AcademicCacheInvalidationConfig(AcademicRedisCache cache) {
        this.cache = cache;
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(new HandlerInterceptor() {
            @Override
            public void afterCompletion(HttpServletRequest request, HttpServletResponse response,
                    Object handler, Exception ex) {
                // Service transactions complete before the successful HTTP response.
                if (ex == null && WRITES.contains(request.getMethod())
                        && response.getStatus() >= 200 && response.getStatus() < 300) {
                    cache.invalidateAll();
                }
            }
        }).addPathPatterns("/api/admin/**");
    }
}
