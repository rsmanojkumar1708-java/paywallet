package com.voltshowroom.repository;

import com.voltshowroom.model.Booking;
import com.voltshowroom.model.Booking.Status;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BookingRepository extends JpaRepository<Booking, Long> {
    List<Booking> findAllByOrderByCreatedAtDesc();
    List<Booking> findAllByCustomerIdOrderByCreatedAtDesc(Long customerId);
    long countByBranchIdAndModelIdAndStatus(Long branchId, Long modelId, Status status);
    Optional<Booking> findByReferenceCode(String referenceCode);
}
