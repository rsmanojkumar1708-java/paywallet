package com.voltshowroom.repository;

import com.voltshowroom.model.ScooterModel;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ScooterModelRepository extends JpaRepository<ScooterModel, Long> {
    List<ScooterModel> findAllByActiveTrueOrderByPriceAsc();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select m from ScooterModel m where m.id = :id")
    Optional<ScooterModel> lockById(@Param("id") Long id);
}
