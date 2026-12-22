package com.voltshowroom.service;

import com.voltshowroom.api.ApiDtos.AdminSessionView;
import com.voltshowroom.api.ApiDtos.LoginRequest;
import com.voltshowroom.api.ApiDtos.RegisterRequest;
import com.voltshowroom.api.ApiDtos.SessionView;
import com.voltshowroom.model.CustomerAccount;
import com.voltshowroom.repository.CustomerAccountRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AccountService {
    private final CustomerAccountRepository customers;
    private final SessionService sessions;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    public AccountService(CustomerAccountRepository customers, SessionService sessions) {
        this.customers = customers;
        this.sessions = sessions;
    }

    @Transactional
    public SessionView register(RegisterRequest request) {
        String email = request.email().trim().toLowerCase();
        if (customers.existsByEmailIgnoreCase(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An account with this email already exists");
        }
        if (request.password().getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Password must not exceed 72 UTF-8 bytes");
        }
        CustomerAccount customer = customers.save(new CustomerAccount(
                request.fullName().trim(), email, request.phone().trim(), passwordEncoder.encode(request.password())));
        return customerSession(customer);
    }

    @Transactional(readOnly = true)
    public SessionView login(LoginRequest request) {
        CustomerAccount customer = customers.findByEmailIgnoreCase(request.email().trim())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password"));
        if (!passwordEncoder.matches(request.password(), customer.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password");
        }
        return customerSession(customer);
    }

    public SessionView customerSession(CustomerAccount customer) {
        return new SessionView(sessions.createCustomerSession(customer), customer.getFullName(),
                customer.getEmail(), customer.getPhone());
    }

    public AdminSessionView adminLogin(String username, String password) {
        return new AdminSessionView(sessions.createAdminSession(username, password), username);
    }
}
