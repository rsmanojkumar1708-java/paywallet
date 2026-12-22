package com.voltshowroom.api;

import com.voltshowroom.model.Booking;
import com.voltshowroom.model.ScooterUnit;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public final class ApiDtos {
    private ApiDtos() {}

    public record BranchView(Long id, String name, String city) {}
    public record ModelView(Long id, String name, String slug, String description, int rangeKm,
                            int topSpeedKph, BigDecimal batteryKwh, BigDecimal price,
                            String imageTone, long availableCount) {}
    public record SessionView(String token, String fullName, String email, String phone) {}
    public record AdminSessionView(String token, String username) {}
    public record BookingView(Long id, String referenceCode, Long modelId, String modelName,
                              Long branchId, String branchName, Long scooterId, String chassisNumber,
                              String customerName, String customerEmail, String customerPhone, String note,
                              Booking.Status status, Instant createdAt) {}
    public record ScooterView(Long id, Long modelId, String modelName, Long branchId, String branchName,
                              String chassisNumber, ScooterUnit.Status status) {}
    public record DashboardView(List<BookingView> bookings, List<ModelView> models,
                               List<BranchView> branches, List<ScooterView> scooters,
                               long pendingBookings, long availableUnits, long reservedUnits) {}
    public record BookingCreated(String referenceCode, Booking.Status status, String modelName,
                                 String branchName) {}

    public record RegisterRequest(
            @NotBlank @Size(max = 120) String fullName,
            @NotBlank @Email @Size(max = 180) String email,
            @NotBlank @Size(max = 30) String phone,
            @NotBlank @Size(min = 10, max = 72) String password) {}
    public record LoginRequest(@NotBlank @Email String email, @NotBlank String password) {}
    public record AdminLoginRequest(@NotBlank String username, @NotBlank String password) {}
    public record BookingRequest(
            @NotNull Long modelId,
            @NotNull Long branchId,
            @NotBlank @Size(max = 120) String fullName,
            @NotBlank @Email @Size(max = 180) String email,
            @NotBlank @Size(max = 30) String phone,
            @Size(max = 500) String note) {}
    public record ModelRequest(
            @NotBlank @Size(max = 120) String name,
            @NotBlank @Size(max = 500) String description,
            @Min(1) int rangeKm,
            @Min(1) int topSpeedKph,
            @NotNull @Min(1) BigDecimal batteryKwh,
            @NotNull @Min(1) BigDecimal price,
            @NotBlank String imageTone) {}
    public record BranchRequest(@NotBlank @Size(max = 120) String name,
                                @NotBlank @Size(max = 120) String city) {}
    public record ScooterRequest(@NotNull Long modelId, @NotNull Long branchId,
                                 @NotBlank @Size(max = 80) String chassisNumber) {}
    public record BookingStatusRequest(@NotNull Booking.Status status) {}
}
