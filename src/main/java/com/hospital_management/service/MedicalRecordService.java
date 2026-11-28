package com.hospital_management.service;

import com.hospital_management.dto.medicalrecord.MedicalRecordRequest;
import com.hospital_management.dto.medicalrecord.MedicalRecordResponse;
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

import java.util.List;

@Service
@Transactional
@RequiredArgsConstructor
public class MedicalRecordService {

    private final MedicalRecordRepository medicalRecordRepository;
    private final UserRepository userRepository;
    private final EntityFinderService entityFinderService;

    // Create medical record
    public MedicalRecordResponse createMedicalRecord(MedicalRecordRequest request) {

        User currentUser = getCurrentUser();

        // Only doctors can create medical records
        if (currentUser.getRole() != Role.DOCTOR) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only doctors can create medical records"
            );
        }

        // Find the logged-in doctor
        Doctor doctor = entityFinderService.findDoctorByEmail(currentUser.getEmail());

        // Find patient using patientId from request
        Patient patient = entityFinderService.findPatientById(request.getPatientId());

        MedicalRecord record = new MedicalRecord();
        record.setPatient(patient);
        record.setDoctor(doctor);

        // Appointment is optional
        if (request.getAppointmentId() != null) {

            // Find appointment using appointmentId from request
            Appointment appointment = entityFinderService.findAppointmentById(
                    request.getAppointmentId()
            );

            // Appointment must belong to the same patient and doctor
            if (!appointment.getPatient().getId().equals(patient.getId())
                    || !appointment.getDoctor().getId().equals(doctor.getId())) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Appointment does not belong to this patient and doctor"
                );
            }

            // Appointment must be completed
            if (appointment.getStatus() != AppointmentStatus.COMPLETED) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Medical records can only be linked to completed appointments"
                );
            }

            record.setAppointment(appointment);
        }

        record.setDiagnosis(request.getDiagnosis());
        record.setSymptoms(request.getSymptoms());
        record.setTreatment(request.getTreatment());
        record.setNotes(request.getNotes());

        MedicalRecord savedRecord = medicalRecordRepository.save(record);

        return convertToResponse(savedRecord);
    }

    // Get All Records According to user role
    @Transactional(readOnly = true)
    public List<MedicalRecordResponse>getAllRecords(){
        User currentUser = getCurrentUser();

        switch (currentUser.getRole()){

            case ADMIN ->
            {
                return medicalRecordRepository.findAll()
                        .stream().map(this::convertToResponse)
                        .toList();
            }

            case DOCTOR -> {
                Doctor doctor = entityFinderService.findDoctorByEmail(currentUser.getEmail());
                return medicalRecordRepository.findByDoctorIdOrderByCreatedAtDesc(doctor.getId())
                        .stream().map(this::convertToResponse).toList();
            }

            case PATIENT -> {
                Patient patient = entityFinderService.findPatientByEmail(currentUser.getEmail());
                return medicalRecordRepository
                        .findByPatientIdOrderByCreatedAtDesc(patient.getId())
                        .stream().map(this::convertToResponse).toList();
            }

            default -> throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You are not allowed to access medical records"
            );

        }
    }

    // Get record by ID
    @Transactional(readOnly = true)
    public MedicalRecordResponse getMedicalRecordById(Long id){
        MedicalRecord record = findRecord(id);
        checkRecordAccess(record);
        return convertToResponse(record);
    }

    // Get records of a patient
    @Transactional(readOnly = true)
    public List<MedicalRecordResponse>getRecordsByPatientId(Long patientId){
        User currentUser = getCurrentUser();
        if(currentUser.getRole()==Role.PATIENT){
          Patient currentPatient = entityFinderService.findPatientByEmail(currentUser.getEmail());
          if(!currentPatient.getId().equals(patientId)){
              throw new ResponseStatusException(
                      HttpStatus.FORBIDDEN,
                      "You cannot access another patient's medical records"
              );
          }

          return medicalRecordRepository.findByPatientIdOrderByCreatedAtDesc(patientId)
                  .stream().map(this::convertToResponse).toList();

        }

        // Doctor can see records they created for this patient
        if(currentUser.getRole()==Role.DOCTOR){
            Doctor doctor = entityFinderService.findDoctorByEmail(currentUser.getEmail());

            return medicalRecordRepository.findByPatientIdAndDoctorIdOrderByCreatedAtDesc(
                    patientId,doctor.getId())
                    .stream().map(this::convertToResponse).toList();
        }

        // Admin can see all records for the patient
        if(currentUser.getRole()==Role.ADMIN){
            return medicalRecordRepository.findByPatientIdOrderByCreatedAtDesc(patientId)
                    .stream().map(this::convertToResponse).toList();
        }

        throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "Access denied"
        );
    }


    // Update medical record
    public MedicalRecordResponse updateMedicalRecord(Long id,MedicalRecordRequest request){
        MedicalRecord record = findRecord(id);
        User currentUser = getCurrentUser();

        // Only the doctor who created the record can update it
        if(currentUser.getRole()!=Role.DOCTOR || !record.getDoctor().getUser().getEmail().equals(currentUser.getEmail())){
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only the doctor who created this record can update it"
            );
        }

        // We do not change the original doctor or patient
        if(!record.getPatient().getId().equals(request.getPatientId())){
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Patient cannot be changed during record update"
            );
        }

        // Appointment can be changed or removed
        if(request.getAppointmentId()==null){
            record.setAppointment(null);
        }else{
            Appointment appointment = entityFinderService.findAppointmentById(request.getAppointmentId());
            if(!appointment.getPatient().getId().equals(record.getPatient().getId()) || !appointment.getDoctor().getUser().getId().equals(record.getDoctor().getId())){
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Appointment does not belongs to this patient and doctor"
                );
            }

            if(appointment.getStatus()!=AppointmentStatus.COMPLETED){
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Only completed appointments can be linked"
                );
            }

            record.setAppointment(appointment);
        }

        record.setDiagnosis(request.getDiagnosis());
        record.setSymptoms(request.getSymptoms());
        record.setTreatment(request.getTreatment());
        record.setNotes(request.getNotes());

        MedicalRecord updatedRecord = medicalRecordRepository.save(record);

        return convertToResponse(updatedRecord);
    }

    // Get authenticate user
    private User getCurrentUser(){
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

        String email = authentication.getName();

        return userRepository.findByEmail(email)
                .orElseThrow(()->new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Authenticated user not found"
                ));
    }


    // Find Record
    private MedicalRecord findRecord(Long id){
        return entityFinderService.findMedicalRecordById(id);
    }

    // Check access to a particular record
    private void checkRecordAccess(MedicalRecord record){
        User currentUser = getCurrentUser();
        // Admin has full access
        if(currentUser.getRole()==Role.ADMIN){
            return;
        }
        // Doctor can access records they created
        if(currentUser.getRole()==Role.DOCTOR && record.getDoctor().getUser().getEmail().equals(currentUser.getEmail())){
            return;
        }
        // Patient can access their own records
        if(currentUser.getRole()==Role.PATIENT && record.getPatient().getUser().getEmail().equals(currentUser.getEmail())){
            return;
        }

        throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "You are not allowed to access this medical record"
        );
    }

    // Entity to DTO conversion
    private MedicalRecordResponse convertToResponse(MedicalRecord record){
        MedicalRecordResponse response = new MedicalRecordResponse();

        response.setId(record.getId());

        response.setPatientId(record.getPatient().getId());
        response.setPatientName(record.getPatient().getUser().getFullName());
        response.setPatientEmail(record.getPatient().getUser().getEmail());

        response.setDoctorId(record.getDoctor().getId());
        response.setDoctorName(record.getDoctor().getUser().getFullName());
        response.setDoctorEmail(record.getDoctor().getUser().getEmail());
        response.setSpecialization(record.getDoctor().getSpecialization());

        if(record.getAppointment()!=null){
            response.setAppointmentId(record.getAppointment().getId());
        }

        response.setDiagnosis(record.getDiagnosis());
        response.setSymptoms(record.getSymptoms());
        response.setTreatment(record.getTreatment());
        response.setNotes(record.getNotes());

        response.setCreateAt(record.getCreatedAt());
        response.setUpdateAt(record.getUpdatedAt());

        return response;
    }

}
