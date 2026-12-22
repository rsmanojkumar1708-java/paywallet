package com.voltshowroom.service;

import com.voltshowroom.model.Branch;
import com.voltshowroom.model.ScooterModel;
import com.voltshowroom.model.ScooterUnit;
import com.voltshowroom.repository.BranchRepository;
import com.voltshowroom.repository.ScooterModelRepository;
import com.voltshowroom.repository.ScooterUnitRepository;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class ShowroomSeed implements CommandLineRunner {
    private final BranchRepository branches;
    private final ScooterModelRepository models;
    private final ScooterUnitRepository units;

    public ShowroomSeed(BranchRepository branches, ScooterModelRepository models, ScooterUnitRepository units) {
        this.branches = branches;
        this.models = models;
        this.units = units;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (branches.count() > 0) return;
        Branch showroom = branches.save(new Branch("Volt House · Kochi", "Kochi"));
        List<ScooterModel> seedModels = models.saveAll(List.of(
                new ScooterModel("Aero One", "aero-one",
                        "A nimble everyday ride with a calm, comfortable feel. Illustrative demo model.",
                        125, 80, new BigDecimal("3.2"), new BigDecimal("119900"), "mint"),
                new ScooterModel("Pulse S", "pulse-s",
                        "A confident all-rounder made for the city commute and the longer way home. Illustrative demo model.",
                        155, 95, new BigDecimal("4.1"), new BigDecimal("149900"), "blue"),
                new ScooterModel("Terra X", "terra-x",
                        "Extra range and a planted ride for days that do not follow a straight line. Illustrative demo model.",
                        185, 105, new BigDecimal("5.0"), new BigDecimal("179900"), "orange")));
        int serial = 1;
        for (ScooterModel model : seedModels) {
            for (int i = 0; i < 34; i++) {
                units.save(new ScooterUnit(model, showroom,
                        "VH-KOC-" + model.getSlug().toUpperCase().replace("-", "") + "-" + String.format("%04d", serial++)));
            }
        }
    }
}
