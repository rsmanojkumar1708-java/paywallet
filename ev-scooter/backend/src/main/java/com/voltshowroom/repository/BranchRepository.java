package com.voltshowroom.repository;

import com.voltshowroom.model.Branch;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BranchRepository extends JpaRepository<Branch, Long> {
    List<Branch> findAllByActiveTrueOrderByCityAsc();
}
