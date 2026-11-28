package com.hospital_management.entitys;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;
import lombok.RequiredArgsConstructor;

@Entity
@Data
@RequiredArgsConstructor
@Table(name = "prescription_items")
public class PrescriptionItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Parent prescription
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "prescription_id",nullable = false)
    private Prescription prescription;

    // Medicine name
    @Column(nullable = false)
    private String medicineName;

    // Example: 1-0-1 , twice daily, as needed
    @Column(nullable = false)
    private String dosage;

    @NotBlank(message = "Frequency is required")
    private String frequency;

    // Example : 5 days
    @Column(nullable = false)
    private String duration;

    // Example: after meals
    @Column(columnDefinition = "TEXT")
    private String instructions;

}
