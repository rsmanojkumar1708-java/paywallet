package com.keralacompass.security;

import com.keralacompass.exception.ApiException;
import com.keralacompass.repository.UserRepository;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class ApiAuthenticationInterceptorTest {

    private static final String SECRET = "api-auth-interceptor-test-secret-at-least-32-bytes";

    @Test
    void acceptsValidSessionCookieAndAttachesUserId() {
        TokenService tokens = new TokenService(SECRET, 60_000L);
        UserRepository users = mock(UserRepository.class);
        when(users.existsById(17L)).thenReturn(true);
        ApiAuthenticationInterceptor interceptor = new ApiAuthenticationInterceptor(tokens, users);
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setCookies(new Cookie("kerala_auth", tokens.generateToken(17L, "friend@example.com")));

        assertTrue(interceptor.preHandle(request, new MockHttpServletResponse(), new Object()));
        assertEquals(17L, request.getAttribute(ApiAuthenticationInterceptor.USER_ID_ATTRIBUTE));
    }

    @Test
    void rejectsRequestsWithoutCredentials() {
        ApiAuthenticationInterceptor interceptor = new ApiAuthenticationInterceptor(
                new TokenService(SECRET, 60_000L), mock(UserRepository.class));

        ApiException error = assertThrows(ApiException.class, () -> interceptor.preHandle(
                new MockHttpServletRequest(), new MockHttpServletResponse(), new Object()));

        assertEquals(HttpStatus.UNAUTHORIZED, error.getStatus());
    }
}
