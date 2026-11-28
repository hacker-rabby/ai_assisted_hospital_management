package com.hospital_management.repository;

import com.hospital_management.entitys.Prescription;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

public interface PrescriptionRepository extends JpaRepository<Prescription,Long> {

    List<Prescription> findByDoctor_Id(Long doctorId);

    List<Prescription> findByPatient_Id(Long patientId);

    List<Prescription> findByDoctor_IdAndPatient_Id(Long doctorId,Long patientId);
}
