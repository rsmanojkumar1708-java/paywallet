package com.voltshowroom.controller;

import static com.voltshowroom.api.ApiDtos.*;

import com.voltshowroom.service.SessionService;
import com.voltshowroom.service.ShowroomService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/bookings")
public class BookingController {
    private final ShowroomService showroom;
    private final SessionService sessions;

    public BookingController(ShowroomService showroom, SessionService sessions) {
        this.showroom = showroom;
        this.sessions = sessions;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public BookingCreated create(@Valid @RequestBody BookingRequest request,
                                 @RequestHeader(value = "Authorization", required = false) String authorization) {
        return showroom.createBooking(request, sessions.optionalCustomer(authorization));
    }

    @GetMapping("/mine")
    public List<BookingView> mine(@RequestHeader(value = "Authorization", required = false) String authorization) {
        return showroom.myBookings(sessions.requireCustomer(authorization));
    }

    @PostMapping("/{reference}/cancel")
    public BookingView cancel(@PathVariable String reference,
                              @RequestHeader(value = "Authorization", required = false) String authorization) {
        return showroom.cancelBooking(reference, sessions.requireCustomer(authorization));
    }
}
