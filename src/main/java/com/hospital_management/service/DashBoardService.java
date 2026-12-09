package com.hospital_management.service;

import com.hospital_management.dto.dashboard.AdminDashboardResponse;
import com.hospital_management.dto.dashboard.DoctorDashboardResponse;
import com.hospital_management.dto.dashboard.PatientDashboardResponse;
import com.hospital_management.dto.dashboard.ReceptionistDashboardResponse;
import com.hospital_management.entity.enums.AppointmentStatus;
import com.hospital_management.entity.enums.Role;
import com.hospital_management.entitys.Appointment;
import com.hospital_management.entitys.Doctor;
import com.hospital_management.entitys.Patient;
import com.hospital_management.entitys.User;
import com.hospital_management.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;


import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class DashBoardService {

    private final PatientRepository patientRepository;
    private final DoctorRepository doctorRepository;
    private final AppointmentRepository appointmentRepository;
    private final DepartmentRepository departmentRepository;
    private final MedicalRecordRepository medicalRecordRepository;
    private final PrescriptionRepository prescriptionRepository;
    private final EntityFinderService entityFinderService;

    private User getCurrentUser(){
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();


        String email = authentication.getName();

        return entityFinderService.findUserByEmail(email);
    }

    // Admin dashboard
    public AdminDashboardResponse getAdminDashboard(){

        User user = getCurrentUser();
        if(user.getRole()!= Role.ADMIN){
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }

        LocalDate today = LocalDate.now();

        long todayAppointments = appointmentRepository.findAll()
                .stream().filter(a->a.getAppointmentDateTime().toLocalDate().equals(today)).count();

        return new AdminDashboardResponse(
                patientRepository.count(),
                doctorRepository.count(),
                appointmentRepository.count(),
                departmentRepository.count(),
                todayAppointments
        );

    }


    // Doctor dashboard
    public DoctorDashboardResponse getDoctorDashboard(){

        User user = getCurrentUser();

        if(user.getRole()!=Role.DOCTOR){
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }
        Doctor doctor = entityFinderService.findDoctorByEmail(user.getEmail());
        List<Appointment>appointments = appointmentRepository.findAll().stream().filter(a->a.getDoctor().getId().equals(doctor.getId())).toList();

        LocalDate today = LocalDate.now();
        LocalDateTime now = LocalDateTime.now();

        long todayCount = appointments.stream().filter(a->a.getAppointmentDateTime().toLocalDate().equals(today)).count();
        long upcomingCount = appointments.stream().filter(a->a.getAppointmentDateTime().isAfter(now)).filter(a->a.getStatus()!= AppointmentStatus.CANCELLED).count();
        long completedCount = appointments.stream().filter(a -> a.getStatus() == AppointmentStatus.COMPLETED).count();
        long patientCount = appointments.stream().map(a -> a.getPatient().getId()).distinct().count();

        return new DoctorDashboardResponse(
                patientCount,
                appointments.size(),
                todayCount,
                upcomingCount,
                completedCount
        );

    }


    // Patient dashboard
    public PatientDashboardResponse getPatientDashboard(){
        User user = getCurrentUser();
        if(user.getRole()!=Role.PATIENT){
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }

        Patient patient = entityFinderService.findPatientByEmail(user.getEmail());
        List<Appointment>appointments = appointmentRepository.findAll().stream().filter(a->a.getPatient().getId().equals(patient.getId())).toList();

        LocalDateTime now = LocalDateTime.now();
        long upcomingCount = appointments.stream()
                .filter(a -> a.getAppointmentDateTime().isAfter(now))
                .filter(a -> a.getStatus() != AppointmentStatus.CANCELLED)
                .count();

        long completedCount = appointments.stream()
                .filter(a -> a.getStatus() == AppointmentStatus.COMPLETED)
                .count();

        long medicalRecordCount = medicalRecordRepository.findAll()
                .stream()
                .filter(m -> m.getPatient().getId().equals(patient.getId()))
                .count();

        long prescriptionCount = prescriptionRepository.findAll()
                .stream()
                .filter(p -> p.getPatient().getId().equals(patient.getId()))
                .count();

        return new PatientDashboardResponse(
                appointments.size(),
                upcomingCount,
                completedCount,
                medicalRecordCount,
                prescriptionCount
        );
    }

    public ReceptionistDashboardResponse getReceptionistDashboard(){
        User user = getCurrentUser();

        if(user.getRole()!=Role.RECEPTIONIST){
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }
        LocalDate today = LocalDate.now();
        LocalDateTime startOfDay = today.atStartOfDay();
        LocalDateTime startOfTomorrow = today.plusDays(1).atStartOfDay();

        long todayAppointments = appointmentRepository.countByAppointmentDateTimeGreaterThanEqualAndAppointmentDateTimeLessThan(startOfDay,startOfTomorrow);

        return new ReceptionistDashboardResponse(
                patientRepository.count(),
                doctorRepository.count(),
                appointmentRepository.count(),
                departmentRepository.count(),
                todayAppointments
        );
    }

}
