package com.hospital_management.repository;


import com.hospital_management.entity.enums.AppointmentStatus;
import com.hospital_management.entitys.Appointment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface AppointmentRepository extends JpaRepository<Appointment,Long> {
    // Check doctor's overlapping appointments
     @Query("""
             select case when count(a)>0 then true else false end
             from Appointment a
             where a.doctor.id = :doctorId
                and a.status <> :cancelledStatus
                and a.appointmentDateTime < :endTime
                and a.appointmentDateTime > :startTime                                                                               
              """)

    boolean existsDoctorAppointmentOverlap(
             @Param("doctorId") Long doctorId,
             @Param("startTime")LocalDateTime startTime,
             @Param("endTime") LocalDateTime endTime,
             @Param("cancelledStatus")AppointmentStatus cancelledStatus
             );

     // Check patient's overlapping appointments
      @Query("""
         select count(a) > 0
         from Appointment a
         where a.patient.id = :patientId
            and a.status <> :cancelledStatus
            and a.appointmentDateTime < :endTime
            and a.appointmentDateTime > :startTime                           
      """)

    boolean existsPatientAppointmentOverlap(
         @Param("patientId") Long patientId,
         @Param("startTime") LocalDateTime startTime,
         @Param("endTime") LocalDateTime endTime,
         @Param("cancelledStatus") AppointmentStatus cancelledStatus
      );


      // Get appointments for a patient
      List<Appointment>findByPatientIdOrderByAppointmentDateTimeAsc(Long patientId);

      // Get Appointment for a doctor
       List<Appointment>findByDoctorIdOrderByAppointmentDateTimeAsc(Long doctorId);

      // Get Appointment by status
      List<Appointment>findByStatusOrderByAppointmentDateTimeAsc(AppointmentStatus status);

     long countByAppointmentDateTimeGreaterThanEqualAndAppointmentDateTimeLessThan(
            LocalDateTime start,
            LocalDateTime end
     );

}