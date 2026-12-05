import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  CalendarCheck,
  CalendarClock,
  CalendarX,
  Clock,
  Plus,
  Search,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
import { PageHero } from '@/components/PageHero'
import { AppointmentStatusBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { useAuth } from '@/context/AuthContext'
import { appointmentsApi, doctorsApi, patientsApi } from '@/lib/api'
import {
  formatCurrency,
  formatDateTime,
  formatTimeOnly,
  toLocalDateTimeInputValue,
} from '@/lib/format'
import type {
  AppointmentResponse,
  AppointmentStatus,
  DoctorResponse,
  PatientResponse,
} from '@/types/hospital'

type StatusFilter = 'ALL' | AppointmentStatus

export function AppointmentsPage() {
  const { user } = useAuth()
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([])
  const [doctors, setDoctors] = useState<DoctorResponse[]>([])
  const [patients, setPatients] = useState<PatientResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL')
  const [query, setQuery] = useState('')

  const [open, setOpen] = useState(false)
  const [patientId, setPatientId] = useState('')
  const [doctorId, setDoctorId] = useState('')
  const [dateTime, setDateTime] = useState(() =>
    toLocalDateTimeInputValue(new Date(Date.now() + 60 * 60 * 1000))
  )
  const [reason, setReason] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const userRole = user?.role
  const canBook = userRole === 'ADMIN' || userRole === 'RECEPTIONIST' || userRole === 'PATIENT'
  const canListPatients =
    userRole === 'ADMIN' || userRole === 'RECEPTIONIST' || userRole === 'DOCTOR'

  const loadAll = useCallback(async () => {
    setLoading(true)
    try {
      const [appts, docs, pts] = await Promise.all([
        appointmentsApi.list(),
        doctorsApi.list().catch(() => []),
        canListPatients ? patientsApi.list().catch(() => []) : Promise.resolve([]),
      ])
      setAppointments(appts)
      setDoctors(docs)
      setPatients(pts)

      if (userRole === 'PATIENT' && appts.length > 0 && !patientId) {
        setPatientId(String(appts[0].patientId))
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load appointments.')
    } finally {
      setLoading(false)
    }
  }, [canListPatients, patientId, userRole])

  useEffect(() => {
    void loadAll()
  }, [loadAll])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return appointments
      .filter((a) => (statusFilter === 'ALL' ? true : a.status === statusFilter))
      .filter((a) => {
        if (!q) return true
        return (
          a.patientName.toLowerCase().includes(q) ||
          a.doctorName.toLowerCase().includes(q) ||
          a.departmentName.toLowerCase().includes(q) ||
          a.reason.toLowerCase().includes(q)
        )
      })
      .sort((a, b) => b.appointmentDateTime.localeCompare(a.appointmentDateTime))
  }, [appointments, query, statusFilter])

  const counts = useMemo(() => {
    return {
      total: appointments.length,
      scheduled: appointments.filter((a) => a.status === 'SCHEDULED').length,
      completed: appointments.filter((a) => a.status === 'COMPLETED').length,
      cancelled: appointments.filter((a) => a.status === 'CANCELLED').length,
    }
  }, [appointments])

  async function handleCreate(e: FormEvent) {
    e.preventDefault()
    if (!patientId || !doctorId || !dateTime || !reason.trim()) {
      toast.error('Please fill in patient, doctor, date/time, and reason.')
      return
    }
    const isoDateTime = dateTime.length === 16 ? `${dateTime}:00` : dateTime
    setSubmitting(true)
    try {
      await appointmentsApi.create({
        patientId: Number(patientId),
        doctorId: Number(doctorId),
        appointmentDateTime: isoDateTime,
        reason: reason.trim(),
      })
      toast.success('Appointment scheduled.')
      setOpen(false)
      setReason('')
      void loadAll()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not schedule appointment.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleStatus(id: number, status: AppointmentStatus) {
    try {
      await appointmentsApi.updateStatus(id, status)
      toast.success(`Appointment ${status.toLowerCase()}.`)
      void loadAll()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Status update failed.')
    }
  }

  async function handleDelete(id: number) {
    try {
      await appointmentsApi.remove(id)
      toast.success('Appointment deleted.')
      void loadAll()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not delete appointment.')
    }
  }

  const selectedPatientLabel = useMemo(() => {
    const found = patients.find((p) => String(p.id) === patientId)
    return found ? `${found.fullName} (#${found.id})` : 'Select patient'
  }, [patientId, patients])

  const selectedDoctorLabel = useMemo(() => {
    const found = doctors.find((d) => String(d.id) === doctorId)
    return found
      ? `${found.fullName} — ${found.departmentName} (${formatCurrency(found.consultationFee)})`
      : 'Select doctor'
  }, [doctorId, doctors])

  return (
    <div className="space-y-5 pb-6">
      <PageHero
        pillLabel="30-min Consultation Windows · Live"
        title="Schedule"
        subtitle="Outpatient appointments, conflict-free booking, and real-time visit status tracking."
        actions={
          canBook ? (
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="inline-flex items-center gap-2.5 rounded-full bg-white py-1.5 pr-1.5 pl-4 text-xs font-semibold text-[#0f2a2e] shadow-xs transition-colors hover:bg-white/90"
            >
              <span>Book Appointment</span>
              <span className="flex size-6 items-center justify-center rounded-full bg-[#0f5e63] text-white">
                <Plus className="size-3.5" />
              </span>
            </button>
          ) : null
        }
        kpis={[
          {
            label: 'Total Visits',
            value: counts.total,
            unit: 'logged',
            badge: 'All slots',
            badgeTone: 'neutral',
            icon: <CalendarClock className="size-3.5" />,
            spark: [4, 5, 6, 7, 6, 8, 9, 10],
          },
          {
            label: 'Scheduled',
            value: counts.scheduled,
            unit: 'upcoming',
            badge: 'Active queue',
            badgeTone: 'positive',
            icon: <Clock className="size-3.5" />,
            spark: [5, 6, 5, 7, 8, 7, 8, 9],
          },
          {
            label: 'Completed',
            value: counts.completed,
            unit: 'consultations',
            badge: 'Closed',
            badgeTone: 'positive',
            icon: <CalendarCheck className="size-3.5" />,
            spark: [3, 4, 5, 5, 6, 7, 7, 8],
          },
          {
            label: 'Cancelled',
            value: counts.cancelled,
            unit: 'released',
            badge: counts.cancelled > 0 ? `${counts.cancelled} open` : 'None',
            badgeTone: counts.cancelled > 0 ? 'danger' : 'neutral',
            icon: <CalendarX className="size-3.5" />,
            spark: [2, 1, 2, 1, 1, 2, 1, 1],
          },
        ]}
      />

      <section className="rounded-3xl border border-border bg-card p-5 shadow-xs">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-xl bg-muted text-primary">
              <CalendarClock className="size-4" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-foreground">Appointment Queue</h2>
              <p className="text-xs text-muted-foreground">
                Showing {filtered.length} of {appointments.length} appointment{appointments.length === 1 ? '' : 's'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex rounded-full bg-muted p-0.5 text-xs">
              {(['ALL', 'SCHEDULED', 'COMPLETED', 'CANCELLED'] as StatusFilter[]).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-full px-3 py-1 font-medium transition-colors ${
                    statusFilter === st
                      ? 'bg-[#0f2a2e] text-white'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {st === 'ALL' ? 'All' : st.charAt(0) + st.slice(1).toLowerCase()}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                placeholder="Search patient, doctor, reason..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="h-8 w-full rounded-full border border-border bg-muted/40 pr-3 pl-8 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
              />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="py-12 text-center text-sm text-muted-foreground">
            Loading appointments...
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">
            No appointments match the current filters.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Window</TableHead>
                <TableHead>Patient</TableHead>
                <TableHead>Doctor</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((appt) => (
                <TableRow key={appt.id}>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    #{appt.id}
                  </TableCell>
                  <TableCell className="font-mono text-xs tabular-nums">
                    <div className="font-medium text-foreground">
                      {formatDateTime(appt.appointmentDateTime)}
                    </div>
                    <div className="text-muted-foreground">
                      ends {formatTimeOnly(appt.endDateTime)}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="font-medium text-foreground">{appt.patientName}</div>
                    <div className="text-xs text-muted-foreground">
                      ID #{appt.patientId} · {appt.patientEmail}
                    </div>
                  </TableCell>
                  <TableCell>{appt.doctorName}</TableCell>
                  <TableCell>
                    <span className="inline-flex rounded-full bg-muted px-2.5 py-0.5 text-xs text-foreground">
                      {appt.departmentName}
                    </span>
                  </TableCell>
                  <TableCell className="max-w-[220px] truncate text-muted-foreground">
                    {appt.reason}
                  </TableCell>
                  <TableCell>
                    <AppointmentStatusBadge status={appt.status} />
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1.5">
                      {appt.status === 'SCHEDULED' &&
                        (user?.role === 'ADMIN' ||
                          user?.role === 'RECEPTIONIST' ||
                          user?.role === 'DOCTOR') && (
                          <button
                            type="button"
                            onClick={() => handleStatus(appt.id, 'COMPLETED')}
                            className="rounded-full bg-[#0f5e63] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#0c4d52]"
                          >
                            Complete
                          </button>
                        )}
                      {appt.status === 'SCHEDULED' &&
                        (user?.role === 'ADMIN' ||
                          user?.role === 'RECEPTIONIST' ||
                          user?.role === 'PATIENT') && (
                          <button
                            type="button"
                            onClick={() => handleStatus(appt.id, 'CANCELLED')}
                            className="rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100"
                          >
                            Cancel
                          </button>
                        )}
                      {user?.role === 'ADMIN' && (
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          className="rounded-full text-muted-foreground hover:text-destructive"
                          aria-label={`Delete appointment ${appt.id}`}
                          onClick={() => handleDelete(appt.id)}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Book appointment</DialogTitle>
            <DialogDescription>
              Select a future slot. Each appointment reserves a 30-minute window.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            {canListPatients ? (
              <div className="space-y-1.5">
                <Label>Patient</Label>
                <Select
                  value={patientId}
                  onValueChange={(val) => setPatientId(val ?? '')}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue>{selectedPatientLabel}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {patients.map((p) => (
                      <SelectItem key={p.id} value={String(p.id)}>
                        {p.fullName} (#{p.id})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label htmlFor="appt-patient-id">Your Patient ID</Label>
                <Input
                  id="appt-patient-id"
                  type="number"
                  min={1}
                  required
                  placeholder="e.g. 1"
                  value={patientId}
                  onChange={(e) => setPatientId(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  Provided by reception when your patient profile is registered.
                </p>
              </div>
            )}

            <div className="space-y-1.5">
              <Label>Doctor</Label>
              <Select
                value={doctorId}
                onValueChange={(val) => setDoctorId(val ?? '')}
              >
                <SelectTrigger className="w-full">
                  <SelectValue>{selectedDoctorLabel}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {doctors.map((d) => (
                    <SelectItem key={d.id} value={String(d.id)}>
                      {d.fullName} — {d.departmentName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="appt-datetime">Date &amp; time</Label>
              <Input
                id="appt-datetime"
                type="datetime-local"
                required
                value={dateTime}
                onChange={(e) => setDateTime(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="appt-reason">Reason for visit</Label>
              <Textarea
                id="appt-reason"
                rows={3}
                maxLength={500}
                required
                placeholder="Follow-up consultation, lab review, or symptoms"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Scheduling...' : 'Confirm booking'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
