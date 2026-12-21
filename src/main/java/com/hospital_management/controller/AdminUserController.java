package com.hospital_management.controller;

import com.hospital_management.dto.admin.AdminCreateUserRequest;
import com.hospital_management.dto.admin.AdminUserResponse;
import com.hospital_management.entity.enums.Role;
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

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AdminUserResponse createUser(
            @Valid @RequestBody AdminCreateUserRequest request) {
        return adminUserService.createUser(request);
    }

    @GetMapping
    public List<AdminUserResponse> getAllUsers() {
        return adminUserService.getAllUsers();
    }

    @GetMapping("/{id}")
    public AdminUserResponse getUserById(@PathVariable Long id) {
        return adminUserService.getUserById(id);
    }

    @PatchMapping("/{id}/status")
    public AdminUserResponse updateStatus(
            @PathVariable Long id,
            @RequestParam boolean active) {
        return adminUserService.updateUserStatus(id, active);
    }

    @PatchMapping("/{id}/role")
    public AdminUserResponse changeUserRole(
            @PathVariable Long id,
            @RequestParam Role role) {
        return adminUserService.changeUserRole(id, role);
    }


}
