package com.hospital_management.service;

import com.hospital_management.dto.appointment.AppointmentRequest;
import com.hospital_management.dto.appointment.AppointmentResponse;
import com.hospital_management.entity.enums.AppointmentStatus;
import com.hospital_management.entity.enums.Role;
import com.hospital_management.entitys.Appointment;
import com.hospital_management.entitys.Doctor;
import com.hospital_management.entitys.Patient;
import com.hospital_management.entitys.User;
import com.hospital_management.repository.AppointmentRepository;
import com.hospital_management.repository.DoctorRepository;
import com.hospital_management.repository.PatientRepository;
import com.hospital_management.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.parameters.P;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AppointmentService {

    private static final int APPOINTMENT_DURATION_MINUTES = 30;
    private final AppointmentRepository appointmentRepository;
    private final UserRepository userRepository;
    private final EntityFinderService entityFinderService;

    // Create Appointment
    @Transactional
    public AppointmentResponse createAppointment(AppointmentRequest request,String currentUserEmail){

        User currentUser = getCurrentUser(currentUserEmail);

        // Find patient
        Patient patient = entityFinderService.findPatientById(request.getPatientId());

        // Find doctor
        Doctor doctor = entityFinderService.findDoctorById(request.getDoctorId());

        // Check if accounts are active
        if(!patient.getUser().isActive()){
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Patient account is inactive"
            );
        }

        if(!doctor.getUser().isActive()){
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Doctor account is inactive"
            );
        }

        // Patients can only book for themselves
        if(currentUser.getRole()==Role.PATIENT &&
        !patient.getUser().getEmail().equalsIgnoreCase(currentUserEmail)){
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You can only book appointments for yourself"
            );
        }

        // Doctors cannot book appointments for patients through this API
        if(currentUser.getRole() == Role.DOCTOR){
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Doctors cannot book appointments through this endpoint"
            );
        }

        // Validate appointment time
        LocalDateTime appointmentTime = request.getAppointmentDateTime();

        if(!appointmentTime.isAfter(LocalDateTime.now())){
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Appointment must be in the future"
            );
        }

        LocalDateTime endTime = appointmentTime.plusMinutes(APPOINTMENT_DURATION_MINUTES);

        LocalDateTime overlapStartTime = appointmentTime.minusMinutes(APPOINTMENT_DURATION_MINUTES);

        // Doctor conflict check
        boolean doctorBusy = appointmentRepository
                .existsDoctorAppointmentOverlap(
                        doctor.getId(),
                        overlapStartTime,
                        endTime,
                        AppointmentStatus.CANCELLED
                );

        if(doctorBusy){
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Doctor already has an appointment during this time"
            );
        }

        // Patient conflict check
        boolean patientBusy = appointmentRepository
                .existsPatientAppointmentOverlap(
                        patient.getId(),
                        overlapStartTime,
                        endTime,
                        AppointmentStatus.CANCELLED
                );

        if(patientBusy){
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Patient already has an appointment during this time"
            );
        }

        // Create appointment
        Appointment appointment = new Appointment();

        appointment.setPatient(patient);
        appointment.setDoctor(doctor);
        appointment.setAppointmentDateTime(appointmentTime);
        appointment.setReason(request.getReason().trim());
        appointment.setStatus(AppointmentStatus.SCHEDULED);

        Appointment saveAppointment = appointmentRepository.save(appointment);
        return convertToResponse(saveAppointment);
    }


    // Get All Appointments
    public List<AppointmentResponse> getAllAppointments(String currentUserEmail){
        User currentUser = getCurrentUser(currentUserEmail);

        if(currentUser.getRole()== Role.ADMIN || currentUser.getRole()==Role.RECEPTIONIST){
            return appointmentRepository.findAll()
                    .stream()
                    .map(this::convertToResponse)
                    .toList();
        }

        if(currentUser.getRole() == Role.DOCTOR){
             Doctor doctor = entityFinderService.findDoctorByEmail(currentUser.getEmail());

             return appointmentRepository
                     .findByDoctorOrderByAppointmentDateTimeAsc(doctor.getId())
                     .stream()
                     .map(this::convertToResponse)
                     .toList();
        }

        if(currentUser.getRole() == Role.PATIENT){
            Patient patient = entityFinderService.findPatientByEmail(currentUser.getEmail());

            return appointmentRepository
                    .findByPatientIdOrderByAppointmentDateTimeAsc(patient.getId())
                    .stream()
                    .map(this::convertToResponse)
                    .toList();
        }

        throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "Access denied"
        );

    }

    // Get Appointment By ID
    public AppointmentResponse getAppointmentById(Long appointmentId,String currentUserEmail){
        User currentUser = getCurrentUser(currentUserEmail);

        Appointment appointment = entityFinderService.findAppointmentById(appointmentId);
        checkAppointmentAccess(appointment,currentUser);

        return convertToResponse(appointment);
    }

    // Update appointment status
    @Transactional
    public AppointmentResponse updateAppointmentStatus(Long appointmentId,AppointmentStatus newStatus,String currentUserEmail){
        User currentUser = getCurrentUser(currentUserEmail);

        Appointment appointment = entityFinderService.findAppointmentById(appointmentId);

        checkAppointmentAccess(appointment,currentUser);

        // Patients can only cancel their own scheduled appointments
        if(currentUser.getRole() == Role.PATIENT){
            if(newStatus != AppointmentStatus.CANCELLED){
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Patients can only cancel appointments"
                );
            }

            if(appointment.getStatus() != AppointmentStatus.SCHEDULED){
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Only scheduled appointments can be cancelled"
                );
            }
        }

        // Doctors can only mark their own appointments completed
        if(currentUser.getRole() == Role.DOCTOR){
            if(newStatus != AppointmentStatus.COMPLETED){
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Doctors can only mark appointments as completed"
                );
            }

            if(appointment.getStatus() != AppointmentStatus.SCHEDULED){
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Only scheduled appointments can be completed"
                );
            }
        }


        // Admin/receptionist can cancel or complete scheduled appointments
        if(currentUser.getRole() == Role.ADMIN || currentUser.getRole() == Role.RECEPTIONIST){
            if(appointment.getStatus() != AppointmentStatus.SCHEDULED){
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Only scheduled appointments can be updated"
                );
            }

            if(newStatus == AppointmentStatus.SCHEDULED){
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Appointment is already scheduled"
                );
            }
        }

        appointment.setStatus(newStatus);
        Appointment updateAppointment = appointmentRepository.save(appointment);
        return convertToResponse(updateAppointment);
    }


    // Delete appointment
    @Transactional
    public void deleteAppointment(Long appointmentId,String currentUserEmail){
        User currentUser = getCurrentUser(currentUserEmail);

        if(currentUser.getRole() != Role.ADMIN){
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only admin can delete appointments"
            );
        }

        Appointment appointment = entityFinderService.findAppointmentById(appointmentId);
        appointmentRepository.delete(appointment);
    }


    // Helper: Current User
    private User getCurrentUser(String email){
        return userRepository.findByEmail(email)
                .orElseThrow(()->new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "User not found"
                ));
    }

    // Helper: Access Check
    private void checkAppointmentAccess(Appointment appointment,User currentUser){
        Role role = currentUser.getRole();

        if(role == Role.ADMIN || role == Role.RECEPTIONIST){
            return;
        }

        if(role == Role.DOCTOR && appointment.getDoctor().getUser().getEmail().equalsIgnoreCase(currentUser.getEmail())){
            return;
        }

        if(role == Role.PATIENT && appointment.getPatient().getUser().getEmail().equalsIgnoreCase(currentUser.getEmail())){
            return;
        }

        throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "You do not have permission to access this appointment"
        );
    }

    // Helper: Entity to DTO
    private AppointmentResponse convertToResponse(Appointment appointment){
        AppointmentResponse response = new AppointmentResponse();

        response.setId(appointment.getId());

        response.setPatientId(appointment.getPatient().getId());
        response.setPatientName(appointment.getPatient().getUser().getFullName());
        response.setPatientEmail(appointment.getPatient().getUser().getEmail());

        response.setDoctorId(appointment.getDoctor().getId());
        response.setDoctorName(appointment.getDoctor().getUser().getFullName());
        response.setDepartmentName(appointment.getDoctor().getDepartment().getName());

        LocalDateTime startTime = appointment.getAppointmentDateTime();

        response.setAppointmentDateTime(startTime);
        response.setEndDateTime(startTime.plusMinutes(APPOINTMENT_DURATION_MINUTES));

        response.setReason(appointment.getReason());
        response.setStatus(appointment.getStatus());

        return response;
    }

}
