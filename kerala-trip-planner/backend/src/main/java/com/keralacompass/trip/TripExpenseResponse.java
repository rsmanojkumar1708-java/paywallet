package com.keralacompass.trip;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record TripExpenseResponse(
        Long id,
        ExpenseCategory category,
        String description,
        String paidBy,
        BigDecimal amount,
        LocalDateTime createdAt
) {
}
