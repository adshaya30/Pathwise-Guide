package com.pathwise.backend.config;

import com.pathwise.backend.entity.Stream;
import com.pathwise.backend.service.AcademicRedisCache;
import com.pathwise.backend.service.StreamService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/** Warm a small, public reference dataset once deployment is ready. */
@Component
@Slf4j
public class AcademicCacheWarmup {
    private final AcademicRedisCache cache;
    private final StreamService streams;
    private final boolean enabled;

    public AcademicCacheWarmup(AcademicRedisCache cache, StreamService streams,
            @Value("${pathwise.cache.enabled:false}") boolean enabled) {
        this.cache = cache;
        this.streams = streams;
        this.enabled = enabled;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void warmup() {
        if (!enabled) return;
        try {
            cache.getList("streams", Stream.class, streams::getAllStreams);
            cache.getList("streams", Stream.class, streams::getAllStreams);
        } catch (RuntimeException ignored) {
            log.warn("Academic cache warmup skipped; normal requests will load reference data");
        }
    }
}
