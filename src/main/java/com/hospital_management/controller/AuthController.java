package com.hospital_management.controller;

import com.hospital_management.dto.RegisterRequest;
import com.hospital_management.entitys.User;
import com.hospital_management.service.AuthService;
import jakarta.validation.Valid;
import lombok.AllArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@AllArgsConstructor
@RequestMapping("/api/auth")
@CrossOrigin(origins = "http://localhost:5173")
public class AuthController {

@Autowired
private final AuthService authService;

 @PostMapping("/register")
 @ResponseStatus(HttpStatus.CREATED)
 public Map<String,Object> register(@Valid @RequestBody RegisterRequest request){
     User user = authService.register(request);

     return Map.of(
       "message","Registration successful",
       "id",user.getId(),
       "fullName",user.getFullName(),
        "email",user.getEmail(),
        "role",user.getRole()
     );
 }

 @GetMapping("/me")
 public Map<String,Object>getCurrentUser(Authentication authentication){
     return Map.of(
             "email",authentication.getName(),
             "authorities",authentication.getAuthorities()
     );
 }

}
