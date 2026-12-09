export type Role = 'ADMIN' | 'DOCTOR' | 'PATIENT' | 'RECEPTIONIST'

export type Gender = 'MALE' | 'FEMALE' | 'OTHER'

export type AppointmentStatus = 'SCHEDULED' | 'COMPLETED' | 'CANCELLED'

export interface AuthUser {
  email: string
  role: Role
  authorities: string[]
}

export interface RegisterRequest {
  fullName: string
  email: string
  password: string
}

export interface RegisterResponse {
  message: string
  id: number
  fullName: string
  email: string
  role: Role
}

export interface AdminUserResponse {
  id: number
  fullName: string
  email: string
  role: Role
  active: boolean
}

export interface AdminCreateUserRequest {
  fullName: string
  email: string
  password: string
  role: Role
}

export interface AdminResetPasswordRequest {
  newPassword: string
}

export interface DepartmentResponse {
  id: number
  name: string
  description: string | null
}

export interface DepartmentRequest {
  name: string
  description: string
}

export interface DoctorResponse {
  id: number
  userId: number
  fullName: string
  email: string
  departmentId: number
  departmentName: string
  specialization: string
  licenseNumber: string
  consultationFee: number
}

export interface DoctorRequest {
  email: string
  departmentId: number
  specialization: string
  licenseNumber: string
  consultationFee: number
}

export interface PatientResponse {
  id: number
  userId: number
  fullName: string
  email: string
  phone: string | null
  dateOfBirth: string | null
  gender: Gender
  address: string | null
  bloodGroup: string | null
}

export interface PatientRequest {
  email: string
  phone: string
  dateOfBirth: string
  gender: Gender
  address: string
  bloodGroup: string
}

export interface AppointmentResponse {
  id: number
  patientId: number
  patientName: string
  patientEmail: string
  doctorId: number
  doctorName: string
  departmentName: string
  appointmentDateTime: string
  endDateTime: string
  reason: string
  status: AppointmentStatus
}

export interface AppointmentRequest {
  patientId: number
  doctorId: number
  appointmentDateTime: string
  reason: string
}

export interface MedicalRecordResponse {
  id: number
  patientId: number
  patientName: string
  patientEmail: string
  doctorId: number
  doctorName: string
  doctorEmail: string
  specialization: string
  appointmentId: number | null
  diagnosis: string
  treatment: string | null
  symptoms: string | null
  notes: string | null
  createAt: string | null
  updateAt: string | null
}

export interface MedicalRecordRequest {
  patientId: number
  appointmentId: number | null
  diagnosis: string
  symptoms: string
  treatment: string
  notes: string
}

export interface PrescriptionItemRequest {
  medicineName: string
  dosage: string
  frequency: string
  duration: string
  instructions: string
}

export interface PrescriptionItemResponse {
  id: number
  medicineName: string
  dosage: string
  frequency: string
  duration: string
  instructions: string | null
}

export interface PrescriptionRequest {
  patientId: number
  appointmentId: number | null
  medicalRecordId: number | null
  notes: string
  items: PrescriptionItemRequest[]
}

export interface PrescriptionResponse {
  id: number
  patientId: number
  patientName: string
  doctorId: number
  doctorName: string
  appointmentId: number | null
  medicalRecordId: number | null
  prescribedAt: string
  notes: string | null
  items: PrescriptionItemResponse[]
}

export interface AdminDashboardResponse {
  totalPatients: number
  totalDoctors: number
  totalAppointments: number
  totalDepartments: number
  todayAppointments: number
}

export interface DoctorDashboardResponse {
  totalPatients: number
  totalAppointments: number
  todayAppointments: number
  upcomingAppointments: number
  completedAppointments: number
}

export interface PatientDashboardResponse {
  totalAppointments: number
  upcomingAppointments: number
  completedAppointments: number
  totalMedicalRecords: number
  totalPrescriptions: number
}

export interface ReceptionistDashboardResponse {
  totalPatients: number
  totalDoctors: number
  totalAppointments: number
  totalDepartments: number
  todayAppointments: number
}

export interface HealthResponse {
  status: string
  message: string
}

export type BillingStatus = 'PENDING' | 'PARTIAL' | 'PAID' | 'CANCELLED'

export type PaymentMethod =
  | 'CASH'
  | 'CARD'
  | 'BKASH'
  | 'NAGAD'
  | 'BANK_TRANSFER'

export interface BillingRequest {
  patientId: number
  appointmentId: number | null
  totalAmount: number
  description: string
}

export interface PaymentRequest {
  amount: number
  paymentMethod: PaymentMethod
  transactionReference: string | null
}

export interface PaymentResponse {
  id: number
  amount: number
  method: PaymentMethod
  transactionReference: string | null
  paymentDate: string
}

export interface BillingResponse {
  id: number
  patientId: number
  patientName: string
  patientEmail: string
  appointmentId: number | null
  totalAmount: number
  paidAmount: number
  dueAmount: number
  description: string | null
  status: BillingStatus
  createdAt: string
  payments: PaymentResponse[]
}