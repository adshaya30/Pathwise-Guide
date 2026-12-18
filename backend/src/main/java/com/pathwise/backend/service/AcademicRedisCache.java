package com.pathwise.backend.service;

import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicLong;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.function.Supplier;

/**
 * Shared cache for non-personal academic reference data only.
 * Redis failures must not prevent PostgreSQL reads. A generation key invalidates
 * all reference-data keys across instances without KEYS/SCAN or FLUSHDB.
 */
@Service
@Slf4j
public class AcademicRedisCache {
    static final String PREFIX = "pathwise:academic:v1:";
    static final String GENERATION = PREFIX + "generation";
    private static final int MAX_ENTRY_BYTES = 3 * 1024 * 1024;
    private final StringRedisTemplate redis;
    private final ObjectMapper mapper;
    private final boolean enabled;
    private final Duration ttl;
    private final AtomicLong lastWarning = new AtomicLong();
    private final AtomicBoolean firstHit = new AtomicBoolean();
    private final AtomicLong retryAfter = new AtomicLong();

    public AcademicRedisCache(StringRedisTemplate redis, ObjectMapper objectMapper,
            @Value("${pathwise.cache.enabled:false}") boolean enabled,
            @Value("${pathwise.cache.ttl:15m}") Duration ttl) {
        this.redis = redis;
        this.mapper = objectMapper.copy()
                .registerModule(new JavaTimeModule())
                .disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS)
                .disable(SerializationFeature.WRITE_DATES_WITH_CONTEXT_TIME_ZONE)
                .disable(DeserializationFeature.ADJUST_DATES_TO_CONTEXT_TIME_ZONE);
        this.enabled = enabled;
        this.ttl = ttl.isNegative() || ttl.isZero() ? Duration.ofMinutes(15) : ttl;
    }

    public <T> List<T> getList(String name, Class<T> elementType, Supplier<List<T>> databaseRead) {
        if (!enabled || name.length() > 150 || System.currentTimeMillis() < retryAfter.get()) {
            return databaseRead.get();
        }
        String key = null;
        try {
            String generation = generation();
            if (generation != null) {
                key = PREFIX + generation + ":" + name;
                String cached = redis.opsForValue().get(key);
                if (cached != null) {
                    List<T> result = mapper.readValue(cached,
                            mapper.getTypeFactory().constructCollectionType(List.class, elementType));
                    if (result != null) {
                        if (firstHit.compareAndSet(false, true)) {
                            log.info("Shared academic Redis cache hit confirmed");
                        }
                        log.debug("Academic cache hit: {}", name);
                        return result;
                    }
                }
            }
        } catch (Exception failure) {
            warnUnavailable(failure);
            key = null;
        }

        // Database exceptions propagate normally; do not retry the loader in the catch block.
        List<T> result = databaseRead.get();
        if (key != null && result != null && !result.isEmpty()) {
            try {
                String payload = mapper.writeValueAsString(result);
                if (payload.getBytes(StandardCharsets.UTF_8).length <= MAX_ENTRY_BYTES) {
                    redis.opsForValue().set(key, payload, ttl);
                }
            } catch (Exception failure) {
                warnUnavailable(failure);
            }
        }
        return result;
    }

    private String generation() {
        String current = redis.opsForValue().get(GENERATION);
        if (current != null) return current;
        String proposed = UUID.randomUUID().toString();
        if (Boolean.TRUE.equals(redis.opsForValue().setIfAbsent(GENERATION, proposed))) {
            return proposed;
        }
        return redis.opsForValue().get(GENERATION);
    }

    public boolean hasConfirmedHit() {
        return firstHit.get();
    }

    public void invalidateAll() {
        if (!enabled) return;
        try {
            redis.opsForValue().set(GENERATION, UUID.randomUUID().toString());
            log.debug("Invalidated shared academic cache generation");
        } catch (Exception failure) {
            warnUnavailable(failure);
        }
    }

    private void warnUnavailable(Exception failure) {
        long now = System.currentTimeMillis();
        retryAfter.set(now + 10_000);
        long previous = lastWarning.get();
        if (now - previous > 60_000 && lastWarning.compareAndSet(previous, now)) {
            Throwable root = failure;
            while (root.getCause() != null && root.getCause() != root) root = root.getCause();
            // Log exception types only; connection messages can contain credentials.
            log.warn("Academic Redis cache unavailable ({}/{}); PostgreSQL remains the source of truth",
                    failure.getClass().getSimpleName(), root.getClass().getSimpleName());
        }
    }
}
