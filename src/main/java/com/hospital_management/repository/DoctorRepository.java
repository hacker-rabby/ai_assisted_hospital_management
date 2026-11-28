package com.hospital_management.repository;

import com.hospital_management.entitys.Doctor;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface DoctorRepository extends JpaRepository<Doctor,Long> {

    boolean existsByLicenseNumber(String licenseNumber);

    boolean existsByDepartmentId(Long departmentId);

    boolean existsByUserEmail(String email);

    Optional<Doctor> findByUserEmail(String email);

}
