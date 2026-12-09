package com.hospital_management.service;

import com.hospital_management.dto.billing.BillingRequest;
import com.hospital_management.dto.billing.BillingResponse;
import com.hospital_management.dto.billing.PaymentRequest;
import com.hospital_management.dto.billing.PaymentResponse;
import com.hospital_management.entity.enums.AppointmentStatus;
import com.hospital_management.entity.enums.BillingStatus;
import com.hospital_management.entitys.Appointment;
import com.hospital_management.entitys.Billing;
import com.hospital_management.entitys.Patient;
import com.hospital_management.entitys.Payment;
import com.hospital_management.repository.BillingRepository;
import com.hospital_management.repository.PaymentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.List;

@Service
@RequiredArgsConstructor
public class BillingService {

    private final BillingRepository billingRepository;
    private final PaymentRepository paymentRepository;
    private final EntityFinderService entityFinderService;

    @Transactional
    public BillingResponse createBilling(BillingRequest request){
        Patient patient = entityFinderService.findPatientById(request.getPatientId());
        Appointment appointment = null;

        if(request.getAppointmentId()!=null){
            appointment = entityFinderService.findAppointmentById(request.getAppointmentId());
            if(!appointment.getPatient().getId().equals(patient.getId())){
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Appointment does not belongs to this patient"
                );
            }

            if(appointment.getStatus()!= AppointmentStatus.COMPLETED){
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Billing can only be created for completed appointments"
                );
            }

            if(billingRepository.existsByAppointment_Id(appointment.getId())){
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "An invoice already exists for this appointment"
                );
            }
        }

        Billing billing = new Billing();

        billing.setPatient(patient);
        billing.setAppointment(appointment);
        billing.setTotalAmount(request.getTotalAmount());
        billing.setPaidAmount(BigDecimal.ZERO);
        billing.setDueAmount(request.getTotalAmount());
        billing.setDescription(request.getDescription());
        billing.setStatus(BillingStatus.PENDING);

        return convertToResponse(billingRepository.save(billing));
    }

    // get all bills
    public List<BillingResponse>getAllBillings(){
        return billingRepository.findAllByOrderByCreatedAtDesc()
                .stream().map(this::convertToResponse).toList();
    }

    // get bill by patient email
    public List<BillingResponse>getPatientBillings(String email){
        return billingRepository.findByPatient_User_EmailOrderByCreatedAtDesc(email)
                .stream().map(this::convertToResponse).toList();
    }

    public BillingResponse getBillingById(Long id,String email,boolean staff){
        Billing billing;

        if(staff){
            billing = entityFinderService.findBillingById(id);
        }else{
            billing = billingRepository.findByIdAndPatient_User_Email(id,email)
                    .orElseThrow(()->new ResponseStatusException(
                            HttpStatus.NOT_FOUND,"Billing not found"
                    ));
        }
        return convertToResponse(billing);
    }

    // Record billing
    @Transactional
    public BillingResponse recordPayment(Long billingId, PaymentRequest request){
        Billing billing = entityFinderService.findBillingById(billingId);

        if(billing.getStatus()==BillingStatus.CANCELLED){
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,"Cannot pay a cancelled invoice"
            );
        }
        if(request.getAmount().compareTo(billing.getDueAmount())>0){
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Payment amount cannot exceed the outstanding balance"
            );
        }

        Payment payment = new Payment();
        payment.setBilling(billing);
        payment.setAmount(request.getAmount());
        payment.setPaymentMethod(request.getPaymentMethod());
        payment.setTransactionReference(request.getTransactionReference());
        paymentRepository.save(payment);

        BigDecimal newPaidAmount = billing.getPaidAmount().add(request.getAmount());
        BigDecimal newDueAmount = billing.getTotalAmount().subtract(newPaidAmount);
        billing.setPaidAmount(newPaidAmount);
        billing.setDueAmount(newDueAmount);

        if(newDueAmount.compareTo(BigDecimal.ZERO)==0){
            billing.setStatus(BillingStatus.PAID);
        }else{
            billing.setStatus(BillingStatus.PARTIAL);
        }

        return convertToResponse(billingRepository.save(billing));
    }


    @Transactional
    public BillingResponse cancelBilling(Long billingId){
        Billing billing = entityFinderService.findBillingById(billingId);

        if(billing.getPaidAmount().compareTo(BigDecimal.ZERO)>0){
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Cannot cancel an invoice with recorded payments"
            );
        }
        billing.setStatus(BillingStatus.CANCELLED);

        return convertToResponse(billingRepository.save(billing));
    }


    // Entity to dto conversion
    private BillingResponse convertToResponse(Billing billing){
        BillingResponse response = new BillingResponse();

        response.setId(billing.getId());
        response.setPatientId(billing.getPatient().getId());
        response.setPatientName(billing.getPatient().getUser().getFullName());
        response.setPatientEmail(billing.getPatient().getUser().getEmail());
        response.setAppointmentId(billing.getAppointment()!=null?billing.getAppointment().getId():null);
        response.setTotalAmount(billing.getTotalAmount());
        response.setPaidAmount(billing.getPaidAmount());
        response.setDueAmount(billing.getDueAmount());
        response.setDescription(billing.getDescription());
        response.setStatus(billing.getStatus());
        response.setCreatedAt(billing.getCreatedAt());

        List<PaymentResponse> payments = paymentRepository.findByBilling_IdOrderByPaymentDateDesc(
                billing.getId()
        ).stream().map(payment -> {
            PaymentResponse paymentResponse = new PaymentResponse();

            paymentResponse.setId(payment.getId());
            paymentResponse.setAmount(payment.getAmount());
            paymentResponse.setPaymentMethod(payment.getPaymentMethod());
            paymentResponse.setPaymentDate(payment.getPaymentDate());
            paymentResponse.setTransactionReferences(payment.getTransactionReference());

            return paymentResponse;
        }).toList();

        response.setPayments(payments);

        return response;
    }



}
