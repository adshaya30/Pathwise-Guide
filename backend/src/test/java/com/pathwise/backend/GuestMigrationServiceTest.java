package com.pathwise.backend;

import com.pathwise.backend.entity.AlResult;
import com.pathwise.backend.repository.AlResultRepository;
import com.pathwise.backend.service.GuestMigrationService;
import com.pathwise.backend.service.SavedCourseService;
import org.junit.jupiter.api.Test;
import java.util.Optional;
import static org.mockito.Mockito.*;
import static org.junit.jupiter.api.Assertions.*;

class GuestMigrationServiceTest {
    private final AlResultRepository results = mock(AlResultRepository.class);
    private final SavedCourseService courses = mock(SavedCourseService.class);
    private final GuestMigrationService service = new GuestMigrationService(results, courses);

    @Test void transfersUnownedResult() {
        var guest = AlResult.builder().anonymousId("guest").build();
        when(results.findTopByUserEmailOrderByUpdatedAtDesc("student@example.test")).thenReturn(Optional.empty());
        when(results.findTopByAnonymousIdAndUserEmailIsNullOrderByUpdatedAtDesc("guest")).thenReturn(Optional.of(guest));
        service.migrate("student@example.test", "guest");
        assertEquals("student@example.test", guest.getUserEmail());
        assertNull(guest.getAnonymousId());
        verify(results).save(guest);
        verify(courses).mergeAnonymousToUser("student@example.test", "guest");
    }

    @Test void preservesExistingResult() {
        when(results.findTopByUserEmailOrderByUpdatedAtDesc("student@example.test")).thenReturn(Optional.of(new AlResult()));
        service.migrate("student@example.test", "guest");
        verify(results, never()).save(any());
        verify(results, never()).findTopByAnonymousIdAndUserEmailIsNullOrderByUpdatedAtDesc(anyString());
    }

    @Test void ignoresMissingGuestIdentity() {
        service.migrate("student@example.test", null);
        verifyNoInteractions(results, courses);
    }
}
