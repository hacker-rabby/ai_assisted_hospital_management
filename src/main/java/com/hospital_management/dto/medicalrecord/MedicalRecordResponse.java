package com.hospital_management.dto.medicalrecord;

import lombok.Data;
import lombok.RequiredArgsConstructor;

import java.time.LocalDateTime;

@Data
@RequiredArgsConstructor
public class MedicalRecordResponse {

    private Long id;

    private Long patientId;
    private String patientName;
    private String patientEmail;

    private Long doctorId;
    private String doctorName;
    private String doctorEmail;
    private String specialization;

    private Long appointmentId;

    private String diagnosis;
    private String treatment;
    private String symptoms;
    private String notes;

    private LocalDateTime createAt;
    private LocalDateTime updateAt;

}
