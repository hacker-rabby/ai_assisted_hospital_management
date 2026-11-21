package com.hospital_management.service;

import com.hospital_management.dto.department.DepartmentRequest;
import com.hospital_management.dto.department.DepartmentResponse;
import com.hospital_management.entitys.Department;
import com.hospital_management.repository.DepartmentRepository;
import com.hospital_management.repository.DoctorRepository;
import lombok.AllArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@AllArgsConstructor
public class DepartmentService {

    private final DepartmentRepository departmentRepository;
    private final DoctorRepository doctorRepository;

    // Create Department
    public DepartmentResponse createDepartment(DepartmentRequest request){

        if(departmentRepository.existsByNameIgnoreCase(request.getName().trim())){
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Department already exists"
            );
         }

            Department department = new Department();

            department.setName(request.getName().trim());
            department.setDescription(request.getDescription());

            Department saveDepartment = departmentRepository.save(department);

            return convertToResponse(saveDepartment);
    }

    // Get All Departments
    public List<DepartmentResponse> getAllDepartments(){
        return departmentRepository.findAll()
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    // Get Department By ID
    public DepartmentResponse getDepartmentById(Long id){
        Department department = departmentRepository.findById(id)
                .orElseThrow(()->new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Department not found"
                ));
        return convertToResponse(department);
    }

    // Update Department
    public DepartmentResponse updateDepartment(Long id,DepartmentRequest request){
        Department department = departmentRepository.findById(id).orElseThrow(
                ()->new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Department not found"
                )
        );

        boolean duplicateName = departmentRepository.existsByNameIgnoreCase(request.getName().trim());

        if(duplicateName && !department.getName().equalsIgnoreCase(request.getName().trim())){
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Another department already uses this name"
            );
        }

        department.setName(request.getName().trim());
        department.setDescription(request.getDescription());

        Department updateDepartment = departmentRepository.save(department);

        return convertToResponse(updateDepartment);
    }

    // Delete Department
    public void deleteDepartment(Long id){

        Department department = departmentRepository.findById(id)
                .orElseThrow(()->new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Department not found"
                ));

        // Prevent deletion if doctors belong to this department
        if(doctorRepository.existsByDepartmentId(id)){
           throw new ResponseStatusException(
                   HttpStatus.CONFLICT,
                   "Cannot delete department because doctors are assigned to it"
           );
        }

        departmentRepository.delete(department);
    }

    // Entity to DTO conversion
    private DepartmentResponse convertToResponse(Department department) {
        DepartmentResponse response = new DepartmentResponse();

        response.setId(department.getId());
        response.setName(department.getName());
        response.setDescription(department.getDescription());

        return response;

    }

}
