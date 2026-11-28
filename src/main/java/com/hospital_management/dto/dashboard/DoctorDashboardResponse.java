package com.hospital_management.dto.dashboard;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class DoctorDashboardResponse {

    private long totalPatients;
    private long totalAppointments;
    private long todayAppointments;
    private long upcomingAppointments;
    private long completedAppointments;

}
