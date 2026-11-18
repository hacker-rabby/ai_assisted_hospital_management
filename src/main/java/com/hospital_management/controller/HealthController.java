package com.hospital_management.controller;

import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api")
@CrossOrigin("http://localhost:5173")
public class HealthController {

    @GetMapping("/health")
    public Map<String,String>checkHealth(){
        return Map.of(
                "status","up",
                "message","Hospital Management API is running"
        );
    }
}
