package com.hospital_management.repository;

import com.hospital_management.entitys.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PaymentRepository extends JpaRepository<Payment,Long> {

    List<Payment> findByBilling_IdOrderByPaymentDateDesc(Long billingId);

}
