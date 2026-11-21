package com.hospital_management.repository;

import com.hospital_management.entitys.Patient;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface PatientRepository extends JpaRepository<Patient,Long> {

    Optional<Patient>findByUserEmail(String email);

    boolean existsByUserEmail(String email);

}