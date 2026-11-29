import type {
  AdminCreateUserRequest,
  AdminDashboardResponse,
  AdminResetPasswordRequest,
  AdminUserResponse,
  AppointmentRequest,
  AppointmentResponse,
  AppointmentStatus,
  DepartmentRequest,
  DepartmentResponse,
  DoctorDashboardResponse,
  DoctorRequest,
  DoctorResponse,
  MedicalRecordRequest,
  MedicalRecordResponse,
  PatientDashboardResponse,
  PatientRequest,
  PatientResponse,
  PrescriptionRequest,
  PrescriptionResponse,
  Role,
} from '@/types/hospital'

const PREVIEW_ROLE_KEY = 'wardline_preview_role'

export function getPreviewRole(): Role | null {
  const raw = sessionStorage.getItem(PREVIEW_ROLE_KEY)
  if (raw === 'ADMIN' || raw === 'DOCTOR' || raw === 'RECEPTIONIST' || raw === 'PATIENT') {
    return raw
  }
  return null
}

export function setPreviewRole(role: Role): void {
  sessionStorage.setItem(PREVIEW_ROLE_KEY, role)
}

export function clearPreviewRole(): void {
  sessionStorage.removeItem(PREVIEW_ROLE_KEY)
}

export const PREVIEW_EMAIL_BY_ROLE: Record<Role, string> = {
  ADMIN: 'admin@wardline.local',
  DOCTOR: 'dr.rahman@wardline.local',
  RECEPTIONIST: 'reception@wardline.local',
  PATIENT: 'amina.patient@wardline.local',
}

let nextId = 100

const departments: DepartmentResponse[] = [
  { id: 1, name: 'Cardiology', description: 'Cardiac diagnostics, ECG, and hypertension clinic' },
  { id: 2, name: 'Internal Medicine', description: 'General adult outpatient care and chronic disease management' },
  { id: 3, name: 'Pediatrics', description: 'Child and adolescent preventive and acute care' },
]

const users: AdminUserResponse[] = [
  { id: 1, fullName: 'Tariq Mahmud', email: 'admin@wardline.local', role: 'ADMIN', active: true },
  { id: 2, fullName: 'Dr. Nadia Rahman', email: 'dr.rahman@wardline.local', role: 'DOCTOR', active: true },
  { id: 3, fullName: 'Dr. Kamrul Hasan', email: 'dr.hasan@wardline.local', role: 'DOCTOR', active: true },
  { id: 4, fullName: 'Farzana Akter', email: 'reception@wardline.local', role: 'RECEPTIONIST', active: true },
  { id: 5, fullName: 'Amina Sultana', email: 'amina.patient@wardline.local', role: 'PATIENT', active: true },
  { id: 6, fullName: 'Rafiqul Islam', email: 'rafiq.patient@wardline.local', role: 'PATIENT', active: true },
]

const doctors: DoctorResponse[] = [
  {
    id: 1,
    userId: 2,
    fullName: 'Dr. Nadia Rahman',
    email: 'dr.rahman@wardline.local',
    departmentId: 1,
    departmentName: 'Cardiology',
    specialization: 'Clinical Cardiology',
    licenseNumber: 'BMDC-44812',
    consultationFee: 60,
  },
  {
    id: 2,
    userId: 3,
    fullName: 'Dr. Kamrul Hasan',
    email: 'dr.hasan@wardline.local',
    departmentId: 2,
    departmentName: 'Internal Medicine',
    specialization: 'Endocrinology & Diabetes',
    licenseNumber: 'BMDC-51209',
    consultationFee: 45,
  },
]

const patients: PatientResponse[] = [
  {
    id: 1,
    userId: 5,
    fullName: 'Amina Sultana',
    email: 'amina.patient@wardline.local',
    phone: '+880 1711-002341',
    dateOfBirth: '1991-04-12',
    gender: 'FEMALE',
    address: 'House 14, Road 6, Dhanmondi, Dhaka',
    bloodGroup: 'O+',
  },
  {
    id: 2,
    userId: 6,
    fullName: 'Rafiqul Islam',
    email: 'rafiq.patient@wardline.local',
    phone: '+880 1819-441092',
    dateOfBirth: '1983-11-03',
    gender: 'MALE',
    address: '28 Green Road, Dhaka',
    bloodGroup: 'B+',
  },
]

const now = new Date()
const plusHours = (h: number) => new Date(now.getTime() + h * 3600 * 1000).toISOString().slice(0, 19)
const minusDays = (d: number) => new Date(now.getTime() - d * 86400 * 1000).toISOString().slice(0, 19)

const appointments: AppointmentResponse[] = [
  {
    id: 1,
    patientId: 1,
    patientName: 'Amina Sultana',
    patientEmail: 'amina.patient@wardline.local',
    doctorId: 1,
    doctorName: 'Dr. Nadia Rahman',
    departmentName: 'Cardiology',
    appointmentDateTime: plusHours(2),
    endDateTime: plusHours(2.5),
    reason: 'Blood pressure follow-up and ECG review',
    status: 'SCHEDULED',
  },
  {
    id: 2,
    patientId: 2,
    patientName: 'Rafiqul Islam',
    patientEmail: 'rafiq.patient@wardline.local',
    doctorId: 2,
    doctorName: 'Dr. Kamrul Hasan',
    departmentName: 'Internal Medicine',
    appointmentDateTime: plusHours(5),
    endDateTime: plusHours(5.5),
    reason: 'Quarterly HbA1c and lipid panel check',
    status: 'SCHEDULED',
  },
  {
    id: 3,
    patientId: 1,
    patientName: 'Amina Sultana',
    patientEmail: 'amina.patient@wardline.local',
    doctorId: 1,
    doctorName: 'Dr. Nadia Rahman',
    departmentName: 'Cardiology',
    appointmentDateTime: minusDays(5),
    endDateTime: minusDays(5),
    reason: 'Initial hypertension evaluation',
    status: 'COMPLETED',
  },
]

const medicalRecords: MedicalRecordResponse[] = [
  {
    id: 1,
    patientId: 1,
    patientName: 'Amina Sultana',
    patientEmail: 'amina.patient@wardline.local',
    doctorId: 1,
    doctorName: 'Dr. Nadia Rahman',
    doctorEmail: 'dr.rahman@wardline.local',
    specialization: 'Clinical Cardiology',
    appointmentId: 3,
    diagnosis: 'Essential hypertension, stage 1',
    symptoms: 'Mild morning headache, intermittent dizziness',
    treatment: 'Low-sodium diet, daily home BP log, antihypertensive therapy',
    notes: 'Ordered baseline CBC, lipid panel, and 12-lead ECG.',
    createAt: minusDays(5),
    updateAt: minusDays(5),
  },
]

const prescriptions: PrescriptionResponse[] = [
  {
    id: 1,
    patientId: 1,
    patientName: 'Amina Sultana',
    doctorId: 1,
    doctorName: 'Dr. Nadia Rahman',
    appointmentId: 3,
    medicalRecordId: 1,
    prescribedAt: minusDays(5),
    notes: 'Measure blood pressure each morning before taking medication.',
    items: [
      {
        id: 1,
        medicineName: 'Amlodipine',
        dosage: '5 mg',
        frequency: 'Once daily',
        duration: '30 days',
        instructions: 'Take after breakfast',
      },
    ],
  },
]

export const mockStore = {
  adminDashboard(): AdminDashboardResponse {
    const todayStr = new Date().toISOString().slice(0, 10)
    return {
      totalPatients: patients.length,
      totalDoctors: doctors.length,
      totalAppointments: appointments.length,
      totalDepartments: departments.length,
      todayAppointments: appointments.filter((a) => a.appointmentDateTime.startsWith(todayStr)).length,
    }
  },
  doctorDashboard(): DoctorDashboardResponse {
    const todayStr = new Date().toISOString().slice(0, 10)
    const docAppts = appointments.filter((a) => a.doctorId === 1)
    return {
      totalPatients: new Set(docAppts.map((a) => a.patientId)).size,
      totalAppointments: docAppts.length,
      todayAppointments: docAppts.filter((a) => a.appointmentDateTime.startsWith(todayStr)).length,
      upcomingAppointments: docAppts.filter((a) => a.status === 'SCHEDULED').length,
      completedAppointments: docAppts.filter((a) => a.status === 'COMPLETED').length,
    }
  },
  patientDashboard(): PatientDashboardResponse {
    const ptAppts = appointments.filter((a) => a.patientId === 1)
    return {
      totalAppointments: ptAppts.length,
      upcomingAppointments: ptAppts.filter((a) => a.status === 'SCHEDULED').length,
      completedAppointments: ptAppts.filter((a) => a.status === 'COMPLETED').length,
      totalMedicalRecords: medicalRecords.filter((m) => m.patientId === 1).length,
      totalPrescriptions: prescriptions.filter((p) => p.patientId === 1).length,
    }
  },
  listUsers: () => [...users],
  createUser(req: AdminCreateUserRequest): AdminUserResponse {
    const created: AdminUserResponse = {
      id: ++nextId,
      fullName: req.fullName,
      email: req.email,
      role: req.role,
      active: true,
    }
    users.push(created)
    return created
  },
  resetPassword(id: number, _req: AdminResetPasswordRequest): AdminUserResponse {
    const found = users.find((u) => u.id === id)
    if (!found) throw new Error('User not found')
    return found
  },
  updateUserStatus(id: number, active: boolean): AdminUserResponse {
    const found = users.find((u) => u.id === id)
    if (!found) throw new Error('User not found')
    found.active = active
    return { ...found }
  },
  listDepartments: () => [...departments],
  createDepartment(req: DepartmentRequest): DepartmentResponse {
    const created: DepartmentResponse = {
      id: ++nextId,
      name: req.name,
      description: req.description,
    }
    departments.push(created)
    return created
  },
  updateDepartment(id: number, req: DepartmentRequest): DepartmentResponse {
    const idx = departments.findIndex((d) => d.id === id)
    if (idx === -1) throw new Error('Department not found')
    departments[idx] = { id, name: req.name, description: req.description }
    return departments[idx]
  },
  removeDepartment(id: number): void {
    const idx = departments.findIndex((d) => d.id === id)
    if (idx !== -1) departments.splice(idx, 1)
  },
  listDoctors: () => [...doctors],
  createDoctor(req: DoctorRequest): DoctorResponse {
    const dept = departments.find((d) => d.id === req.departmentId)
    const user = users.find((u) => u.email.toLowerCase() === req.email.toLowerCase())
    const created: DoctorResponse = {
      id: ++nextId,
      userId: user?.id ?? ++nextId,
      fullName: user?.fullName ?? req.email.split('@')[0],
      email: req.email,
      departmentId: req.departmentId,
      departmentName: dept?.name ?? 'General',
      specialization: req.specialization,
      licenseNumber: req.licenseNumber,
      consultationFee: req.consultationFee,
    }
    doctors.push(created)
    return created
  },
  updateDoctor(id: number, req: DoctorRequest): DoctorResponse {
    const idx = doctors.findIndex((d) => d.id === id)
    if (idx === -1) throw new Error('Doctor not found')
    const dept = departments.find((d) => d.id === req.departmentId)
    doctors[idx] = {
      ...doctors[idx],
      email: req.email,
      departmentId: req.departmentId,
      departmentName: dept?.name ?? doctors[idx].departmentName,
      specialization: req.specialization,
      licenseNumber: req.licenseNumber,
      consultationFee: req.consultationFee,
    }
    return doctors[idx]
  },
  removeDoctor(id: number): void {
    const idx = doctors.findIndex((d) => d.id === id)
    if (idx !== -1) doctors.splice(idx, 1)
  },
  listPatients: () => [...patients],
  createPatient(req: PatientRequest): PatientResponse {
    const user = users.find((u) => u.email.toLowerCase() === req.email.toLowerCase())
    const created: PatientResponse = {
      id: ++nextId,
      userId: user?.id ?? ++nextId,
      fullName: user?.fullName ?? req.email.split('@')[0],
      email: req.email,
      phone: req.phone,
      dateOfBirth: req.dateOfBirth || null,
      gender: req.gender,
      address: req.address,
      bloodGroup: req.bloodGroup,
    }
    patients.push(created)
    return created
  },
  updatePatient(id: number, req: PatientRequest): PatientResponse {
    const idx = patients.findIndex((p) => p.id === id)
    if (idx === -1) throw new Error('Patient not found')
    patients[idx] = {
      ...patients[idx],
      email: req.email,
      phone: req.phone,
      dateOfBirth: req.dateOfBirth || null,
      gender: req.gender,
      address: req.address,
      bloodGroup: req.bloodGroup,
    }
    return patients[idx]
  },
  removePatient(id: number): void {
    const idx = patients.findIndex((p) => p.id === id)
    if (idx !== -1) patients.splice(idx, 1)
  },
  listAppointments: () => [...appointments],
  createAppointment(req: AppointmentRequest): AppointmentResponse {
    const pt = patients.find((p) => p.id === req.patientId)
    const doc = doctors.find((d) => d.id === req.doctorId)
    const start = new Date(req.appointmentDateTime)
    const end = new Date(start.getTime() + 30 * 60 * 1000)
    const created: AppointmentResponse = {
      id: ++nextId,
      patientId: req.patientId,
      patientName: pt?.fullName ?? `Patient #${req.patientId}`,
      patientEmail: pt?.email ?? 'patient@wardline.local',
      doctorId: req.doctorId,
      doctorName: doc?.fullName ?? `Doctor #${req.doctorId}`,
      departmentName: doc?.departmentName ?? 'General',
      appointmentDateTime: req.appointmentDateTime,
      endDateTime: Number.isNaN(end.getTime()) ? req.appointmentDateTime : end.toISOString().slice(0, 19),
      reason: req.reason,
      status: 'SCHEDULED',
    }
    appointments.push(created)
    return created
  },
  updateAppointmentStatus(id: number, status: AppointmentStatus): AppointmentResponse {
    const idx = appointments.findIndex((a) => a.id === id)
    if (idx === -1) throw new Error('Appointment not found')
    appointments[idx] = { ...appointments[idx], status }
    return appointments[idx]
  },
  removeAppointment(id: number): void {
    const idx = appointments.findIndex((a) => a.id === id)
    if (idx !== -1) appointments.splice(idx, 1)
  },
  listMedicalRecords: () => [...medicalRecords],
  listMedicalRecordsByPatient: (patientId: number) =>
    medicalRecords.filter((m) => m.patientId === patientId),
  createMedicalRecord(req: MedicalRecordRequest): MedicalRecordResponse {
    const pt = patients.find((p) => p.id === req.patientId)
    const stamp = new Date().toISOString().slice(0, 19)
    const created: MedicalRecordResponse = {
      id: ++nextId,
      patientId: req.patientId,
      patientName: pt?.fullName ?? `Patient #${req.patientId}`,
      patientEmail: pt?.email ?? 'patient@wardline.local',
      doctorId: 1,
      doctorName: 'Dr. Nadia Rahman',
      doctorEmail: 'dr.rahman@wardline.local',
      specialization: 'Clinical Cardiology',
      appointmentId: req.appointmentId,
      diagnosis: req.diagnosis,
      symptoms: req.symptoms,
      treatment: req.treatment,
      notes: req.notes,
      createAt: stamp,
      updateAt: stamp,
    }
    medicalRecords.unshift(created)
    return created
  },
  updateMedicalRecord(id: number, req: MedicalRecordRequest): MedicalRecordResponse {
    const idx = medicalRecords.findIndex((m) => m.id === id)
    if (idx === -1) throw new Error('Medical record not found')
    medicalRecords[idx] = {
      ...medicalRecords[idx],
      appointmentId: req.appointmentId,
      diagnosis: req.diagnosis,
      symptoms: req.symptoms,
      treatment: req.treatment,
      notes: req.notes,
      updateAt: new Date().toISOString().slice(0, 19),
    }
    return medicalRecords[idx]
  },
  listPrescriptions: () => [...prescriptions],
  listPrescriptionsByPatient: (patientId: number) =>
    prescriptions.filter((p) => p.patientId === patientId),
  createPrescription(req: PrescriptionRequest): PrescriptionResponse {
    const pt = patients.find((p) => p.id === req.patientId)
    const created: PrescriptionResponse = {
      id: ++nextId,
      patientId: req.patientId,
      patientName: pt?.fullName ?? `Patient #${req.patientId}`,
      doctorId: 1,
      doctorName: 'Dr. Nadia Rahman',
      appointmentId: req.appointmentId,
      medicalRecordId: req.medicalRecordId,
      prescribedAt: new Date().toISOString().slice(0, 19),
      notes: req.notes,
      items: req.items.map((it, idx) => ({ id: ++nextId + idx, ...it })),
    }
    prescriptions.unshift(created)
    return created
  },
  updatePrescription(id: number, req: PrescriptionRequest): PrescriptionResponse {
    const idx = prescriptions.findIndex((p) => p.id === id)
    if (idx === -1) throw new Error('Prescription not found')
    prescriptions[idx] = {
      ...prescriptions[idx],
      appointmentId: req.appointmentId,
      medicalRecordId: req.medicalRecordId,
      notes: req.notes,
      items: req.items.map((it, i) => ({ id: ++nextId + i, ...it })),
    }
    return prescriptions[idx]
  },
}
