package com.hospital_management.dto.patient;

import com.hospital_management.entity.enums.Gender;
import lombok.Data;

import java.time.LocalDate;

@Data
public class PatientResponse {
    private Long id;
    private Long userId;
    private String fullName;
    private String email;
    private String phone;
    private LocalDate dateOfBirth;
    private Gender gender;
    private String address;
    private String bloodGroup;

    public PatientResponse(){

    }

}
