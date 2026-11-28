package com.hospital_management.dto.prescription;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.RequiredArgsConstructor;

import java.util.List;

@Data
@RequiredArgsConstructor
public class PrescriptionRequest {

    @NotNull(message = "Patient id is required")
    private Long patientId;

    private Long appointmentId;

    private Long medicalRecordId;

    private String notes;

    @NotEmpty(message = "Prescription must contain at least one medicine")
    @Valid
    private List<PrescriptionItemRequest>items;



}
