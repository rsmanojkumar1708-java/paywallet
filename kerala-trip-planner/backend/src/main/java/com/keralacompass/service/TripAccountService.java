package com.keralacompass.service;

import com.keralacompass.dto.AuthRequest;
import com.keralacompass.dto.RegisterRequest;
import com.keralacompass.exception.ApiException;
import com.keralacompass.model.User;
import com.keralacompass.repository.UserRepository;
import com.keralacompass.security.TokenService;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.util.Locale;

@Service
public class TripAccountService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final TokenService tokenService;

    public TripAccountService(UserRepository userRepository,
                              PasswordEncoder passwordEncoder,
                              TokenService tokenService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.tokenService = tokenService;
    }

    @Transactional
    public AuthenticatedSession register(RegisterRequest request) {
        String email = normalizeEmail(request.email());
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw duplicateEmail();
        }
        if (request.password().getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Password must not exceed 72 UTF-8 bytes");
        }

        User user = userRepository.save(new User(
                request.fullName().trim(),
                email,
                passwordEncoder.encode(request.password())
        ));
        return issueSession(user);
    }

    @Transactional(readOnly = true)
    public AuthenticatedSession login(AuthRequest request) {
        User user = userRepository.findByEmailIgnoreCase(normalizeEmail(request.email()))
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password"));

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password");
        }
        return issueSession(user);
    }

    @Transactional(readOnly = true)
    public TripUserResponse getUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Session is no longer valid"));
        return toUserResponse(user);
    }

    private AuthenticatedSession issueSession(User user) {
        return new AuthenticatedSession(
                tokenService.generateToken(user.getId(), user.getEmail()),
                toUserResponse(user)
        );
    }

    private static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private static ApiException duplicateEmail() {
        return new ApiException(HttpStatus.CONFLICT, "An account with this email already exists");
    }

    private static TripUserResponse toUserResponse(User user) {
        return new TripUserResponse(user.getId(), user.getFullName(), user.getEmail());
    }

    public record AuthenticatedSession(String token, TripUserResponse user) {
    }

    public record TripUserResponse(Long id, String fullName, String email) {
    }
}
