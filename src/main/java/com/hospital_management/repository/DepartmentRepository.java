package com.hospital_management.repository;

import com.hospital_management.entitys.Department;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface DepartmentRepository extends JpaRepository<Department,Long> {

    boolean existsByNameIgnoreCase(String name);
}
