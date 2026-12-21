package com.hospital_management.service;

import com.hospital_management.dto.admin.AdminCreateUserRequest;
import com.hospital_management.dto.admin.AdminResetPasswordRequest;
import com.hospital_management.dto.admin.AdminUserResponse;
import com.hospital_management.entity.enums.Role;
import com.hospital_management.entitys.User;
import com.hospital_management.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class AdminUserService {

 private final UserRepository userRepository;
 private final PasswordEncoder passwordEncoder;

 // Create User
    public AdminUserResponse createUser(AdminCreateUserRequest request){

        if(userRepository.existsByEmail(request.getEmail())){
            throw new IllegalArgumentException("Email already exists");
        }

        User user = new User();

        user.setFullName(request.getFullName());
        user.setEmail(request.getEmail());
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setRole(request.getRole());
        user.setActive(true);

        User saveUser = userRepository.save(user);

        return convertToResponse(saveUser);

    }

    // Get All Users
    public List<AdminUserResponse> getAllUsers(){
        return userRepository.findAll()
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    // Get User By ID
    public AdminUserResponse getUserById(Long id){
        User user = findeUser(id);
        return convertToResponse(user);
    }

    // Reset Password
    public AdminUserResponse resetPassword(Long id, AdminResetPasswordRequest resetPasswordRequest){
        User user = findeUser(id);

        user.setPasswordHash(passwordEncoder.encode(resetPasswordRequest.getNewPassword()));

        User updateUser = userRepository.save(user);
        return convertToResponse(updateUser);
    }

    // Activate / Deactivate User
    @Transactional
    public AdminUserResponse updateUserStatus(Long id,boolean active){
        User user = findeUser(id);
        // Prevent deactivating the last active admin
        if(!active && user.getRole()== Role.ADMIN && user.isActive()){
            long activeAdminCount = userRepository.findAll()
                    .stream()
                    .filter(u->u.getRole()==Role.ADMIN && u.isActive())
                    .count();

            if(activeAdminCount<=1){
                throw new IllegalArgumentException(
                        "Cannot deactivate the last active administrator"
                );
            }
        }

        user.setActive(active);

        User updateUser = userRepository.save(user);
        return convertToResponse(updateUser);
    }



    @Transactional
    public AdminUserResponse changeUserRole(Long id, Role newRole) {
        User user = findeUser(id);

        if (newRole == null) {
            throw new IllegalArgumentException("Role is required");
        }

        if (user.getRole() == newRole) {
            return convertToResponse(user);
        }

        if (user.getRole() == Role.ADMIN
                && user.isActive()
                && newRole != Role.ADMIN) {

            long activeAdminCount = userRepository.findAll().stream()
                    .filter(u -> u.getRole() == Role.ADMIN && u.isActive())
                    .count();

            if (activeAdminCount <= 1) {
                throw new IllegalArgumentException(
                        "Cannot change the role of the last active administrator");
            }
        }

        user.setRole(newRole);

        return convertToResponse(userRepository.save(user));
    }



    // Find User
    private User findeUser(Long id){
        return userRepository.findById(id)
                .orElseThrow(()->new IllegalArgumentException(
                        "User not found with ID: "+id
                ));
    }

  // Convert Entity to DTO
  private AdminUserResponse convertToResponse(User user){
        AdminUserResponse response = new AdminUserResponse();
        response.setId(user.getId());
        response.setFullName(user.getFullName());
        response.setEmail(user.getEmail());
        response.setRole(user.getRole());
        response.setActive(user.isActive());

        return response;
  }

}
