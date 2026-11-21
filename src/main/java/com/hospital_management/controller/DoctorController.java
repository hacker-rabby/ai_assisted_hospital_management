package com.hospital_management.controller;

import com.hospital_management.dto.doctor.DoctorRequest;
import com.hospital_management.dto.doctor.DoctorResponse;
import com.hospital_management.service.DoctorService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/doctors")
@RequiredArgsConstructor
public class DoctorController {

    private final DoctorService doctorService;

    // Create Doctor
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ADMIN')")
    public DoctorResponse createDoctor(@Valid @RequestBody DoctorRequest request){
        return doctorService.createDoctor(request);
    }

    // Get All Doctors
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','DOCTOR','RECEPTIONIST','PATIENT')")
    public List<DoctorResponse>getAllDoctors(){
        return doctorService.getAllDoctors();
    }

    // Get doctors by ID
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','DOCTOR','RECEPTIONIST','PATIENT')")
    public DoctorResponse getDoctorById(@PathVariable Long id){
        return doctorService.getDoctorById(id);
    }

    // Update doctor
    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public DoctorResponse updateDoctor(@PathVariable Long id,@Valid @RequestBody DoctorRequest request){
        return doctorService.updateDoctor(id,request);
    }

    // Delete doctor
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    public void deleteDoctor(@PathVariable Long id){
        doctorService.deleteDoctor(id);
    }



}
