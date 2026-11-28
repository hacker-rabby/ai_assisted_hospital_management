package com.hospital_management.dto.prescription;

import lombok.Data;
import lombok.RequiredArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@RequiredArgsConstructor
public class PrescriptionResponse {

    private Long id;
    private Long patientId;
    private String patientName;
    private Long doctorId;
    private String doctorName;
    private Long appointmentId;
    private Long medicalRecordId;
    private LocalDateTime prescribedAt;
    private String notes;
    private List<PrescriptionItemResponse> items;

}
