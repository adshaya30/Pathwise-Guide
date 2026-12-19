package com.pathwise.backend;

import com.pathwise.backend.controller.AuthController;
import com.pathwise.backend.entity.AuthChallenge;
import com.pathwise.backend.entity.User;
import com.pathwise.backend.repository.UserRepository;
import com.pathwise.backend.service.AuthChallengeService;
import com.pathwise.backend.service.LoginAccounts;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class AuthLoginTest {
    private final UserRepository users = mock(UserRepository.class);
    private final PasswordEncoder passwords = mock(PasswordEncoder.class);
    private final AuthChallengeService challenges = mock(AuthChallengeService.class);
    private final AuthController controller = new AuthController(users, new LoginAccounts(users), passwords, challenges, null);
    private final MockHttpServletRequest request = new MockHttpServletRequest();
    private final String email = "student@example.test";
    private final User account = User.builder().id(UUID.randomUUID()).email(email)
        .passwordHash("test-hash").emailVerified(true).build();

    @AfterEach
    void clear() {
        SecurityContextHolder.clearContext();
    }

    private int login(String otp) {
        when(users.findByEmail(email)).thenReturn(java.util.Optional.of(account));
        when(passwords.matches("example", "test-hash")).thenReturn(true);
        return controller.login(Map.of("email", email, "password", "example", "otp", otp),
            request, new MockHttpServletResponse()).getStatusCode().value();
    }

    @Test
    void loginUsesOneLookupAndRotatesSession() {
        var old = request.getSession();
        assertEquals(200, login(""));
        verify(users).findByEmail(email);
        assertNotSame(old, request.getSession(false));
        var auth = SecurityContextHolder.getContext().getAuthentication();
        assertEquals(email, auth.getPrincipal());
        assertNull(auth.getCredentials());
    }

    @Test
    void adminRequiresChallengeBeforeSession() {
        account.setRole("ADMIN");
        when(challenges.issueWithWindow(account.getId(), AuthChallenge.Purpose.ADMIN_LOGIN))
            .thenReturn(new AuthChallengeService.ChallengeWindow(true, 299, 60));
        assertEquals(428, login(""));
        assertNull(request.getSession(false));
        verify(challenges).issueWithWindow(account.getId(), AuthChallenge.Purpose.ADMIN_LOGIN);
        assertEquals(401, login("000000"));
        assertNull(request.getSession(false));
        when(challenges.consume(account.getId(), AuthChallenge.Purpose.ADMIN_LOGIN, "123456")).thenReturn(true);
        assertEquals(200, login("123456"));
        verify(users, times(3)).findByEmail(email);
    }

    @Test
    void lockedUnverifiedAndIncorrectPasswordFailClosed() {
        account.setAccountLocked(true);
        assertEquals(401, login(""));
        account.setAccountLocked(false);
        account.setEmailVerified(false);
        assertEquals(401, login(""));
        account.setEmailVerified(true);
        account.setPasswordHash("different-hash");
        assertEquals(401, login(""));
        assertNull(request.getSession(false));
    }
}
