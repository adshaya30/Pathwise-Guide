package com.pathwise.backend.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.pathwise.backend.entity.Subject;
import org.junit.jupiter.api.Test;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;

import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class AcademicRedisCacheTest {
    private final StringRedisTemplate redis = mock(StringRedisTemplate.class);
    @SuppressWarnings("unchecked")
    private final ValueOperations<String, String> values = mock(ValueOperations.class);
    private final Duration ttl = Duration.ofMinutes(15);
    private final String key = AcademicRedisCache.PREFIX + "epoch:subjects";

    private AcademicRedisCache cache(boolean enabled) {
        when(redis.opsForValue()).thenReturn(values);
        when(values.get(AcademicRedisCache.GENERATION)).thenReturn("epoch");
        return new AcademicRedisCache(redis, new ObjectMapper(), enabled, ttl);
    }

    @Test
    void readsFromDatabaseOnceThenRestoresTypedDataFromSharedCache() {
        AcademicRedisCache first = cache(true);
        AcademicRedisCache second = cache(true);
        Subject sample = Subject.builder().id(UUID.randomUUID()).name("Biology")
                .createdAt(OffsetDateTime.parse("2026-12-18T10:00:00+05:30")).build();
        AtomicInteger reads = new AtomicInteger();
        doAnswer(invocation -> {
            when(values.get(key)).thenReturn(invocation.getArgument(1));
            return null;
        }).when(values).set(eq(key), anyString(), eq(ttl));

        var initial = first.getList("subjects", Subject.class, () -> {
            reads.incrementAndGet();
            return List.of(sample);
        });
        var cached = second.getList("subjects", Subject.class, () -> {
            reads.incrementAndGet();
            return List.of();
        });

        assertEquals(1, reads.get());
        assertEquals(initial.getFirst().getName(), cached.getFirst().getName());
        assertEquals(sample.getId(), cached.getFirst().getId());
        assertEquals(sample.getCreatedAt(), cached.getFirst().getCreatedAt());
        verify(values).set(eq(key), anyString(), eq(ttl));
    }

    @Test
    void redisFailureFallsBackToDatabaseAndDoesNotRetryDatabaseErrors() {
        AcademicRedisCache cache = cache(true);
        when(values.get(AcademicRedisCache.GENERATION)).thenThrow(new IllegalStateException("offline"));
        assertEquals(List.of("fresh"), cache.getList("subjects", String.class, () -> List.of("fresh")));
        AtomicInteger attempts = new AtomicInteger();
        assertThrows(IllegalStateException.class, () -> cache.getList("subjects", String.class, () -> {
            attempts.incrementAndGet();
            throw new IllegalStateException("database unavailable");
        }));
        assertEquals(1, attempts.get());
    }

    @Test
    void disabledCacheDoesNotConnectToRedis() {
        AcademicRedisCache cache = new AcademicRedisCache(redis, new ObjectMapper(), false, ttl);
        assertEquals(List.of("fresh"), cache.getList("subjects", String.class, () -> List.of("fresh")));
        cache.invalidateAll();
        verifyNoInteractions(redis);
    }

    @Test
    void successfulInvalidationRotatesSharedNamespace() {
        AcademicRedisCache cache = cache(true);
        cache.invalidateAll();
        verify(values).set(eq(AcademicRedisCache.GENERATION), argThat(value -> {
            try { UUID.fromString(value); return true; }
            catch (IllegalArgumentException ex) { return false; }
        }));
    }
}
