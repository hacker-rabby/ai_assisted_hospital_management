package com.hospital_management.controller;

import com.hospital_management.dto.billing.BillingRequest;
import com.hospital_management.dto.billing.BillingResponse;
import com.hospital_management.dto.billing.PaymentRequest;
import com.hospital_management.service.BillingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/billings")
@RequiredArgsConstructor
public class BillingController {

    private final BillingService billingService;

    // Admin and receptionist can create invoice
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN', 'RECEPTIONIST')")
    public BillingResponse createBilling(@Valid @RequestBody BillingRequest request){
        return billingService.createBilling(request);
    }

     // Get invoice details by ID
    // Admin and receptionist can view any invoice.
    // Patient can view only their own invoice.
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'RECEPTIONIST', 'PATIENT')")
    public BillingResponse getBillingById(
            @PathVariable Long id,
            Authentication authentication
    ) {
        boolean staff = authentication.getAuthorities().stream()
                .anyMatch(authority ->
                        authority.getAuthority().equals("ROLE_ADMIN") ||
                                authority.getAuthority().equals("ROLE_RECEPTIONIST")
                );

        return billingService.getBillingById(
                id,
                authentication.getName(),
                staff
        );
    }

    // Admin and receptionist can view all invoice
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'RECEPTIONIST')")
    public List<BillingResponse> getAllBillings(){
        return billingService.getAllBillings();
    }

    // Patient can view only their invoices
    @GetMapping("/my")
    @PreAuthorize("hasRole('PATIENT')")
    public List<BillingResponse>getMyBillings(Authentication authentication){
        return billingService.getPatientBillings(authentication.getName());
    }

    // Admin and receptionist can record payments
    @PostMapping("/{id}/payments")
    @PreAuthorize("hasAnyRole('ADMIN','RECEPTIONIST')")
    public BillingResponse recordPayment(@PathVariable Long id, @Valid @RequestBody PaymentRequest request){
        return billingService.recordPayment(id,request);
    }

    // Admin can cancel an unpaid invoice
    @PutMapping("/{id}/cancel")
    @PreAuthorize("hasRole('ADMIN')")
    public BillingResponse cancelBilling(@PathVariable Long id){
        return billingService.cancelBilling(id);
    }

}
