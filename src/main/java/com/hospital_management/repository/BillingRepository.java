package com.hospital_management.repository;

import com.hospital_management.entitys.Billing;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface BillingRepository extends JpaRepository<Billing,Long> {

    List<Billing> findAllByOrderByCreatedAtDesc();
    List<Billing> findByPatient_User_EmailOrderByCreatedAtDesc(String email);
    Optional<Billing> findByIdAndPatient_User_Email(Long id, String email);
    boolean existsByAppointment_Id(Long appointmentId);

}
