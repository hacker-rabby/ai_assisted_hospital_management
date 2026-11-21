package com.hospital_management.service;


import com.hospital_management.dto.patient.PatientRequest;
import com.hospital_management.dto.patient.PatientResponse;
import com.hospital_management.entity.enums.Role;
import com.hospital_management.entitys.Patient;
import com.hospital_management.entitys.User;
import com.hospital_management.repository.PatientRepository;
import com.hospital_management.repository.UserRepository;
import lombok.AllArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@AllArgsConstructor
@Transactional
public class PatientService {

    private final PatientRepository patientRepository;
    private final UserRepository userRepository;

    // Creating User
    public PatientResponse createPatient(PatientRequest request){

        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(()->new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User account not found. Register the user first."
                ));

        if(user.getRole()!= Role.PATIENT){
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "This account is not registered as a patient"
            );
        }

        if(patientRepository.existsByUserEmail(request.getEmail())){
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Patient profile already exists"
            );
        }

        Patient patient = new Patient();

        patient.setUser(user);
        patient.setPhone(request.getPhone());
        patient.setGender(request.getGender());
        patient.setDateOfBirth(request.getDateOfBirth());
        patient.setAddress(request.getAddress());
        patient.setBloodGroup(request.getBloodGroup());

        Patient savePatient = patientRepository.save(patient);

        return convertToResponse(savePatient);
    }


    // Get all patients
    @Transactional(readOnly = true)
    public List<PatientResponse>getAllPatients(){
        return patientRepository.findAll().stream().map(this::convertToResponse).toList();
    }

    // Get Patient by ID
    @Transactional(readOnly = true)
    public PatientResponse getPatientById(Long id){
        Patient patient = patientRepository.findById(id)
                .orElseThrow(()->new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Patient not found with ID: "+id
                ));

        return convertToResponse(patient);
    }

    // Update Patient
    public PatientResponse updatePatient(Long id, PatientRequest request){
        Patient patient = patientRepository.findById(id)
                .orElseThrow(()->new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Patient not found with ID:"+id
                ));
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(()->new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User account not found"
                ));

        if(user.getRole()!=Role.PATIENT){
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "This account is not registered as a patient"
            );
        }

        // Prevent assigning a different account that already has another patient profile
        if(!patient.getUser().getId().equals(user.getId()) && patientRepository.existsByUserEmail(request.getEmail())){
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This user already has a patient profile"
            );
        }

        patient.setUser(user);
        patient.setBloodGroup(request.getBloodGroup());
        patient.setAddress(request.getAddress());
        patient.setDateOfBirth(request.getDateOfBirth());
        patient.setGender(request.getGender());
        patient.setPhone(request.getPhone());

        Patient updatePatient = patientRepository.save(patient);

        return convertToResponse(updatePatient);


    }


    // Delete Patient
    public void deletePatient(Long id){
        Patient patient = patientRepository.findById(id)
                .orElseThrow(()->new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Patient not found with ID: "+id
                ));

        patientRepository.delete(patient);
    }

    // Entity to DTO conversion
    private PatientResponse convertToResponse(Patient patient) {
        PatientResponse response = new PatientResponse();

        response.setId(patient.getId());
        response.setEmail(patient.getUser().getEmail());
        response.setFullName(patient.getUser().getFullName());
        response.setAddress(patient.getAddress());
        response.setBloodGroup(patient.getBloodGroup());
        response.setDateOfBirth(patient.getDateOfBirth());
        response.setGender(patient.getGender());
        response.setPhone(patient.getPhone());
        response.setUserId(patient.getUser().getId());

        return response;
    }

}
