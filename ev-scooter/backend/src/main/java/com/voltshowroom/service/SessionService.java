package com.voltshowroom.service;

import com.voltshowroom.model.CustomerAccount;
import com.voltshowroom.repository.CustomerAccountRepository;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class SessionService {
    private record Session(Long customerId, boolean admin, Instant expiresAt) {}

    private final Map<String, Session> sessions = new ConcurrentHashMap<>();
    private final CustomerAccountRepository customers;
    private final String adminUsername;
    private final String adminPassword;
    private final int lifetimeHours;
    private final SecureRandom random = new SecureRandom();

    public SessionService(CustomerAccountRepository customers,
                          @Value("${app.admin.username}") String adminUsername,
                          @Value("${app.admin.password}") String adminPassword,
                          @Value("${app.session.lifetime-hours:12}") int lifetimeHours) {
        this.customers = customers;
        this.adminUsername = adminUsername;
        this.adminPassword = adminPassword;
        this.lifetimeHours = lifetimeHours;
        if (adminPassword.isBlank()) {
            throw new IllegalStateException("Set ADMIN_PASSWORD before starting the showroom backend");
        }
    }

    public String createCustomerSession(CustomerAccount customer) {
        return create(customer.getId(), false);
    }

    public String createAdminSession(String username, String password) {
        if (!adminUsername.equals(username) || !constantTimeEquals(adminPassword, password)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid admin credentials");
        }
        return create(null, true);
    }

    public CustomerAccount requireCustomer(String authorization) {
        Session session = requireSession(authorization);
        if (session.admin() || session.customerId() == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Customer sign-in required");
        }
        return customers.findById(session.customerId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Customer session expired"));
    }

    public void requireAdmin(String authorization) {
        Session session = requireSession(authorization);
        if (!session.admin()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Admin access required");
        }
    }

    public CustomerAccount optionalCustomer(String authorization) {
        if (authorization == null || authorization.isBlank()) return null;
        return requireCustomer(authorization);
    }

    public void revoke(String authorization) {
        String token = bearerToken(authorization);
        if (token != null) sessions.remove(token);
    }

    private Session requireSession(String authorization) {
        String token = bearerToken(authorization);
        Session session = token == null ? null : sessions.get(token);
        if (session == null || session.expiresAt().isBefore(Instant.now())) {
            if (token != null) sessions.remove(token);
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign-in required");
        }
        return session;
    }

    private String create(Long customerId, boolean admin) {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        sessions.put(token, new Session(customerId, admin, Instant.now().plus(lifetimeHours, ChronoUnit.HOURS)));
        return token;
    }

    private String bearerToken(String authorization) {
        if (authorization == null || !authorization.startsWith("Bearer ")) return null;
        return authorization.substring(7).trim();
    }

    private boolean constantTimeEquals(String expected, String provided) {
        if (provided == null) return false;
        return java.security.MessageDigest.isEqual(
                expected.getBytes(StandardCharsets.UTF_8), provided.getBytes(StandardCharsets.UTF_8));
    }
}
