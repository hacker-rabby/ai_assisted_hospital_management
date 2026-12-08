package com.hospital_management.service;

import com.hospital_management.entitys.*;
import com.hospital_management.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class EntityFinderService {

    private final UserRepository userRepository;
    private final PatientRepository patientRepository;
    private final DoctorRepository doctorRepository;
    private final AppointmentRepository appointmentRepository;
    private final MedicalRecordRepository medicalRecordRepository;
    private final DepartmentRepository departmentRepository;
    private final PrescriptionRepository prescriptionRepository;
    private final BillingRepository billingRepository;
    private final PaymentRepository paymentRepository;

    // Find User
    public User findUserById(Long id){
        return userRepository.findById(id)
                .orElseThrow(()->new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User not found with id"+id
                ));
    }

    public User findUserByEmail(String email){
        return userRepository.findByEmail(email)
                .orElseThrow(()->new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User not found with email"+email
                ));
    }

    // Patient
    public Patient findPatientById(Long id){
        return patientRepository.findById(id)
                .orElseThrow(()->new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Patient not found with ID:"+id
                ));
    }

    public Patient findPatientByEmail(String email){
        return patientRepository.findByUserEmail(email)
                .orElseThrow(()->new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Patient profile not found for email: "+email
                ));
    }

    // Doctor
    public Doctor findDoctorById(Long id){
        return doctorRepository.findById(id)
                .orElseThrow(()->new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Doctor not found with ID: "+id
                ));
    }

    public Doctor findDoctorByEmail(String email){
        return doctorRepository.findByUserEmail(email)
                .orElseThrow(()->new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Doctor profile not found for email: "+email
                ));
    }

    // Appointment
    public Appointment findAppointmentById(Long id){
        return appointmentRepository.findById(id)
                .orElseThrow(()->new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Appointment not found with ID: "+id
                ));
    }

    // Medical Record
    public MedicalRecord findMedicalRecordById(Long id){
        return medicalRecordRepository.findById(id)
                .orElseThrow(()->new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Medical Record not found with ID: "+id
                ));

    }

    // Department
    public Department findDepartmentById(Long id){
        return departmentRepository.findById(id).orElseThrow(
                ()-> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Department not found with id"+id
                )
        );
    }

    // Prescription
    public Prescription findPrescriptionById(Long id){
        return prescriptionRepository.findById(id).orElseThrow(
                ()->new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Prescription not found"
                )
        );
    }

    // Billing
    public Billing findBillingById(Long id){
        return billingRepository.findById(id)
                .orElseThrow(()->new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Billing not found with ID:"+id
                ));
    }

    // Payment
    public Payment findPaymentById(Long id){
        return paymentRepository.findById(id).orElseThrow(()->new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Payment not found with ID:"+id
        ));
    }

}
