import { getPreviewRole, mockStore } from '@/lib/mockStore'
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
  HealthResponse,
  MedicalRecordRequest,
  MedicalRecordResponse,
  PatientDashboardResponse,
  PatientRequest,
  PatientResponse,
  PrescriptionRequest,
  PrescriptionResponse,
  RegisterRequest,
  RegisterResponse,
  Role,
  BillingRequest,
  BillingResponse,
  PaymentRequest,
} from '@/types/hospital'

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? ''
const AUTH_STORAGE_KEY = 'wardline_basic_token'

export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export function getStoredToken(): string | null {
  return sessionStorage.getItem(AUTH_STORAGE_KEY)
}

export function setStoredCredentials(email: string, password: string): string {
  const bytes = new TextEncoder().encode(`${email}:${password}`)
  let binary = ''
  for (const b of bytes) {
    binary += String.fromCharCode(b)
  }
  const token = btoa(binary)
  sessionStorage.setItem(AUTH_STORAGE_KEY, token)
  return token
}

export function clearStoredCredentials(): void {
  sessionStorage.removeItem(AUTH_STORAGE_KEY)
}

function isPreview(): boolean {
  return getPreviewRole() !== null
}

async function parseErrorMessage(response: Response): Promise<string> {
  const text = await response.text()
  if (!text) {
    return response.statusText || `Request failed (${response.status})`
  }
  try {
    const json = JSON.parse(text) as Record<string, unknown>
    if (typeof json.message === 'string' && json.message.trim()) {
      return json.message
    }
    if (typeof json.error === 'string' && json.error.trim()) {
      return `${json.error} (${response.status})`
    }
    if (Array.isArray(json.errors) && json.errors.length > 0) {
      const first = json.errors[0] as { defaultMessage?: string }
      if (first?.defaultMessage) return first.defaultMessage
    }
  } catch {
    // Plain text error body
  }
  return text
}

async function request<T>(
  path: string,
  options: RequestInit & { authToken?: string | null; skipAuth?: boolean } = {}
): Promise<T> {
  const { authToken, skipAuth, headers, ...init } = options
  const token = skipAuth ? null : (authToken ?? getStoredToken())

  const reqHeaders = new Headers(headers)
  if (init.body && !reqHeaders.has('Content-Type')) {
    reqHeaders.set('Content-Type', 'application/json')
  }
  if (token) {
    reqHeaders.set('Authorization', `Basic ${token}`)
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: reqHeaders,
  })

  if (!response.ok) {
    const message = await parseErrorMessage(response)
    throw new ApiError(message, response.status)
  }

  if (response.status === 204) {
    return undefined as T
  }

  const contentType = response.headers.get('content-type') ?? ''
  if (contentType.includes('application/json')) {
    return (await response.json()) as T
  }
  return undefined as T
}

export const healthApi = {
  check: () => request<HealthResponse>('/api/health', { skipAuth: true }),
}

export interface MePayload {
  email: string
  authorities: Array<{ authority: string }>
}

export function extractRole(authorities: Array<{ authority: string }>): Role {
  const found = authorities.find((a) => a.authority.startsWith('ROLE_'))
  const raw = found ? found.authority.replace('ROLE_', '') : 'PATIENT'
  if (raw === 'ADMIN' || raw === 'DOCTOR' || raw === 'RECEPTIONIST' || raw === 'PATIENT') {
    return raw
  }
  return 'PATIENT'
}

export const authApi = {
  me: (token?: string) => request<MePayload>('/api/auth/me', { authToken: token }),
  register: (payload: RegisterRequest) =>
    request<RegisterResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
      skipAuth: true,
    }),
}

export const dashboardApi = {
  admin: async () =>
    isPreview() ? mockStore.adminDashboard() : request<AdminDashboardResponse>('/api/dashboard/admin'),
  doctor: async () =>
    isPreview() ? mockStore.doctorDashboard() : request<DoctorDashboardResponse>('/api/dashboard/doctor'),
  patient: async () =>
    isPreview() ? mockStore.patientDashboard() : request<PatientDashboardResponse>('/api/dashboard/patient'),
}

export const adminUsersApi = {
  list: async () =>
    isPreview() ? mockStore.listUsers() : request<AdminUserResponse[]>('/api/admin/users'),
  getById: (id: number) => request<AdminUserResponse>(`/api/admin/users/${id}`),
  create: async (payload: AdminCreateUserRequest) =>
    isPreview()
      ? mockStore.createUser(payload)
      : request<AdminUserResponse>('/api/admin/users', {
          method: 'POST',
          body: JSON.stringify(payload),
        }),
  resetPassword: async (id: number, payload: AdminResetPasswordRequest) =>
    isPreview()
      ? mockStore.resetPassword(id, payload)
      : request<AdminUserResponse>(`/api/admin/users/${id}/password`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        }),
  updateStatus: async (id: number, active: boolean) =>
    isPreview()
      ? mockStore.updateUserStatus(id, active)
      : request<AdminUserResponse>(`/api/admin/users/${id}/status?active=${active}`, {
          method: 'PATCH',
        }),
}

export const departmentsApi = {
  list: async () =>
    isPreview() ? mockStore.listDepartments() : request<DepartmentResponse[]>('/api/departments'),
  create: async (payload: DepartmentRequest) =>
    isPreview()
      ? mockStore.createDepartment(payload)
      : request<DepartmentResponse>('/api/departments', {
          method: 'POST',
          body: JSON.stringify(payload),
        }),
  update: async (id: number, payload: DepartmentRequest) =>
    isPreview()
      ? mockStore.updateDepartment(id, payload)
      : request<DepartmentResponse>(`/api/departments/${id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        }),
  remove: async (id: number) => {
    if (isPreview()) {
      mockStore.removeDepartment(id)
      return
    }
    await request<void>(`/api/departments/${id}`, { method: 'DELETE' })
  },
}

export const doctorsApi = {
  list: async () =>
    isPreview() ? mockStore.listDoctors() : request<DoctorResponse[]>('/api/doctors'),
  create: async (payload: DoctorRequest) =>
    isPreview()
      ? mockStore.createDoctor(payload)
      : request<DoctorResponse>('/api/doctors', {
          method: 'POST',
          body: JSON.stringify(payload),
        }),
  update: async (id: number, payload: DoctorRequest) =>
    isPreview()
      ? mockStore.updateDoctor(id, payload)
      : request<DoctorResponse>(`/api/doctors/${id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        }),
  remove: async (id: number) => {
    if (isPreview()) {
      mockStore.removeDoctor(id)
      return
    }
    await request<void>(`/api/doctors/${id}`, { method: 'DELETE' })
  },
}

export const patientsApi = {
  list: async () =>
    isPreview() ? mockStore.listPatients() : request<PatientResponse[]>('/api/patients'),
  create: async (payload: PatientRequest) =>
    isPreview()
      ? mockStore.createPatient(payload)
      : request<PatientResponse>('/api/patients', {
          method: 'POST',
          body: JSON.stringify(payload),
        }),
  update: async (id: number, payload: PatientRequest) =>
    isPreview()
      ? mockStore.updatePatient(id, payload)
      : request<PatientResponse>(`/api/patients/${id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        }),
  remove: async (id: number) => {
    if (isPreview()) {
      mockStore.removePatient(id)
      return
    }
    await request<void>(`/api/patients/${id}`, { method: 'DELETE' })
  },
}

export const appointmentsApi = {
  list: async () =>
    isPreview() ? mockStore.listAppointments() : request<AppointmentResponse[]>('/api/appointments'),
  create: async (payload: AppointmentRequest) =>
    isPreview()
      ? mockStore.createAppointment(payload)
      : request<AppointmentResponse>('/api/appointments', {
          method: 'POST',
          body: JSON.stringify(payload),
        }),
  updateStatus: async (id: number, status: AppointmentStatus) =>
    isPreview()
      ? mockStore.updateAppointmentStatus(id, status)
      : request<AppointmentResponse>(`/api/appointments/${id}/status?status=${status}`, {
          method: 'PATCH',
        }),
  remove: async (id: number) => {
    if (isPreview()) {
      mockStore.removeAppointment(id)
      return
    }
    await request<void>(`/api/appointments/${id}`, { method: 'DELETE' })
  },
}

export const medicalRecordsApi = {
  list: async () =>
    isPreview()
      ? mockStore.listMedicalRecords()
      : request<MedicalRecordResponse[]>('/api/medical-records'),
  listByPatient: async (patientId: number) =>
    isPreview()
      ? mockStore.listMedicalRecordsByPatient(patientId)
      : request<MedicalRecordResponse[]>(`/api/medical-records/patient/${patientId}`),
  create: async (payload: MedicalRecordRequest) =>
    isPreview()
      ? mockStore.createMedicalRecord(payload)
      : request<MedicalRecordResponse>('/api/medical-records', {
          method: 'POST',
          body: JSON.stringify(payload),
        }),
  update: async (id: number, payload: MedicalRecordRequest) =>
    isPreview()
      ? mockStore.updateMedicalRecord(id, payload)
      : request<MedicalRecordResponse>(`/api/medical-records/${id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        }),
}

export const prescriptionsApi = {
  list: async () =>
    isPreview()
      ? mockStore.listPrescriptions()
      : request<PrescriptionResponse[]>('/api/prescriptions'),
  listByPatient: async (patientId: number) =>
    isPreview()
      ? mockStore.listPrescriptionsByPatient(patientId)
      : request<PrescriptionResponse[]>(`/api/prescriptions/patient/${patientId}`),
  create: async (payload: PrescriptionRequest) =>
    isPreview()
      ? mockStore.createPrescription(payload)
      : request<PrescriptionResponse>('/api/prescriptions', {
          method: 'POST',
          body: JSON.stringify(payload),
        }),
  update: async (id: number, payload: PrescriptionRequest) =>
    isPreview()
      ? mockStore.updatePrescription(id, payload)
      : request<PrescriptionResponse>(`/api/prescriptions/${id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        }),
}


export const billingApi = {
  list: () =>
    request<BillingResponse[]>('/api/billings'),

  getById: (id: number) =>
    request<BillingResponse>(`/api/billings/${id}`),

  create: (payload: BillingRequest) =>
    request<BillingResponse>('/api/billings', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  addPayment: (id: number, payload: PaymentRequest) =>
    request<BillingResponse>(`/api/billings/${id}/payments`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  cancel: (id: number) =>
    request<BillingResponse>(`/api/billings/${id}/cancel`, {
      method: 'PUT',
    }),

  myBills: () =>
    request<BillingResponse[]>('/api/billings/my'),
}