package com.hospital_management.dto.billing;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class BillingRequest {

    @NotNull
    private Long patientId;

    private Long appointmentId;

    @NotNull
    @DecimalMin(value = "0.01")
    private BigDecimal totalAmount;

    @NotBlank
    private String description;

}
