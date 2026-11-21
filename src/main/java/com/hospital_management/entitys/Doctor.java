package com.hospital_management.entitys;

import jakarta.persistence.*;
import lombok.Data;

import java.math.BigDecimal;

@Entity
@Data
@Table(name = "doctors")
public class Doctor {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne
    @JoinColumn(name = "user_id",unique = true,nullable = false)
    private User user;

    @ManyToOne
    @JoinColumn(name = "department_id")
    private Department department;

    private String specialization;

    @Column(unique = true)
    private String licenseNumber;

    @Column(precision = 10,scale = 2)
    private BigDecimal consultationFee;

    public Doctor(){

    }
}
