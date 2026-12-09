
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  FileText,
  Hospital,
  Stethoscope,
  Users,
  UserRound,
  type LucideIcon,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { dashboardApi } from '@/lib/api'
import type {
  AdminDashboardResponse,
  DoctorDashboardResponse,
  PatientDashboardResponse,
  ReceptionistDashboardResponse,
} from '@/types/hospital'

type DashboardData =
  | AdminDashboardResponse
  | DoctorDashboardResponse
  | PatientDashboardResponse
  | ReceptionistDashboardResponse

interface DashboardMetric {
  label: string
  value: number
  description: string
  href: string
  icon: LucideIcon
  iconStyle: string
}

export function OverviewPage() {
  const { user } = useAuth()

  const [dashboard, setDashboard] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadDashboard = useCallback(async () => {
    if (!user) {
      setDashboard(null)
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)

    try {
      let response: DashboardData

      switch (user.role) {
        case 'ADMIN':
          response = await dashboardApi.admin()
          break

        case 'DOCTOR':
          response = await dashboardApi.doctor()
          break

        case 'PATIENT':
          response = await dashboardApi.patient()
          break

        case 'RECEPTIONIST':
          response = await dashboardApi.receptionist()
          break

        default:
          throw new Error('Your account does not have a supported dashboard.')
      }

      setDashboard(response)
    } catch (err) {
      setDashboard(null)
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load dashboard information.',
      )
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    void loadDashboard()
  }, [loadDashboard])

  const greetingName = useMemo(() => {
    if (!user) return 'there'

    const username = user.email.split('@')[0]
    const cleanName = username
      .replace(/^dr\./i, '')
      .replace(/[._-]/g, ' ')
      .trim()

    return cleanName.replace(/\b\w/g, (letter) => letter.toUpperCase())
  }, [user])

  const roleLabel = useMemo(() => {
    switch (user?.role) {
      case 'ADMIN':
        return 'Administrator'
      case 'DOCTOR':
        return 'Doctor'
      case 'PATIENT':
        return 'Patient'
      case 'RECEPTIONIST':
        return 'Receptionist'
      default:
        return 'User'
    }
  }, [user?.role])

  const metrics = useMemo<DashboardMetric[]>(() => {
    if (!dashboard || !user) return []

    const createMetric = (
      label: string,
      value: number,
      description: string,
      href: string,
      icon: LucideIcon,
      iconStyle: string,
    ): DashboardMetric => ({
      label,
      value,
      description,
      href,
      icon,
      iconStyle,
    })

    switch (user.role) {
      case 'ADMIN': {
        const data = dashboard as AdminDashboardResponse

        return [
          createMetric(
            'Total Patients',
            data.totalPatients,
            'Registered patients',
            '/patients',
            Users,
            'bg-blue-100 text-blue-700',
          ),
          createMetric(
            'Total Doctors',
            data.totalDoctors,
            'Registered doctors',
            '/doctors',
            Stethoscope,
            'bg-violet-100 text-violet-700',
          ),
          createMetric(
            'Total Appointments',
            data.totalAppointments,
            'All appointments',
            '/appointments',
            CalendarDays,
            'bg-teal-100 text-teal-700',
          ),
          createMetric(
            'Departments',
            data.totalDepartments,
            'Available departments',
            '/departments',
            Hospital,
            'bg-amber-100 text-amber-700',
          ),
          createMetric(
            "Today's Appointments",
            data.todayAppointments,
            'Scheduled for today',
            '/appointments',
            Activity,
            'bg-emerald-100 text-emerald-700',
          ),
        ]
      }

      case 'RECEPTIONIST': {
        const data = dashboard as ReceptionistDashboardResponse

        return [
          createMetric(
            'Total Patients',
            data.totalPatients,
            'Registered patients',
            '/patients',
            Users,
            'bg-blue-100 text-blue-700',
          ),
          createMetric(
            'Total Doctors',
            data.totalDoctors,
            'Registered doctors',
            '/doctors',
            Stethoscope,
            'bg-violet-100 text-violet-700',
          ),
          createMetric(
            'Total Appointments',
            data.totalAppointments,
            'All appointments',
            '/appointments',
            CalendarDays,
            'bg-teal-100 text-teal-700',
          ),
          createMetric(
            'Departments',
            data.totalDepartments,
            'Available departments',
            '/departments',
            Hospital,
            'bg-amber-100 text-amber-700',
          ),
          createMetric(
            "Today's Appointments",
            data.todayAppointments,
            'Scheduled for today',
            '/appointments',
            Activity,
            'bg-emerald-100 text-emerald-700',
          ),
        ]
      }

      case 'DOCTOR': {
        const data = dashboard as DoctorDashboardResponse

        return [
          createMetric(
            'My Patients',
            data.totalPatients,
            'Patients in your appointments',
            '/patients',
            Users,
            'bg-blue-100 text-blue-700',
          ),
          createMetric(
            'My Appointments',
            data.totalAppointments,
            'Total assigned appointments',
            '/appointments',
            CalendarDays,
            'bg-violet-100 text-violet-700',
          ),
          createMetric(
            "Today's Appointments",
            data.todayAppointments,
            'Scheduled for today',
            '/appointments',
            Activity,
            'bg-teal-100 text-teal-700',
          ),
          createMetric(
            'Upcoming Appointments',
            data.upcomingAppointments,
            'Future non-cancelled appointments',
            '/appointments',
            ClipboardList,
            'bg-amber-100 text-amber-700',
          ),
          createMetric(
            'Completed Appointments',
            data.completedAppointments,
            'Completed consultations',
            '/appointments',
            CheckCircle2,
            'bg-emerald-100 text-emerald-700',
          ),
        ]
      }

      case 'PATIENT': {
        const data = dashboard as PatientDashboardResponse

        return [
          createMetric(
            'My Appointments',
            data.totalAppointments,
            'Your total appointments',
            '/appointments',
            CalendarDays,
            'bg-blue-100 text-blue-700',
          ),
          createMetric(
            'Upcoming Appointments',
            data.upcomingAppointments,
            'Your future appointments',
            '/appointments',
            Activity,
            'bg-violet-100 text-violet-700',
          ),
          createMetric(
            'Completed Appointments',
            data.completedAppointments,
            'Your completed consultations',
            '/appointments',
            CheckCircle2,
            'bg-teal-100 text-teal-700',
          ),
          createMetric(
            'Medical Records',
            data.totalMedicalRecords,
            'Your medical records',
            '/medical-records',
            FileText,
            'bg-amber-100 text-amber-700',
          ),
          createMetric(
            'Prescriptions',
            data.totalPrescriptions,
            'Your prescriptions',
            '/prescriptions',
            ClipboardList,
            'bg-emerald-100 text-emerald-700',
          ),
        ]
      }

      default:
        return []
    }
  }, [dashboard, user])

  const formattedDate = useMemo(
    () =>
      new Intl.DateTimeFormat('en-GB', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(new Date()),
    [],
  )

  return (
    <div className="space-y-6 pb-6">
      {/* Dashboard Header */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#103f43] via-[#126268] to-[#16817b] p-6 text-white shadow-lg sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-20 size-64 rounded-full border-[35px] border-white/5" />
        <div className="pointer-events-none absolute -bottom-28 right-32 size-64 rounded-full border-[35px] border-white/5" />

        <div className="relative z-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-white/90">
              <span className="size-2 rounded-full bg-emerald-300" />
              {roleLabel} Dashboard
            </div>

            <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
              Welcome, {greetingName}
            </h1>

            <p className="mt-2 max-w-xl text-sm text-white/75">
              Here's your hospital management overview and the latest
              information available to your account.
            </p>
          </div>

          <div className="flex items-center gap-2 text-sm text-white/80">
            <CalendarDays className="size-4" />
            {formattedDate}
          </div>
        </div>
      </section>

      {/* Loading State */}
      {loading && (
        <section
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
          aria-label="Loading dashboard"
        >
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={index}
              className="animate-pulse rounded-2xl border border-border bg-card p-5"
            >
              <div className="flex items-center justify-between">
                <div className="h-4 w-28 rounded bg-muted" />
                <div className="size-10 rounded-xl bg-muted" />
              </div>
              <div className="mt-6 h-9 w-20 rounded bg-muted" />
              <div className="mt-3 h-3 w-36 rounded bg-muted" />
            </div>
          ))}
        </section>
      )}

      {/* Error State */}
      {!loading && error && (
        <section className="rounded-2xl border border-destructive/30 bg-card p-8 text-center shadow-sm">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <Activity className="size-6" />
          </div>

          <h2 className="mt-4 text-lg font-semibold text-foreground">
            Unable to load dashboard
          </h2>

          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            {error}
          </p>

          <button
            type="button"
            onClick={() => void loadDashboard()}
            className="mt-5 rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            Try again
          </button>
        </section>
      )}

      {/* Dashboard Metrics */}
      {!loading && !error && dashboard && (
        <>
          <section>
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-foreground">
                  Dashboard Summary
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Key information based on your account permissions.
                </p>
              </div>

              <button
                type="button"
                onClick={() => void loadDashboard()}
                className="rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-muted"
              >
                Refresh
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {metrics.map((metric) => {
                const Icon = metric.icon

                return (
                  <Link
                    key={metric.label}
                    to={metric.href}
                    className="group rounded-2xl border border-border bg-card p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-primary/30 hover:shadow-md"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">
                          {metric.label}
                        </p>

                        <p className="mt-4 text-3xl font-bold tracking-tight text-foreground tabular-nums">
                          {metric.value.toLocaleString()}
                        </p>
                      </div>

                      <div
                        className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${metric.iconStyle}`}
                      >
                        <Icon className="size-5" />
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2">
                      <span className="text-xs text-muted-foreground">
                        {metric.description}
                      </span>

                      <span className="text-xs font-semibold text-primary opacity-0 transition-opacity group-hover:opacity-100">
                        View details →
                      </span>
                    </div>
                  </Link>
                )
              })}
            </div>
          </section>

          {metrics.length > 0 && metrics.every((metric) => metric.value === 0) && (
            <section className="rounded-2xl border border-dashed border-border bg-card px-6 py-8 text-center">
              <div className="mx-auto flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <UserRound className="size-5" />
              </div>

              <h2 className="mt-3 text-base font-semibold text-foreground">
                No dashboard activity yet
              </h2>

              <p className="mt-1 text-sm text-muted-foreground">
                Your dashboard will show information here when records become
                available.
              </p>
            </section>
          )}
        </>
      )}

      {/* No User / Unsupported Role */}
      {!loading && !error && !dashboard && (
        <section className="rounded-2xl border border-border bg-card p-8 text-center">
          <h2 className="text-lg font-semibold text-foreground">
            Dashboard unavailable
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            No dashboard information is available for this account.
          </p>
        </section>
      )}
    </div>
  )
}
