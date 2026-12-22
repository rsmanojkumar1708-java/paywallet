package com.voltshowroom.repository;

import com.voltshowroom.model.ScooterUnit;
import com.voltshowroom.model.ScooterUnit.Status;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ScooterUnitRepository extends JpaRepository<ScooterUnit, Long> {
    long countByBranchIdAndModelIdAndStatus(Long branchId, Long modelId, Status status);
    List<ScooterUnit> findAllByBranchIdOrderByIdDesc(Long branchId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from ScooterUnit s where s.branch.id = :branchId and s.model.id = :modelId and s.status = 'AVAILABLE' order by s.id")
    List<ScooterUnit> lockAvailable(@Param("branchId") Long branchId, @Param("modelId") Long modelId);

    Optional<ScooterUnit> findFirstByBranchIdAndModelIdAndStatusOrderById(
            Long branchId, Long modelId, Status status);
}
