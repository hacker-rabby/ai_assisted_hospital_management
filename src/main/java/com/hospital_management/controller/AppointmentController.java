package com.hospital_management.controller;

import com.hospital_management.dto.appointment.AppointmentRequest;
import com.hospital_management.dto.appointment.AppointmentResponse;
import com.hospital_management.entity.enums.AppointmentStatus;
import com.hospital_management.service.AppointmentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/appointments")
public class AppointmentController {

    private final AppointmentService appointmentService;

    // Create Appointment
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN','RECEPTIONIST','PATIENT')")
    public AppointmentResponse createAppointment(@Valid @RequestBody AppointmentRequest request, Authentication authentication){
        return appointmentService.createAppointment(request, authentication.getName());
    }

    // Get All Appointments
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','RECEPTIONIST','DOCTOR','PATIENT')")
    public List<AppointmentResponse>getAllAppointments(Authentication authentication){
        return appointmentService.getAllAppointments(authentication.getName());
    }

    // Get Appointment By ID
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','RECEPTIONIST','DOCTOR','PATIENT')")
    public AppointmentResponse getAppointmentById(
            @PathVariable Long id,
            Authentication authentication) {

        return appointmentService.getAppointmentById(
                id,
                authentication.getName()
        );
    }

    // Update Status
    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN','RECEPTIONIST','DOCTOR','PATIENT')")
    public AppointmentResponse updateAppointmentStatus(@PathVariable Long id,
            @RequestParam AppointmentStatus status,
            Authentication authentication) {

        return appointmentService.updateAppointmentStatus(
                id,
                status,
                authentication.getName()
        );
    }

    // Delete Appointment
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    public void deleteAppointment(@PathVariable Long id, Authentication authentication){
        appointmentService.deleteAppointment(
                id,
                authentication.getName()
        );
    }

}
