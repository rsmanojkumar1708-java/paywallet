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

@Entity
@Table(name = "scooter_units")
public class ScooterUnit {
    public enum Status { AVAILABLE, RESERVED, SOLD }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "model_id", nullable = false)
    private ScooterModel model;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "branch_id", nullable = false)
    private Branch branch;
    @Column(name = "chassis_number", nullable = false, unique = true, length = 80)
    private String chassisNumber;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Status status = Status.AVAILABLE;

    protected ScooterUnit() {}

    public ScooterUnit(ScooterModel model, Branch branch, String chassisNumber) {
        this.model = model;
        this.branch = branch;
        this.chassisNumber = chassisNumber;
    }

    public Long getId() { return id; }
    public ScooterModel getModel() { return model; }
    public Branch getBranch() { return branch; }
    public String getChassisNumber() { return chassisNumber; }
    public Status getStatus() { return status; }
    public void reserve() { this.status = Status.RESERVED; }
    public void release() { this.status = Status.AVAILABLE; }
}
