package com.hospital_management.controller;

import com.hospital_management.dto.prescription.PrescriptionRequest;
import com.hospital_management.dto.prescription.PrescriptionResponse;
import com.hospital_management.service.PrescriptionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/prescriptions")
public class PrescriptionController {

    private final PrescriptionService prescriptionService;

    // Create prescription
    @PostMapping
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<PrescriptionResponse>createPrescription(@Valid @RequestBody PrescriptionRequest request){
        PrescriptionResponse response = prescriptionService.createPrescription(request);

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // Get all prescriptions
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','DOCTOR','PATIENT')")
    @ResponseStatus(HttpStatus.OK)
    public List<PrescriptionResponse>getAllPrescriptions(){
        return prescriptionService.getAllPrescriptions();
    }

    // Get prescription by ID
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','DOCTOR','PATIENT')")
    public PrescriptionResponse getPrescriptionById(@PathVariable Long id){
        return prescriptionService.getPrescriptionById(id);
    }

    // Get prescriptions by Patient ID
    @GetMapping("/patient/{patientId}")
    @PreAuthorize("hasAnyRole('ADMIN','DOCTOR','PATIENT')")
    public List<PrescriptionResponse> getPrescriptionsByPatientId(@PathVariable Long patientId){
        return prescriptionService.getPrescriptionsByPatientId(patientId);
    }

    // Update prescription
    @PutMapping("/{id}")
    @PreAuthorize("hasRole('DOCTOR')")
    public  PrescriptionResponse updatePrescription(@PathVariable Long id,@Valid @RequestBody PrescriptionRequest request){
        return prescriptionService.updatePrescription(id,request);
    }

}
