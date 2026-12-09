import type { AppointmentStatus, Gender, Role } from '@/types/hospital'

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(d)
}

export function formatDateOnly(value: string | null | undefined): string {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(d)
}

export function formatTimeOnly(value: string | null | undefined): string {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(d)
}


export function formatCurrency(
  amount: number | null | undefined
): string {
  if (amount == null || Number.isNaN(amount)) return '—'

  return new Intl.NumberFormat('en-BD', {
    style: 'currency',
    currency: 'BDT',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
}


export function formatRoleLabel(role: Role): string {
  switch (role) {
    case 'ADMIN':
      return 'Administrator'
    case 'DOCTOR':
      return 'Doctor'
    case 'RECEPTIONIST':
      return 'Receptionist'
    case 'PATIENT':
      return 'Patient'
  }
}

export function formatGenderLabel(gender: Gender): string {
  switch (gender) {
    case 'MALE':
      return 'Male'
    case 'FEMALE':
      return 'Female'
    case 'OTHER':
      return 'Other'
  }
}

export function formatAppointmentStatus(status: AppointmentStatus): string {
  switch (status) {
    case 'SCHEDULED':
      return 'Scheduled'
    case 'COMPLETED':
      return 'Completed'
    case 'CANCELLED':
      return 'Cancelled'
  }
}

export function toLocalDateTimeInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}
