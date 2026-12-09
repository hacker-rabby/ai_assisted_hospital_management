package com.hospital_management.controller;

import com.hospital_management.dto.dashboard.AdminDashboardResponse;
import com.hospital_management.dto.dashboard.DoctorDashboardResponse;
import com.hospital_management.dto.dashboard.PatientDashboardResponse;
import com.hospital_management.dto.dashboard.ReceptionistDashboardResponse;
import com.hospital_management.service.DashBoardService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/dashboard")
@RequiredArgsConstructor
public class DashboardController {

  private final DashBoardService dashBoardService;

  @GetMapping("/admin")
  @PreAuthorize("hasRole('ADMIN')")
  public AdminDashboardResponse adminDashboard(){
      return dashBoardService.getAdminDashboard();
  }

  @GetMapping("/doctor")
  @PreAuthorize("hasRole('DOCTOR')")
  public DoctorDashboardResponse doctorDashboard(){
      return dashBoardService.getDoctorDashboard();
  }

  @GetMapping("/patient")
  @PreAuthorize("hasRole('PATIENT')")
  public PatientDashboardResponse patientDashboard(){
      return dashBoardService.getPatientDashboard();
  }


  @GetMapping("/receptionist")
  @PreAuthorize("hasRole('RECEPTIONIST')")
  public ReceptionistDashboardResponse receptionistDashboard() {
    return dashBoardService.getReceptionistDashboard();
  }


}
