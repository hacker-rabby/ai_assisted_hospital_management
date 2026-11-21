package com.hospital_management.dto.doctor;

import lombok.AllArgsConstructor;
import lombok.Data;

import java.math.BigDecimal;

@Data
@AllArgsConstructor
public class DoctorResponse {
    private Long id;
    private Long userId;
    private String fullName;
    private String email;
    private Long departmentId;
    private String departmentName;
    private String specialization;
    private String licenseNumber;
    private BigDecimal consultationFee;

    public DoctorResponse() {

    }
}
