package com.hospital_management.entitys;


import jakarta.persistence.*;
import lombok.Data;
import lombok.RequiredArgsConstructor;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Data
@RequiredArgsConstructor
@Table(name = "prescriptions")
public class Prescription {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Doctor who issued the prescription
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "doctor_id",nullable = false)
    private Doctor doctor;

    // Patient who receives the prescription
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "patient_id",nullable = false)
    private Patient patient;

    // Optional appointment reference
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "appointment_id")
    private Appointment appointment;

    // Optional medical record reference
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "medical_record_id")
    private MedicalRecord medicalRecord;

    // Prescription issue date
    private LocalDateTime prescribedAt;

    // General instruction
    @Column(columnDefinition = "TEXT")
    private String notes;

    // Medicines included in this prescription
    @OneToMany(mappedBy = "prescription",cascade = CascadeType.ALL,orphanRemoval = true)
    private List<PrescriptionItem>items = new ArrayList<>();


}
