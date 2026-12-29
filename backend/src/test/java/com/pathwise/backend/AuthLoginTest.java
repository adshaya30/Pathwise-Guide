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
    private final AuthController controller = new AuthController(users, new LoginAccounts(users, true), passwords, challenges, null);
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
        assertEquals(1800, request.getSession(false).getMaxInactiveInterval());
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
    void studentRegistrationSkipsOtpAndPreservesUnverifiedStatus() {
        var studentController = new AuthController(users, new LoginAccounts(users, false), passwords, challenges, null);
        when(passwords.encode("TestOnly123!")).thenReturn("test-hash");
        when(users.save(any(User.class))).thenAnswer(invocation -> {
            User saved = invocation.getArgument(0);
            saved.setId(UUID.randomUUID());
            assertFalse(saved.isEmailVerified());
            assertEquals(com.pathwise.backend.service.StudentGuides.SIGNUP, saved.getGuideHistory());
            assertEquals("USER", saved.getRole());
            assertEquals("test-hash", saved.getPasswordHash());
            return saved;
        });
        var response = studentController.register(Map.of("email", email, "password", "TestOnly123!"));
        assertEquals(200, response.getStatusCode().value());
        var data = (Map<?, ?>) ((Map<?, ?>) response.getBody()).get("data");
        assertEquals(false, data.get("verificationRequired"));
        assertEquals(false, ((Map<?, ?>) data.get("user")).get("emailVerified"));
        verifyNoInteractions(challenges);
    }

    @Test
    void registrationStillSendsOtpWhenReenabled() {
        when(passwords.encode("TestOnly123!")).thenReturn("test-hash");
        when(users.save(any(User.class))).thenAnswer(invocation -> {
            User saved = invocation.getArgument(0);
            saved.setId(UUID.randomUUID());
            return saved;
        });
        var response = controller.register(Map.of("email", email, "password", "TestOnly123!"));
        assertEquals(200, response.getStatusCode().value());
        var data = (Map<?, ?>) ((Map<?, ?>) response.getBody()).get("data");
        assertEquals(true, data.get("verificationRequired"));
        verify(challenges).issue(any(UUID.class), eq(AuthChallenge.Purpose.EMAIL_VERIFICATION));
    }

    @Test
    void unverifiedStudentCanSignInOnlyWithValidCredentialsDuringPause() {
        var studentController = new AuthController(users, new LoginAccounts(users, false), passwords, challenges, null);
        account.setEmailVerified(false);
        when(users.findByEmail(email)).thenReturn(java.util.Optional.of(account));
        when(passwords.matches("example", "test-hash")).thenReturn(true);
        var body = Map.of("email", email, "password", "example");
        assertEquals(401, studentController.login(Map.of("email", email, "password", "wrong"), request, new MockHttpServletResponse()).getStatusCode().value());
        assertEquals(200, studentController.login(body, request, new MockHttpServletResponse()).getStatusCode().value());
        assertFalse(account.isEmailVerified());
        assertEquals(email, SecurityContextHolder.getContext().getAuthentication().getName());
        verifyNoInteractions(challenges);
        account.setAccountLocked(true);
        assertThrows(org.springframework.security.core.userdetails.UsernameNotFoundException.class,
            () -> new LoginAccounts(users, false).requireActive(email));
        account.setAccountLocked(false);
        account.setRole("ADMIN");
        assertThrows(org.springframework.security.core.userdetails.UsernameNotFoundException.class,
            () -> new LoginAccounts(users, false).requireActive(email));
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

    @Test void passwordResetForUnverifiedStudentRequiresResetCodeAndRevokesSessions() {
        var sessions = mock(org.springframework.session.FindByIndexNameSessionRepository.class);
        var recovery = new AuthController(users, new LoginAccounts(users, false), passwords, challenges, sessions);
        account.setEmailVerified(false);
        when(users.findByEmail(email)).thenReturn(java.util.Optional.of(account));
        when(sessions.findByPrincipalName(email)).thenReturn(Map.of("old", new org.springframework.session.MapSession()));
        var purpose = AuthChallenge.Purpose.PASSWORD_RESET;
        recovery.forgot(Map.of("email", email));
        recovery.resend(Map.of("email", email, "type", "PASSWORD_RESET"));
        verify(challenges, times(2)).issue(account.getId(), purpose);
        var body = Map.of("email", email, "otp", "123456", "newPassword", "Example123!");
        when(challenges.consume(account.getId(), purpose, "123456")).thenReturn(false, true, false);
        assertEquals(401, recovery.reset(body).getStatusCode().value());
        assertFalse(account.isEmailVerified());
        verify(users, never()).save(any());
        when(passwords.encode("Example123!")).thenReturn("replacement");
        assertEquals(200, recovery.reset(body).getStatusCode().value());
        assertEquals("replacement", account.getPasswordHash());
        assertTrue(account.isEmailVerified());
        verify(sessions).deleteById("old");
        assertEquals(401, recovery.reset(body).getStatusCode().value());
    }

    @Test void recoveryDoesNotBypassAdminVerificationOrAccountLocks() {
        var recovery = new AuthController(users, new LoginAccounts(users, false), passwords, challenges, null);
        when(users.findByEmail(email)).thenReturn(java.util.Optional.of(account));
        account.setRole("ADMIN");
        account.setEmailVerified(false);
        var request = Map.of("email", email);
        var generic = recovery.forgot(request).getBody();
        account.setRole("USER");
        account.setAccountLocked(true);
        assertEquals(generic, recovery.forgot(request).getBody());
        assertEquals(generic, recovery.forgot(Map.of("email", "missing@example.test")).getBody());
        verifyNoInteractions(challenges);
    }

    @Test
    void rememberedStudentGetsPersistentHttpOnlyCookieAndLogoutClearsIt() {
        when(users.findByEmail(email)).thenReturn(java.util.Optional.of(account));
        when(passwords.matches("example", "test-hash")).thenReturn(true);
        var response = new MockHttpServletResponse();
        assertEquals(200, controller.login(Map.of("email", email, "password", "example", "rememberMe", "true"),
                request, response).getStatusCode().value());
        assertEquals(604800, request.getSession(false).getMaxInactiveInterval());
        var serializer = new com.pathwise.backend.config.StudentSessionCookies().cookieSerializer(true);
        serializer.writeCookieValue(new org.springframework.session.web.http.CookieSerializer.CookieValue(request, response, "test"));
        String cookie = response.getHeader("Set-Cookie");
        for (String attr : java.util.List.of("Max-Age=604800","HttpOnly","Secure","SameSite=Lax"))
            assertTrue(cookie.contains(attr), attr);
        var logout = new MockHttpServletResponse();
        var clear = new org.springframework.session.web.http.CookieSerializer.CookieValue(request, logout, "");
        clear.setCookieMaxAge(0);
        serializer.writeCookieValue(clear);
        assertTrue(logout.getHeader("Set-Cookie").contains("Max-Age=0"));
    }

    @Test
    void rememberMeNeverExtendsAdminSessions() {
        account.setRole("ADMIN");
        when(users.findByEmail(email)).thenReturn(java.util.Optional.of(account));
        when(passwords.matches("example", "test-hash")).thenReturn(true);
        when(challenges.consume(account.getId(), AuthChallenge.Purpose.ADMIN_LOGIN, "123456")).thenReturn(true);
        assertEquals(200, controller.login(Map.of("email",email,"password","example","otp","123456","rememberMe","true"),
            request,new MockHttpServletResponse()).getStatusCode().value());
        assertEquals(1800, request.getSession(false).getMaxInactiveInterval());
        assertNull(request.getAttribute(com.pathwise.backend.config.StudentSessionCookies.PERSIST));
    }

    @Test
    void springSessionRestoresRememberedStudentAndRevokesOnLogout() throws Exception {
        when(users.findByEmail(email)).thenReturn(java.util.Optional.of(account));
        when(passwords.matches("example", "test-hash")).thenReturn(true);
        var store = new org.springframework.session.MapSessionRepository(new java.util.concurrent.ConcurrentHashMap<>());
        var filter = new org.springframework.session.web.http.SessionRepositoryFilter<>(store);
        var resolver = new org.springframework.session.web.http.CookieHttpSessionIdResolver();
        resolver.setCookieSerializer(new com.pathwise.backend.config.StudentSessionCookies().cookieSerializer(true));
        filter.setHttpSessionIdResolver(resolver);
        var response = new MockHttpServletResponse();
        filter.doFilter(request, response, (req, res) -> {
            var incoming = (jakarta.servlet.http.HttpServletRequest) req;
            assertEquals(200, controller.login(Map.of("email",email,"password","example","rememberMe","true"),
                incoming, (jakarta.servlet.http.HttpServletResponse) res).getStatusCode().value());
        });
        var cookie = response.getCookie("SESSION");
        assertNotNull(cookie);
        assertEquals(604800, cookie.getMaxAge());
        SecurityContextHolder.clearContext();
        var reopened = new MockHttpServletRequest();
        reopened.setCookies(cookie);
        filter.doFilter(reopened, new MockHttpServletResponse(), (req, res) -> {
            var incoming = (jakarta.servlet.http.HttpServletRequest) req;
            var session = incoming.getSession(false);
            assertNotNull(session);
            assertEquals(604800, session.getMaxInactiveInterval());
            var context = (org.springframework.security.core.context.SecurityContext) session.getAttribute("SPRING_SECURITY_CONTEXT");
            assertEquals(email, context.getAuthentication().getName());
            controller.logout(incoming, (jakarta.servlet.http.HttpServletResponse) res);
        });
        var replay = new MockHttpServletRequest();
        replay.setCookies(cookie);
        filter.doFilter(replay, new MockHttpServletResponse(), (req, res) ->
            assertNull(((jakarta.servlet.http.HttpServletRequest)req).getSession(false)));
    }
}
