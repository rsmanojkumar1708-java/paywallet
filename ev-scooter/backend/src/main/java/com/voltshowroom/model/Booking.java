package com.voltshowroom.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "bookings")
public class Booking {
    public enum Status { PENDING, APPROVED, REJECTED, CANCELLED }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(name = "reference_code", nullable = false, unique = true, length = 24)
    private String referenceCode;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "model_id", nullable = false)
    private ScooterModel model;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "branch_id", nullable = false)
    private Branch branch;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "scooter_id")
    private ScooterUnit scooter;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "customer_id")
    private CustomerAccount customer;
    @Column(name = "customer_name", nullable = false, length = 120)
    private String customerName;
    @Column(name = "customer_email", nullable = false, length = 180)
    private String customerEmail;
    @Column(name = "customer_phone", nullable = false, length = 30)
    private String customerPhone;
    @Column(length = 500)
    private String note;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Status status = Status.PENDING;
    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    protected Booking() {}

    public Booking(String referenceCode, ScooterModel model, Branch branch, CustomerAccount customer,
                   String customerName, String customerEmail, String customerPhone, String note) {
        this.referenceCode = referenceCode;
        this.model = model;
        this.branch = branch;
        this.customer = customer;
        this.customerName = customerName;
        this.customerEmail = customerEmail;
        this.customerPhone = customerPhone;
        this.note = note;
    }

    public Long getId() { return id; }
    public String getReferenceCode() { return referenceCode; }
    public ScooterModel getModel() { return model; }
    public Branch getBranch() { return branch; }
    public ScooterUnit getScooter() { return scooter; }
    public CustomerAccount getCustomer() { return customer; }
    public String getCustomerName() { return customerName; }
    public String getCustomerEmail() { return customerEmail; }
    public String getCustomerPhone() { return customerPhone; }
    public String getNote() { return note; }
    public Status getStatus() { return status; }
    public Instant getCreatedAt() { return createdAt; }
    public void approve(ScooterUnit unit) {
        this.scooter = unit;
        this.status = Status.APPROVED;
        this.updatedAt = Instant.now();
    }
    public void reject() {
        this.status = Status.REJECTED;
        this.updatedAt = Instant.now();
    }
    public void cancel() {
        this.status = Status.CANCELLED;
        this.updatedAt = Instant.now();
    }
}
