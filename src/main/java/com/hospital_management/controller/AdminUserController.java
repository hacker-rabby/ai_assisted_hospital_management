package com.hospital_management.controller;

import com.hospital_management.dto.admin.AdminCreateUserRequest;
import com.hospital_management.dto.admin.AdminResetPasswordRequest;
import com.hospital_management.dto.admin.AdminUserResponse;
import com.hospital_management.service.AdminUserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/admin/users")
@PreAuthorize("hasRole('ADMIN')")
public class AdminUserController {

    private final AdminUserService adminUserService;

    // Create user
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AdminUserResponse createUser(@Valid @RequestBody AdminCreateUserRequest request){
        return adminUserService.createUser(request);
    }

    // Get All Users
    @GetMapping
    public List<AdminUserResponse>getAllUser(){
        return adminUserService.getAllUsers();
    }

    // Get User By ID
    @GetMapping("/{id}")
    public AdminUserResponse getUserById(@PathVariable Long id){
        return adminUserService.getUserById(id);
    }

    // Reset Password
    @PatchMapping("/{id}/password")
    public AdminUserResponse resetPassword(@PathVariable Long id, @Valid @RequestBody AdminResetPasswordRequest request){
        return adminUserService.resetPassword(id,request);
    }

    // Activate / Deactivate
    @PatchMapping("/{id}/status")
    public AdminUserResponse updateStatus(@PathVariable Long id,@RequestParam boolean active){
        return adminUserService.updateUserStatus(id,active);
    }

    // Role changing


}
