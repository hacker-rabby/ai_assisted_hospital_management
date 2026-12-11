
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
  ReceptionistDashboardResponse,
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

      if (first?.defaultMessage) {
        return first.defaultMessage
      }
    }
  } catch {
    // Plain text error body
  }

  return text
}

async function request<T>(
  path: string,
  options: RequestInit & {
    authToken?: string | null
    skipAuth?: boolean
  } = {}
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

  if (
    raw === 'ADMIN' ||
    raw === 'DOCTOR' ||
    raw === 'RECEPTIONIST' ||
    raw === 'PATIENT'
  ) {
    return raw
  }

  return 'PATIENT'
}

export const authApi = {
  me: (token?: string) =>
    request<MePayload>('/api/auth/me', { authToken: token }),

  register: (payload: RegisterRequest) =>
    request<RegisterResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
      skipAuth: true,
    }),
}

export const dashboardApi = {
  admin: () =>
    request<AdminDashboardResponse>('/api/dashboard/admin'),

  doctor: () =>
    request<DoctorDashboardResponse>('/api/dashboard/doctor'),

  patient: () =>
    request<PatientDashboardResponse>('/api/dashboard/patient'),

  receptionist: () =>
    request<ReceptionistDashboardResponse>('/api/dashboard/receptionist'),
}

export const adminUsersApi = {
  list: () =>
    request<AdminUserResponse[]>('/api/admin/users'),

  getById: (id: number) =>
    request<AdminUserResponse>(`/api/admin/users/${id}`),

  create: (payload: AdminCreateUserRequest) =>
    request<AdminUserResponse>('/api/admin/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  resetPassword: (id: number, payload: AdminResetPasswordRequest) =>
    request<AdminUserResponse>(`/api/admin/users/${id}/password`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  updateStatus: (id: number, active: boolean) =>
    request<AdminUserResponse>(
      `/api/admin/users/${id}/status?active=${active}`,
      {
        method: 'PATCH',
      }
    ),
}

export const departmentsApi = {
  list: () =>
    request<DepartmentResponse[]>('/api/departments'),

  create: (payload: DepartmentRequest) =>
    request<DepartmentResponse>('/api/departments', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  update: (id: number, payload: DepartmentRequest) =>
    request<DepartmentResponse>(`/api/departments/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  remove: (id: number) =>
    request<void>(`/api/departments/${id}`, {
      method: 'DELETE',
    }),
}

export const doctorsApi = {
  list: () =>
    request<DoctorResponse[]>('/api/doctors'),

  create: (payload: DoctorRequest) =>
    request<DoctorResponse>('/api/doctors', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  update: (id: number, payload: DoctorRequest) =>
    request<DoctorResponse>(`/api/doctors/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  remove: (id: number) =>
    request<void>(`/api/doctors/${id}`, {
      method: 'DELETE',
    }),
}

export const patientsApi = {
  list: () =>
    request<PatientResponse[]>('/api/patients'),

  create: (payload: PatientRequest) =>
    request<PatientResponse>('/api/patients', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  update: (id: number, payload: PatientRequest) =>
    request<PatientResponse>(`/api/patients/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  remove: (id: number) =>
    request<void>(`/api/patients/${id}`, {
      method: 'DELETE',
    }),
}

export const appointmentsApi = {
  list: () =>
    request<AppointmentResponse[]>('/api/appointments'),

  create: (payload: AppointmentRequest) =>
    request<AppointmentResponse>('/api/appointments', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateStatus: (id: number, status: AppointmentStatus) =>
    request<AppointmentResponse>(
      `/api/appointments/${id}/status?status=${status}`,
      {
        method: 'PATCH',
      }
    ),

  remove: (id: number) =>
    request<void>(`/api/appointments/${id}`, {
      method: 'DELETE',
    }),
}

export const medicalRecordsApi = {
  list: () =>
    request<MedicalRecordResponse[]>('/api/medical-records'),

  listByPatient: (patientId: number) =>
    request<MedicalRecordResponse[]>(
      `/api/medical-records/patient/${patientId}`
    ),

  create: (payload: MedicalRecordRequest) =>
    request<MedicalRecordResponse>('/api/medical-records', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  update: (id: number, payload: MedicalRecordRequest) =>
    request<MedicalRecordResponse>(`/api/medical-records/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
}

export const prescriptionsApi = {
  list: () =>
    request<PrescriptionResponse[]>('/api/prescriptions'),

  listByPatient: (patientId: number) =>
    request<PrescriptionResponse[]>(
      `/api/prescriptions/patient/${patientId}`
    ),

  create: (payload: PrescriptionRequest) =>
    request<PrescriptionResponse>('/api/prescriptions', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  update: (id: number, payload: PrescriptionRequest) =>
    request<PrescriptionResponse>(`/api/prescriptions/${id}`, {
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



export interface AssistantChatMessage {
  role: 'user' | 'assistant'
  content: string
}

export interface AssistantChatResponse {
  answer: string
}

export const assistantApi = {
  chat: (
    question: string,
    history: AssistantChatMessage[] = [],
  ) =>
    request<AssistantChatResponse>('/api/assistant/chat', {
      method: 'POST',
      body: JSON.stringify({
        question,
        history: history.slice(-10),
      }),
    }),
}
