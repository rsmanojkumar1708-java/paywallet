package com.voltshowroom.service;

import static com.voltshowroom.api.ApiDtos.*;

import com.voltshowroom.model.Booking;
import com.voltshowroom.model.Branch;
import com.voltshowroom.model.CustomerAccount;
import com.voltshowroom.model.ScooterModel;
import com.voltshowroom.model.ScooterUnit;
import com.voltshowroom.model.ScooterUnit.Status;
import com.voltshowroom.repository.BookingRepository;
import com.voltshowroom.repository.BranchRepository;
import com.voltshowroom.repository.ScooterModelRepository;
import com.voltshowroom.repository.ScooterUnitRepository;
import java.math.BigDecimal;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ShowroomService {
    private final BranchRepository branches;
    private final ScooterModelRepository models;
    private final ScooterUnitRepository units;
    private final BookingRepository bookings;

    public ShowroomService(BranchRepository branches, ScooterModelRepository models,
                           ScooterUnitRepository units, BookingRepository bookings) {
        this.branches = branches;
        this.models = models;
        this.units = units;
        this.bookings = bookings;
    }

    @Transactional(readOnly = true)
    public List<BranchView> branches() {
        return branches.findAllByActiveTrueOrderByCityAsc().stream().map(this::branchView).toList();
    }

    @Transactional(readOnly = true)
    public List<ModelView> catalog(Long branchId) {
        Long selectedBranch = requireBranch(branchId == null ? firstBranchId() : branchId).getId();
        return models.findAllByActiveTrueOrderByPriceAsc().stream()
                .map(model -> modelView(model, selectedBranch)).toList();
    }

    @Transactional
    public synchronized BookingCreated createBooking(BookingRequest request, CustomerAccount customer) {
        ScooterModel model = lockModel(request.modelId());
        Branch branch = requireBranch(request.branchId());
        if (!model.isActive()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Scooter model not found");
        long available = units.countByBranchIdAndModelIdAndStatus(branch.getId(), model.getId(), Status.AVAILABLE);
        long pending = bookings.countByBranchIdAndModelIdAndStatus(
                branch.getId(), model.getId(), Booking.Status.PENDING);
        if (available - pending < 1) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "No bookable scooters are available at this showroom");
        }
        String reference = "VH-" + UUID.randomUUID().toString().replace("-", "").substring(0, 10).toUpperCase(Locale.ROOT);
        String name = customer == null ? request.fullName().trim() : customer.getFullName();
        String email = customer == null ? request.email().trim().toLowerCase(Locale.ROOT) : customer.getEmail();
        String phone = customer == null ? request.phone().trim() : customer.getPhone();
        bookings.save(new Booking(reference, model, branch, customer, name, email, phone,
                request.note() == null ? "" : request.note().trim()));
        return new BookingCreated(reference, Booking.Status.PENDING, model.getName(), branch.getName());
    }

    @Transactional(readOnly = true)
    public List<BookingView> myBookings(CustomerAccount customer) {
        return bookings.findAllByCustomerIdOrderByCreatedAtDesc(customer.getId())
                .stream().map(this::bookingView).toList();
    }

    @Transactional
    public synchronized BookingView cancelBooking(String reference, CustomerAccount customer) {
        Booking booking = bookings.findByReferenceCode(reference)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found"));
        if (booking.getCustomer() == null || !booking.getCustomer().getId().equals(customer.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This booking is not linked to your account");
        }
        if (booking.getStatus() != Booking.Status.PENDING && booking.getStatus() != Booking.Status.APPROVED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This booking can no longer be cancelled");
        }
        if (booking.getScooter() != null) booking.getScooter().release();
        booking.cancel();
        return bookingView(booking);
    }

    @Transactional(readOnly = true)
    public DashboardView dashboard() {
        List<BookingView> bookingViews = bookings.findAllByOrderByCreatedAtDesc().stream()
                .map(this::bookingView).toList();
        List<Branch> branchList = branches.findAllByActiveTrueOrderByCityAsc();
        List<ModelView> modelViews = models.findAll().stream()
                .map(model -> modelView(model, branchList.isEmpty() ? null : branchList.get(0).getId())).toList();
        List<ScooterView> scooterViews = units.findAll().stream().map(this::scooterView).toList();
        long pending = bookingViews.stream().filter(b -> b.status() == Booking.Status.PENDING).count();
        long available = scooterViews.stream().filter(s -> s.status() == Status.AVAILABLE).count();
        long reserved = scooterViews.stream().filter(s -> s.status() == Status.RESERVED).count();
        return new DashboardView(bookingViews, modelViews, branchList.stream().map(this::branchView).toList(),
                scooterViews, pending, available, reserved);
    }

    @Transactional
    public synchronized BookingView updateBooking(Long bookingId, Booking.Status requestedStatus) {
        Booking booking = bookings.findById(bookingId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found"));
        if (booking.getStatus() != Booking.Status.PENDING) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only pending bookings can be reviewed");
        }
        lockModel(booking.getModel().getId());
        if (requestedStatus == Booking.Status.APPROVED) {
            ScooterUnit unit = units.findFirstByBranchIdAndModelIdAndStatusOrderById(
                    booking.getBranch().getId(), booking.getModel().getId(), Status.AVAILABLE)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT, "No scooters remain in stock"));
            unit.reserve();
            booking.approve(unit);
        } else if (requestedStatus == Booking.Status.REJECTED) {
            booking.reject();
        } else {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Admin can approve or reject pending bookings");
        }
        return bookingView(booking);
    }

    @Transactional
    public ScooterModel addModel(ModelRequest request) {
        String slug = request.name().trim().toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", "-")
                .replaceAll("(^-|-$)", "");
        if (models.findAll().stream().anyMatch(model -> model.getSlug().equals(slug))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A scooter model with that name already exists");
        }
        return models.save(new ScooterModel(request.name().trim(), slug, request.description().trim(),
                request.rangeKm(), request.topSpeedKph(), request.batteryKwh(), request.price(),
                request.imageTone().trim()));
    }

    @Transactional
    public BranchView addBranch(BranchRequest request) {
        return branchView(branches.save(new Branch(request.name().trim(), request.city().trim())));
    }

    @Transactional
    public ScooterView addScooter(ScooterRequest request) {
        ScooterModel model = requireModel(request.modelId());
        Branch branch = requireBranch(request.branchId());
        if (units.findAll().stream().anyMatch(unit -> unit.getChassisNumber().equalsIgnoreCase(request.chassisNumber().trim()))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "That chassis number is already registered");
        }
        return scooterView(units.save(new ScooterUnit(model, branch, request.chassisNumber().trim().toUpperCase(Locale.ROOT))));
    }

    private ModelView modelView(ScooterModel model, Long branchId) {
        long count = branchId == null ? 0
                : units.countByBranchIdAndModelIdAndStatus(branchId, model.getId(), Status.AVAILABLE);
        long pending = branchId == null ? 0
                : bookings.countByBranchIdAndModelIdAndStatus(branchId, model.getId(), Booking.Status.PENDING);
        return new ModelView(model.getId(), model.getName(), model.getSlug(), model.getDescription(),
                model.getRangeKm(), model.getTopSpeedKph(), model.getBatteryKwh(), model.getPrice(),
                model.getImageTone(), Math.max(0, count - pending));
    }

    private BookingView bookingView(Booking booking) {
        return new BookingView(booking.getId(), booking.getReferenceCode(), booking.getModel().getId(),
                booking.getModel().getName(), booking.getBranch().getId(), booking.getBranch().getName(),
                booking.getScooter() == null ? null : booking.getScooter().getId(),
                booking.getScooter() == null ? null : booking.getScooter().getChassisNumber(),
                booking.getCustomerName(), booking.getCustomerEmail(), booking.getCustomerPhone(),
                booking.getNote(), booking.getStatus(), booking.getCreatedAt());
    }

    private ScooterView scooterView(ScooterUnit unit) {
        return new ScooterView(unit.getId(), unit.getModel().getId(), unit.getModel().getName(),
                unit.getBranch().getId(), unit.getBranch().getName(), unit.getChassisNumber(), unit.getStatus());
    }

    private BranchView branchView(Branch branch) {
        return new BranchView(branch.getId(), branch.getName(), branch.getCity());
    }

    private Long firstBranchId() {
        return branches.findAllByActiveTrueOrderByCityAsc().stream().findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "No showroom is configured"))
                .getId();
    }

    private Branch requireBranch(Long id) {
        return branches.findById(id).filter(Branch::isActive)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Showroom not found"));
    }

    private ScooterModel requireModel(Long id) {
        return models.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Scooter model not found"));
    }

    private ScooterModel lockModel(Long id) {
        return models.lockById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Scooter model not found"));
    }
}
