package com.hospital_management.service;

import com.hospital_management.dto.doctor.DoctorRequest;
import com.hospital_management.dto.doctor.DoctorResponse;
import com.hospital_management.entity.enums.Role;
import com.hospital_management.entitys.Department;
import com.hospital_management.entitys.Doctor;
import com.hospital_management.entitys.User;
import com.hospital_management.repository.DepartmentRepository;
import com.hospital_management.repository.DoctorRepository;
import com.hospital_management.repository.UserRepository;
import lombok.AllArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import javax.print.Doc;
import java.util.List;

@Service
@AllArgsConstructor
public class DoctorService {

    private final DoctorRepository doctorRepository;
    private final DepartmentRepository departmentRepository;
    private final UserRepository userRepository;

    // Create Doctor
    public DoctorResponse createDoctor(DoctorRequest request){

        String email = request.getEmail().trim();
        String licenseNumber = request.getLicenseNumber();

        // Find user account
        User user = userRepository.findByEmail(email).orElseThrow(
                ()->new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User account not found"
                )
        );

        // Check user role
        if(user.getRole()!= Role.DOCTOR){
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "User must have DOCTOR role"
            );
        }

        // Check whether doctor profile already exists
        if(doctorRepository.existsByUserEmail(email)){
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Doctor profile already exists for this user"
            );
        }

        // Check license number
        if(doctorRepository.existsByLicenseNumber(licenseNumber)){
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "License number already exists"
            );
        }

        // Find Department
        Department department = departmentRepository.findById(request.getDepartmentId())
                .orElseThrow(()->new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Department not found"
                ));

        Doctor doctor = new Doctor();

        doctor.setUser(user);
        doctor.setDepartment(department);
        doctor.setSpecialization(request.getSpecialization().trim());
        doctor.setLicenseNumber(licenseNumber);
        doctor.setConsultationFee(request.getConsultationFee());

        Doctor saveDoctor = doctorRepository.save(doctor);

        return convertToResponse(saveDoctor);

    }

    // Get All Doctors
    public List<DoctorResponse>getAllDoctors(){
        return doctorRepository.findAll()
                .stream().map(this::convertToResponse)
                .toList();
    }

    // Get Doctor By ID
    public DoctorResponse getDoctorById(Long id){

        Doctor doctor = doctorRepository.findById(id)
                .orElseThrow(()->new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Doctor not found"
                ));

        return convertToResponse(doctor);
    }

    // Update Doctor
    public DoctorResponse updateDoctor(Long id,DoctorRequest request){

        Doctor doctor = doctorRepository.findById(id)
                .orElseThrow(()->new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Doctor not found"
                ));

        String email = request.getEmail().trim();
        String licenseNumber = request.getLicenseNumber();

        // Find User
        User user = userRepository.findByEmail(email)
                .orElseThrow(()->new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User account not found"
                ));

        if(user.getRole()!=Role.DOCTOR){
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "User must have DOCTOR role"
            );
        }

        // Check if user belongs to another doctor profile
        boolean profileExists = doctorRepository.existsByUserEmail(email);

        if(profileExists && !doctor.getUser().getEmail().equalsIgnoreCase(email)){
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This user already has another doctor profile"
            );
        }

        // Check duplicate license number
        boolean licenseExists = doctorRepository.existsByLicenseNumber(licenseNumber);

        if(licenseExists && !doctor.getLicenseNumber().equalsIgnoreCase(licenseNumber)){
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "License number already exists"
            );
        }

        // Find department
        Department department = departmentRepository.findById(
                request.getDepartmentId())
                .orElseThrow(()->new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Department not found"
                ));

        // Update
        doctor.setUser(user);
        doctor.setDepartment(department);
        doctor.setSpecialization(request.getSpecialization().trim());
        doctor.setLicenseNumber(licenseNumber);
        doctor.setConsultationFee(request.getConsultationFee());

        Doctor updateDoctor = doctorRepository.save(doctor);

        return convertToResponse(updateDoctor);
    }

    // Delete Doctor Profile
    public void deleteDoctor(Long id){

        Doctor doctor = doctorRepository.findById(id)
                .orElseThrow(()->new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Doctor not found"
                ));

        doctorRepository.delete(doctor);

    }

    // Entity to DTO conversion
    private DoctorResponse convertToResponse(Doctor doctor) {
        DoctorResponse response = new DoctorResponse();

        response.setId(doctor.getId());
        response.setEmail(doctor.getUser().getEmail());
        response.setFullName(doctor.getUser().getFullName());
        response.setUserId(doctor.getUser().getId());

        response.setDepartmentId(doctor.getDepartment().getId());
        response.setDepartmentName(doctor.getDepartment().getName());

        response.setSpecialization(doctor.getSpecialization());
        response.setLicenseNumber(doctor.getLicenseNumber());
        response.setConsultationFee(doctor.getConsultationFee());

        return response;
    }

}
