import { Badge } from '@/components/ui/badge'
import { formatAppointmentStatus, formatRoleLabel } from '@/lib/format'
import type { AppointmentStatus, Role } from '@/types/hospital'

export function AppointmentStatusBadge({ status }: { status: AppointmentStatus }) {
  if (status === 'COMPLETED') {
    return (
      <Badge
        variant="outline"
        className="rounded-md border-teal-200 bg-teal-50 text-teal-800 font-medium"
      >
        {formatAppointmentStatus(status)}
      </Badge>
    )
  }
  if (status === 'CANCELLED') {
    return (
      <Badge
        variant="outline"
        className="rounded-md border-rose-200 bg-rose-50 text-rose-700 font-medium"
      >
        {formatAppointmentStatus(status)}
      </Badge>
    )
  }
  return (
    <Badge
      variant="outline"
      className="rounded-md border-slate-200 bg-slate-100 text-slate-800 font-medium"
    >
      {formatAppointmentStatus(status)}
    </Badge>
  )
}

export function RoleBadge({ role }: { role: Role }) {
  const styles: Record<Role, string> = {
    ADMIN: 'border-slate-300 bg-slate-100 text-slate-900',
    DOCTOR: 'border-teal-200 bg-teal-50 text-teal-800',
    RECEPTIONIST: 'border-sky-200 bg-sky-50 text-sky-800',
    PATIENT: 'border-slate-200 bg-white text-slate-700',
  }
  return (
    <Badge variant="outline" className={`rounded-md font-medium ${styles[role]}`}>
      {formatRoleLabel(role)}
    </Badge>
  )
}
