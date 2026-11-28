package com.hospital_management.dto.appointment;

import com.hospital_management.entity.enums.AppointmentStatus;
import lombok.Data;

import java.time.LocalDateTime;

@Data
public class AppointmentResponse {

    private Long id;

    private Long patientId;
    private String patientName;
    private String patientEmail;

    private Long doctorId;
    private String doctorName;
    private String departmentName;

    private LocalDateTime appointmentDateTime;
    private LocalDateTime endDateTime;

    private String reason;
    private AppointmentStatus status;

}
