package com.voltshowroom.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;

@Entity
@Table(name = "scooter_models")
public class ScooterModel {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, length = 120)
    private String name;
    @Column(nullable = false, unique = true, length = 120)
    private String slug;
    @Column(nullable = false, length = 500)
    private String description;
    @Column(name = "range_km", nullable = false)
    private int rangeKm;
    @Column(name = "top_speed_kph", nullable = false)
    private int topSpeedKph;
    @Column(name = "battery_kwh", nullable = false, precision = 5, scale = 2)
    private BigDecimal batteryKwh;
    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal price;
    @Column(name = "image_tone", nullable = false, length = 30)
    private String imageTone;
    @Column(nullable = false)
    private boolean active = true;

    protected ScooterModel() {}

    public ScooterModel(String name, String slug, String description, int rangeKm,
                        int topSpeedKph, BigDecimal batteryKwh, BigDecimal price, String imageTone) {
        this.name = name;
        this.slug = slug;
        this.description = description;
        this.rangeKm = rangeKm;
        this.topSpeedKph = topSpeedKph;
        this.batteryKwh = batteryKwh;
        this.price = price;
        this.imageTone = imageTone;
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public String getSlug() { return slug; }
    public String getDescription() { return description; }
    public int getRangeKm() { return rangeKm; }
    public int getTopSpeedKph() { return topSpeedKph; }
    public BigDecimal getBatteryKwh() { return batteryKwh; }
    public BigDecimal getPrice() { return price; }
    public String getImageTone() { return imageTone; }
    public boolean isActive() { return active; }
}
