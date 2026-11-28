package com.hospital_management.controller;

import com.hospital_management.dto.medicalrecord.MedicalRecordRequest;
import com.hospital_management.dto.medicalrecord.MedicalRecordResponse;
import com.hospital_management.service.MedicalRecordService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/medical-records")
public class MedicalRecordController {
    private final MedicalRecordService medicalRecordService;

    // Create Medical Record
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('DOCTOR')")
    public MedicalRecordResponse createMedicalRecord(@Valid @RequestBody MedicalRecordRequest request){
        return medicalRecordService.createMedicalRecord(request);
    }

    // Get All Record According to Role
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','DOCTOR','PATIENT')")
    public List<MedicalRecordResponse>getAllMedicalRecords(){
        return medicalRecordService.getAllRecords();
    }

    // Get Record By ID
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','DOCTOR','PATIENT')")
    public MedicalRecordResponse getMedicalRecordById(@PathVariable Long id){
        return medicalRecordService.getMedicalRecordById(id);
    }

    // Get Records by patient id
    @GetMapping("/patient/{patientId}")
    @PreAuthorize("hasAnyRole('ADMIN','DOCTOR','PATIENT')")
    public List<MedicalRecordResponse> getMedicalRecordByPatientId(@PathVariable Long patientId){
        return medicalRecordService.getRecordsByPatientId(patientId);
    }

    // Update medical record
    @PutMapping("/{id}")
    @PreAuthorize("hasRole('DOCTOR')")
    public MedicalRecordResponse updateMedicalRecord(@PathVariable Long id,@Valid @RequestBody MedicalRecordRequest request){
        return medicalRecordService.updateMedicalRecord(id,request);
    }

}
