package com.hospital_management.dto.dashboard;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class PatientDashboardResponse {

    private long totalAppointments;
    private long upcomingAppointments;
    private long completedAppointments;
    private long totalMedicalRecords;
    private long totalPrescriptions;



}
