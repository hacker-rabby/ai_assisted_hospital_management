package com.hospital_management.dto.billing;

import com.hospital_management.entity.enums.BillingStatus;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Data
public class BillingResponse {

    private Long id;
    private Long patientId;
    private String patientName;
    private String patientEmail;

    private Long appointmentId;

    private BigDecimal totalAmount;
    private BigDecimal paidAmount;
    private BigDecimal dueAmount;

    private String description;
    private BillingStatus status;

    private LocalDateTime createdAt;

    private List<PaymentResponse> payments;

}
