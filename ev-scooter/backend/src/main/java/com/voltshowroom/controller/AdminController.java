package com.voltshowroom.controller;

import static com.voltshowroom.api.ApiDtos.*;

import com.voltshowroom.service.AccountService;
import com.voltshowroom.service.SessionService;
import com.voltshowroom.service.ShowroomService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin")
public class AdminController {
    private final AccountService accounts;
    private final SessionService sessions;
    private final ShowroomService showroom;

    public AdminController(AccountService accounts, SessionService sessions, ShowroomService showroom) {
        this.accounts = accounts;
        this.sessions = sessions;
        this.showroom = showroom;
    }

    @PostMapping("/session")
    public AdminSessionView login(@Valid @RequestBody AdminLoginRequest request) {
        return accounts.adminLogin(request.username(), request.password());
    }

    @GetMapping("/dashboard")
    public DashboardView dashboard(@RequestHeader(value = "Authorization", required = false) String authorization) {
        sessions.requireAdmin(authorization);
        return showroom.dashboard();
    }

    @PatchMapping("/bookings/{id}")
    public BookingView reviewBooking(@PathVariable Long id, @Valid @RequestBody BookingStatusRequest request,
                                     @RequestHeader(value = "Authorization", required = false) String authorization) {
        sessions.requireAdmin(authorization);
        return showroom.updateBooking(id, request.status());
    }

    @PostMapping("/models")
    @ResponseStatus(HttpStatus.CREATED)
    public ModelView addModel(@Valid @RequestBody ModelRequest request,
                              @RequestHeader(value = "Authorization", required = false) String authorization) {
        sessions.requireAdmin(authorization);
        var created = showroom.addModel(request);
        return new ModelView(created.getId(), created.getName(), created.getSlug(),
                created.getDescription(), created.getRangeKm(), created.getTopSpeedKph(),
                created.getBatteryKwh(), created.getPrice(), created.getImageTone(), 0);
    }

    @PostMapping("/branches")
    @ResponseStatus(HttpStatus.CREATED)
    public BranchView addBranch(@Valid @RequestBody BranchRequest request,
                                @RequestHeader(value = "Authorization", required = false) String authorization) {
        sessions.requireAdmin(authorization);
        return showroom.addBranch(request);
    }

    @PostMapping("/scooters")
    @ResponseStatus(HttpStatus.CREATED)
    public ScooterView addScooter(@Valid @RequestBody ScooterRequest request,
                                  @RequestHeader(value = "Authorization", required = false) String authorization) {
        sessions.requireAdmin(authorization);
        return showroom.addScooter(request);
    }
}
