package com.hospital_management.service;

import com.hospital_management.dto.prescription.PrescriptionItemRequest;
import com.hospital_management.dto.prescription.PrescriptionItemResponse;
import com.hospital_management.dto.prescription.PrescriptionRequest;
import com.hospital_management.dto.prescription.PrescriptionResponse;
import com.hospital_management.entity.enums.AppointmentStatus;
import com.hospital_management.entity.enums.Role;
import com.hospital_management.entitys.*;
import com.hospital_management.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Transactional
@Service
@RequiredArgsConstructor
public class PrescriptionService {

    private final PrescriptionRepository prescriptionRepository;
    private final DoctorRepository doctorRepository;
    private final PatientRepository patientRepository;
    private final AppointmentRepository appointmentRepository;
    private final MedicalRecordRepository medicalRecordRepository;
    private final EntityFinderService entityFinderService;

    // Get currently authenticated user
    private User getCurrentUser(){

        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

        if(authentication == null || !authentication.isAuthenticated()){
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "User is not authenticate"
            );
        }

        String email = authentication.getName();
        return entityFinderService.findUserByEmail(email);
    }

    // Create prescription
    public PrescriptionResponse createPrescription(PrescriptionRequest request) {

        User currentUser = getCurrentUser();

        // Only doctors can issue prescriptions
        if (currentUser.getRole() != Role.DOCTOR) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only doctors can create prescriptions"
            );
        }

        Doctor doctor = entityFinderService.findDoctorByEmail(currentUser.getEmail());

        // Find the selected patient using patientId from request
        Patient patient = entityFinderService.findPatientById(request.getPatientId());

        Prescription prescription = new Prescription();

        prescription.setDoctor(doctor);
        prescription.setPatient(patient);
        prescription.setPrescribedAt(LocalDateTime.now());
        prescription.setNotes(request.getNotes());

        // Validate optional appointment
        if (request.getAppointmentId() != null) {

            Appointment appointment = entityFinderService.findAppointmentById(
                    request.getAppointmentId()
            );

            if (!appointment.getPatient().getId().equals(patient.getId())
                    || !appointment.getDoctor().getId().equals(doctor.getId())) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Appointment does not belong to this patient and doctor"
                );
            }

            if (appointment.getStatus() != AppointmentStatus.COMPLETED) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Prescription can only be linked to a completed appointment"
                );
            }

            prescription.setAppointment(appointment);
        }

        // Validate optional Medical Record
        if (request.getMedicalRecordId() != null) {

            MedicalRecord medicalRecord = entityFinderService.findMedicalRecordById(
                    request.getMedicalRecordId()
            );

            if (!medicalRecord.getPatient().getId().equals(patient.getId())
                    || !medicalRecord.getDoctor().getId().equals(doctor.getId())) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Medical record does not belong to this patient and doctor"
                );
            }

            prescription.setMedicalRecord(medicalRecord);
        }

        // Add medicines
        addPrescriptionItems(prescription, request.getItems());

        Prescription savedPrescription = prescriptionRepository.save(prescription);

        return convertToResponse(savedPrescription);
    }


    // Add medicine items
    private void addPrescriptionItems(
            Prescription prescription,
            List<PrescriptionItemRequest> itemRequests
    ) {

        prescription.setItems(new ArrayList<>());

        for (PrescriptionItemRequest request : itemRequests) {

            PrescriptionItem item = new PrescriptionItem();

            item.setPrescription(prescription);
            item.setMedicineName(request.getMedicineName());
            item.setDosage(request.getDosage());
            item.setFrequency(request.getFrequency());
            item.setDuration(request.getDuration());
            item.setInstructions(request.getInstructions());

            prescription.getItems().add(item);
        }
    }

    // Get all prescriptions according to role
    public List<PrescriptionResponse> getAllPrescriptions() {
        User currentUser = getCurrentUser();
        List<Prescription> prescriptions;

        if (currentUser.getRole() == Role.ADMIN) {
            prescriptions = prescriptionRepository.findAll();
        } else if (currentUser.getRole() == Role.DOCTOR) {
            Doctor doctor = entityFinderService.findDoctorByEmail(currentUser.getEmail());
            prescriptions = prescriptionRepository.findByDoctor_Id(doctor.getId());
        } else if (currentUser.getRole() == Role.PATIENT) {
            Patient patient = entityFinderService.findPatientByEmail(currentUser.getEmail());
            prescriptions = prescriptionRepository.findByPatient_Id(patient.getId());
        } else {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You are not allowed to view prescriptions"
            );
        }

        return prescriptions.stream()
                .map(this::convertToResponse)
                .toList();
    }

    // Get prescription by ID
    public PrescriptionResponse getPrescriptionById(Long id) {
        User currentUser = getCurrentUser();
        Prescription prescription = entityFinderService.findPrescriptionById(id);

        checkReadAccess(currentUser, prescription);
        return convertToResponse(prescription);
    }

    // Get prescriptions by patient ID
    public List<PrescriptionResponse> getPrescriptionsByPatientId(
            Long patientId
    ) {

        User currentUser = getCurrentUser();
        Patient patient = entityFinderService.findPatientById(patientId);

        // Patient can view only their own prescriptions
        if (currentUser.getRole() == Role.PATIENT) {
            Patient loggedInPatient = entityFinderService.findPatientByEmail(currentUser.getEmail());

            if (!loggedInPatient.getId().equals(patientId)) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "You cannot view another patient's prescriptions"
                );
            }
        } else if (currentUser.getRole() == Role.DOCTOR) {
            Doctor doctor = entityFinderService.findDoctorByEmail(currentUser.getEmail());

            return prescriptionRepository
                    .findByDoctor_IdAndPatient_Id(
                            doctor.getId(),
                            patientId
                    )
                    .stream()
                    .map(this::convertToResponse)
                    .toList();

        } else if (currentUser.getRole() != Role.ADMIN) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You cannot view prescriptions"
            );
        }

        return prescriptionRepository.findByPatient_Id(patientId)
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    // Check whether current user may read the prescription
    private void checkReadAccess(User currentUser, Prescription prescription) {

        if (currentUser.getRole() == Role.ADMIN) {
            return;
        }

        if (currentUser.getRole() == Role.DOCTOR) {
            Doctor doctor = entityFinderService.findDoctorByEmail(currentUser.getEmail());

            if (!doctor.getId().equals(prescription.getDoctor().getId())) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "You cannot access another doctor's prescription"
                );
            }

            return;
        }

        if (currentUser.getRole() == Role.PATIENT) {

            Patient patient = entityFinderService.findPatientByEmail(currentUser.getEmail());

            if (!patient.getId().equals(prescription.getPatient().getId())) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "You cannot access another patient's prescription"
                );
            }

            return;
        }

        throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "You cannot access prescriptions"
        );
    }

    // Update prescription
    public PrescriptionResponse updatePrescription(
            Long id,
            PrescriptionRequest request
    ) {

        User currentUser = getCurrentUser();

        // Only Doctors can update prescriptions
        if (currentUser.getRole() != Role.DOCTOR) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only doctors can update prescriptions"
            );
        }

        Doctor doctor = entityFinderService.findDoctorByEmail(currentUser.getEmail());

        Prescription prescription = entityFinderService.findPrescriptionById(id);

        // Only the issuing Doctor can update
        if (!prescription.getDoctor().getId().equals(doctor.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You cannot update another doctor's prescription"
            );
        }

        // Patient cannot be changed during update
        if (!prescription.getPatient().getId().equals(
                request.getPatientId()
        )) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Patient cannot be changed for an existing prescription"
            );
        }

        prescription.setNotes(request.getNotes());

        // Revalidate and update optional appointment
        prescription.setAppointment(null);

        if (request.getAppointmentId() != null) {

            Appointment appointment = entityFinderService.findAppointmentById(request.getAppointmentId());

            if (!appointment.getDoctor().getId().equals(doctor.getId())
                    || !appointment.getPatient().getId().equals(
                    prescription.getPatient().getId())) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Appointment does not belong to this patient and doctor"
                );
            }

            if (appointment.getStatus() != AppointmentStatus.COMPLETED) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Prescription can only be linked to a completed appointment"
                );
            }

            prescription.setAppointment(appointment);
        }

        // Revalidate and update optional medical record
        prescription.setMedicalRecord(null);

        if (request.getMedicalRecordId() != null) {

            MedicalRecord medicalRecord = entityFinderService.findMedicalRecordById(request.getMedicalRecordId());

            if (!medicalRecord.getDoctor().getId().equals(doctor.getId())
                    || !medicalRecord.getPatient().getId().equals(
                    prescription.getPatient().getId())) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Medical record does not belong to this patient and doctor"
                );
            }

            prescription.setMedicalRecord(medicalRecord);
        }

        // Replace medicine list
        prescription.getItems().clear();
        addPrescriptionItems(prescription, request.getItems());

        Prescription updatedPrescription = prescriptionRepository.save(prescription);
        return convertToResponse(updatedPrescription);
    }

    // Convert entity into DTO
    private PrescriptionResponse convertToResponse(
            Prescription prescription
    ) {

        PrescriptionResponse response = new PrescriptionResponse();

        response.setId(prescription.getId());

        response.setPatientId(prescription.getPatient().getId());
        response.setPatientName(
                prescription.getPatient().getUser().getFullName()
        );

        response.setDoctorId(prescription.getDoctor().getId());
        response.setDoctorName(
                prescription.getDoctor().getUser().getFullName()
        );

        response.setAppointmentId(
                prescription.getAppointment() != null
                        ? prescription.getAppointment().getId()
                        : null
        );

        response.setMedicalRecordId(
                prescription.getMedicalRecord() != null
                        ? prescription.getMedicalRecord().getId()
                        : null
        );

        response.setPrescribedAt(prescription.getPrescribedAt());
        response.setNotes(prescription.getNotes());

        List<PrescriptionItemResponse> itemResponses =
                prescription.getItems()
                        .stream()
                        .map(this::convertItemToResponse)
                        .toList();

        response.setItems(itemResponses);
        return response;
    }

    private PrescriptionItemResponse convertItemToResponse(
            PrescriptionItem item
    ) {

        PrescriptionItemResponse response =
                new PrescriptionItemResponse();

        response.setId(item.getId());
        response.setMedicineName(item.getMedicineName());
        response.setDosage(item.getDosage());
        response.setFrequency(item.getFrequency());
        response.setDuration(item.getDuration());
        response.setInstructions(item.getInstructions());

        return response;
    }


}
