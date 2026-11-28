package com.hospital_management.dto.admin;

import com.hospital_management.entity.enums.Role;
import lombok.Data;
import lombok.RequiredArgsConstructor;

@Data
@RequiredArgsConstructor
public class AdminUserResponse {

    private Long id;
    private String  fullName;
    private String email;
    private Role role;
    private boolean active;

}
