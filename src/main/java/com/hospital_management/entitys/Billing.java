package com.hospital_management.entitys;

import com.hospital_management.entity.enums.BillingStatus;
import jakarta.persistence.*;
import lombok.Data;
import lombok.RequiredArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "billings")
@Data
@RequiredArgsConstructor
public class Billing {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "patient_id",nullable = false)
    private Patient patient;

    @OneToOne
    @JoinColumn(name = "appointment_id",unique = true)
    private Appointment appointment;

    @Column(nullable = false,precision = 12,scale = 2)
    private BigDecimal totalAmount;

    @Column(nullable = false,precision = 12,scale = 2)
    private BigDecimal paidAmount = BigDecimal.ZERO;

    @Column(nullable = false,precision = 12,scale = 2)
    private BigDecimal dueAmount;

    @Column(nullable = false)
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private BillingStatus status = BillingStatus.PENDING;

    @Column(nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @OneToMany(mappedBy = "billing",cascade = CascadeType.ALL)
    private List<Payment> payments = new ArrayList<>();



}
