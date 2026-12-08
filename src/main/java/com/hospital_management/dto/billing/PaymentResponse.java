package com.hospital_management.dto.billing;

import com.hospital_management.entity.enums.PaymentMethod;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
public class PaymentResponse {

    private Long id;
    private BigDecimal amount;
    private PaymentMethod paymentMethod;
    private String transactionReferences;
    private LocalDateTime paymentDate;

}
