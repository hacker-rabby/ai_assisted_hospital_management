package com.hospital_management.dto.medicalrecord;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class MedicalRecordRequest {

    @NotNull(message = "Patient ID is required")
    private Long patientId;

    // Optional : link the record to an appointment
    private Long appointmentId;

    @NotBlank(message = "Diagnosis is required")
    @Size(max = 500)
    private String diagnosis;

    @Size(max = 10000)
    private String symptoms;

    @Size(max = 10000)
    private String treatment;

    @Size(max = 10000)
    private String notes;
}
