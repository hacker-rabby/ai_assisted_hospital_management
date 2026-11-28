package com.hospital_management.repository;

import com.hospital_management.entitys.MedicalRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MedicalRecordRepository extends JpaRepository<MedicalRecord,Long>{

    // Get records of a particular patient
    List<MedicalRecord> findByPatientIdOrderByCreatedAtDesc(Long patientId);

    // Get records created by a particular doctor
    List<MedicalRecord>findByDoctorIdOrderByCreatedAtDesc(Long doctorId);

    // Get records of a patient created by a particular doctor
    List<MedicalRecord>findByPatientIdAndDoctorIdOrderByCreatedAtDesc(Long patientId,Long doctorId);

}
