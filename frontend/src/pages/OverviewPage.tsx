import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, X } from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/PageHeader'
import { AppointmentStatusBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useAuth } from '@/context/AuthContext'
import { appointmentsApi, dashboardApi, departmentsApi, doctorsApi, patientsApi } from '@/lib/api'
import { formatDateTime, formatRoleLabel, formatTimeOnly } from '@/lib/format'
import type {
  AdminDashboardResponse,
  AppointmentResponse,
  AppointmentStatus,
  DoctorDashboardResponse,
  PatientDashboardResponse,
} from '@/types/hospital'

interface SummaryItem {
  label: string
  value: number
}

export function OverviewPage() {
  const { user } = useAuth()
  const [summary, setSummary] = useState<SummaryItem[]>([])
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([])
  const [profileWarning, setProfileWarning] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const loadData = useCallback(async () => {
    if (!user) return
    setLoading(true)
    setProfileWarning(null)

    try {
      if (user.role === 'ADMIN') {
        const [dash, appts] = await Promise.all([
          dashboardApi.admin().catch(() => null),
          appointmentsApi.list().catch(() => []),
        ])
        if (dash) {
          setSummary(adminSummary(dash))
        }
        setAppointments(appts)
      } else if (user.role === 'DOCTOR') {
        const [dashRes, apptsRes] = await Promise.allSettled([
          dashboardApi.doctor(),
          appointmentsApi.list(),
        ])
        if (dashRes.status === 'fulfilled') {
          setSummary(doctorSummary(dashRes.value))
        } else {
          setProfileWarning(
            'No doctor clinical profile is linked to this account yet. Ask an administrator to create your doctor profile.'
          )
        }
        setAppointments(apptsRes.status === 'fulfilled' ? apptsRes.value : [])
      } else if (user.role === 'PATIENT') {
        const [dashRes, apptsRes] = await Promise.allSettled([
          dashboardApi.patient(),
          appointmentsApi.list(),
        ])
        if (dashRes.status === 'fulfilled') {
          setSummary(patientSummary(dashRes.value))
        } else {
          setProfileWarning(
            'Your patient demographic profile has not been registered yet. Ask reception to link your patient record before booking visits.'
          )
        }
        setAppointments(apptsRes.status === 'fulfilled' ? apptsRes.value : [])
      } else {
        // RECEPTIONIST has no dedicated /api/dashboard/receptionist endpoint
        const [appts, pts, docs, depts] = await Promise.all([
          appointmentsApi.list().catch(() => []),
          patientsApi.list().catch(() => []),
          doctorsApi.list().catch(() => []),
          departmentsApi.list().catch(() => []),
        ])
        const todayStr = new Date().toISOString().slice(0, 10)
        const todayCount = appts.filter((a) =>
          a.appointmentDateTime.startsWith(todayStr)
        ).length
        setSummary([
          { label: 'Today', value: todayCount },
          {
            label: 'Scheduled',
            value: appts.filter((a) => a.status === 'SCHEDULED').length,
          },
          { label: 'Patients', value: pts.length },
          { label: 'Doctors', value: docs.length },
          { label: 'Departments', value: depts.length },
        ])
        setAppointments(appts)
      }
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    void loadData()
  }, [loadData])

  async function handleStatusUpdate(id: number, status: AppointmentStatus) {
    try {
      await appointmentsApi.updateStatus(id, status)
      toast.success(`Appointment marked ${status.toLowerCase()}.`)
      void loadData()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update status.')
    }
  }

  const activeQueue = [...appointments]
    .sort((a, b) => a.appointmentDateTime.localeCompare(b.appointmentDateTime))
    .slice(0, 10)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Overview"
        subtitle={
          user
            ? `${formatRoleLabel(user.role)} workspace for ${user.email}`
            : undefined
        }
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<Link to="/appointments" />}
            >
              <span>All appointments</span>
              <ArrowRight className="size-3.5" />
            </Button>
          </div>
        }
      />

      {profileWarning && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {profileWarning}
        </div>
      )}

      {summary.length > 0 && (
        <div className="grid grid-cols-2 divide-y divide-border rounded-lg border border-border bg-card sm:grid-cols-5 sm:divide-x sm:divide-y-0">
          {summary.map((item) => (
            <div key={item.label} className="px-4 py-3">
              <div className="text-xs text-muted-foreground">{item.label}</div>
              <div className="mt-0.5 text-lg font-semibold tabular-nums text-foreground">
                {item.value}
              </div>
            </div>
          ))}
        </div>
      )}

      <section className="rounded-lg border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Upcoming & recent appointments
            </h2>
            <p className="text-xs text-muted-foreground">
              Ordered chronologically. 30-minute consultation windows.
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            nativeButton={false}
            render={<Link to="/appointments" />}
          >
            Manage
          </Button>
        </div>

        {loading ? (
          <div className="px-4 py-8 text-center text-sm text-muted-foreground">
            Loading schedule...
          </div>
        ) : activeQueue.length === 0 ? (
          <div className="px-4 py-8 text-center text-sm text-muted-foreground">
            No appointments scheduled yet.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Time</TableHead>
                <TableHead>Patient</TableHead>
                <TableHead>Doctor</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {activeQueue.map((appt) => (
                <TableRow key={appt.id}>
                  <TableCell className="font-mono text-xs tabular-nums">
                    <div>{formatDateTime(appt.appointmentDateTime)}</div>
                    <div className="text-muted-foreground">
                      ends {formatTimeOnly(appt.endDateTime)}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="font-medium text-foreground">{appt.patientName}</div>
                    <div className="text-xs text-muted-foreground">{appt.patientEmail}</div>
                  </TableCell>
                  <TableCell>{appt.doctorName}</TableCell>
                  <TableCell className="text-muted-foreground">{appt.departmentName}</TableCell>
                  <TableCell className="max-w-[220px] truncate text-muted-foreground">
                    {appt.reason}
                  </TableCell>
                  <TableCell>
                    <AppointmentStatusBadge status={appt.status} />
                  </TableCell>
                  <TableCell className="text-right">
                    {appt.status === 'SCHEDULED' ? (
                      <div className="flex justify-end gap-1">
                        {user &&
                          (user.role === 'ADMIN' ||
                            user.role === 'RECEPTIONIST' ||
                            user.role === 'DOCTOR') && (
                            <Button
                              variant="outline"
                              size="xs"
                              onClick={() => handleStatusUpdate(appt.id, 'COMPLETED')}
                            >
                              <Check className="size-3" />
                              Complete
                            </Button>
                          )}
                        {user &&
                          (user.role === 'ADMIN' ||
                            user.role === 'RECEPTIONIST' ||
                            user.role === 'PATIENT') && (
                            <Button
                              variant="ghost"
                              size="xs"
                              className="text-destructive"
                              onClick={() => handleStatusUpdate(appt.id, 'CANCELLED')}
                            >
                              <X className="size-3" />
                              Cancel
                            </Button>
                          )}
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>
    </div>
  )
}

function adminSummary(d: AdminDashboardResponse): SummaryItem[] {
  return [
    { label: 'Today appointments', value: d.todayAppointments },
    { label: 'Total appointments', value: d.totalAppointments },
    { label: 'Patients', value: d.totalPatients },
    { label: 'Doctors', value: d.totalDoctors },
    { label: 'Departments', value: d.totalDepartments },
  ]
}

function doctorSummary(d: DoctorDashboardResponse): SummaryItem[] {
  return [
    { label: 'Today appointments', value: d.todayAppointments },
    { label: 'Upcoming', value: d.upcomingAppointments },
    { label: 'Completed', value: d.completedAppointments },
    { label: 'Total visits', value: d.totalAppointments },
    { label: 'Unique patients', value: d.totalPatients },
  ]
}

function patientSummary(d: PatientDashboardResponse): SummaryItem[] {
  return [
    { label: 'Upcoming visits', value: d.upcomingAppointments },
    { label: 'Completed visits', value: d.completedAppointments },
    { label: 'Total appointments', value: d.totalAppointments },
    { label: 'Medical records', value: d.totalMedicalRecords },
    { label: 'Prescriptions', value: d.totalPrescriptions },
  ]
}
