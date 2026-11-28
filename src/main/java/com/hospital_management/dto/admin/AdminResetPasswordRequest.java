package com.hospital_management.dto.admin;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;
import lombok.RequiredArgsConstructor;

@Data
@RequiredArgsConstructor
public class AdminResetPasswordRequest {

    @NotBlank(message = "New Password is required")
    @Size(min = 8,message = "Password must be at least 8 characters")
    private String newPassword;

}
