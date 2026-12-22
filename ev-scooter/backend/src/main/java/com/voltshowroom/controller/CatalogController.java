package com.voltshowroom.controller;

import static com.voltshowroom.api.ApiDtos.BranchView;
import static com.voltshowroom.api.ApiDtos.ModelView;

import com.voltshowroom.service.ShowroomService;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class CatalogController {
    private final ShowroomService showroom;

    public CatalogController(ShowroomService showroom) {
        this.showroom = showroom;
    }

    @GetMapping("/branches")
    public List<BranchView> branches() {
        return showroom.branches();
    }

    @GetMapping("/catalog")
    public List<ModelView> catalog(@RequestParam(required = false) Long branchId) {
        return showroom.catalog(branchId);
    }
}
