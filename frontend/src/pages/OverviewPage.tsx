import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  BedDouble,
  HeartPulse,
  MoreHorizontal,
  Phone,
  Pill,
  Plus,
  SlidersHorizontal,
  Stethoscope,
  UserCheck,
  Users,
  Wind,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  AdmissionsLollipopChart,
  BedOccupancyArcGauge,
  InpatientFlowBarChart,
  MiniSparkBars,
  type AdmissionPoint,
  type FlowPoint,
} from '@/components/OverviewCharts'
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
import { Textarea } from '@/components/ui/textarea'
import { useAuth } from '@/context/AuthContext'
import { appointmentsApi, doctorsApi, patientsApi } from '@/lib/api'
import type { DoctorResponse, Gender } from '@/types/hospital'

type Timeframe = 'Day' | 'Week' | 'Month'

const ADMISSIONS_SERIES: Record<Timeframe, { total: string; delta: string; points: AdmissionPoint[] }> = {
  Day: {
    total: '2,480',
    delta: '+8.2% vs yesterday',
    points: [
      { label: '08:00', value: 130, category: 'Outpatient' },
      { label: '09:00', value: 185, category: 'Emergency' },
      { label: '10:00', value: 245, category: 'Inpatient' },
      { label: '11:00', value: 290, category: 'Outpatient' },
      { label: '12:00', value: 335, category: 'Emergency' },
      { label: '13:00', value: 412, category: 'Inpatient', isPeak: true },
      { label: '14:00', value: 365, category: 'Outpatient' },
      { label: '15:00', value: 310, category: 'Emergency' },
      { label: '16:00', value: 270, category: 'Inpatient' },
      { label: '17:00', value: 215, category: 'Outpatient' },
      { label: '18:00', value: 155, category: 'Emergency' },
    ],
  },
  Week: {
    total: '16,420',
    delta: '+4.9% vs last week',
    points: [
      { label: 'Mon', value: 340, category: 'Inpatient' },
      { label: 'Tue', value: 390, category: 'Outpatient' },
      { label: 'Wed', value: 430, category: 'Inpatient', isPeak: true },
      { label: 'Thu', value: 375, category: 'Emergency' },
      { label: 'Fri', value: 405, category: 'Outpatient' },
      { label: 'Sat', value: 295, category: 'Emergency' },
      { label: 'Sun', value: 250, category: 'Inpatient' },
    ],
  },
  Month: {
    total: '68,910',
    delta: '+6.1% vs last month',
    points: [
      { label: 'W1', value: 320, category: 'Inpatient' },
      { label: 'W2', value: 380, category: 'Outpatient' },
      { label: 'W3', value: 428, category: 'Inpatient', isPeak: true },
      { label: 'W4', value: 396, category: 'Emergency' },
    ],
  },
}

const FLOW_POINTS: FlowPoint[] = [
  { label: '09:00', admitted: 620, discharged: 460 },
  { label: '11:00', admitted: 940, discharged: 710 },
  { label: '13:00', admitted: 1380, discharged: 1090, highlight: true },
  { label: '15:00', admitted: 890, discharged: 670 },
  { label: '17:00', admitted: 760, discharged: 620 },
]

export function OverviewPage() {
  const { user, isPreview } = useAuth()
  const [timeframe, setTimeframe] = useState<Timeframe>('Day')
  const [liveTime, setLiveTime] = useState(() => new Date())
  const [doctors, setDoctors] = useState<DoctorResponse[]>([])
  const [patientCount, setPatientCount] = useState(0)
  const [appointmentCount, setAppointmentCount] = useState(0)

  const [criticalAlerts, setCriticalAlerts] = useState(6)
  const [urgentAlerts, setUrgentAlerts] = useState(2)
  const [icuFree, setIcuFree] = useState(5)
  const [criticalWaiting, setCriticalWaiting] = useState(2)
  const [inpatientsCount, setInpatientsCount] = useState(1200)
  const [admittedToday, setAdmittedToday] = useState(18)

  const [alertOpen, setAlertOpen] = useState(false)
  const [alertTitle, setAlertTitle] = useState('')
  const [alertSeverity, setAlertSeverity] = useState<'Urgent' | 'Standard'>('Urgent')

  const [admitOpen, setAdmitOpen] = useState(false)
  const [admitEmail, setAdmitEmail] = useState('')
  const [admitPhone, setAdmitPhone] = useState('')
  const [admitGender, setAdmitGender] = useState<Gender>('FEMALE')
  const [admitBlood, setAdmitBlood] = useState('O+')
  const [admitting, setAdmitting] = useState(false)

  const [assignOpen, setAssignOpen] = useState(false)

  useEffect(() => {
    const id = window.setInterval(() => setLiveTime(new Date()), 30000)
    return () => window.clearInterval(id)
  }, [])

  const loadLiveContext = useCallback(async () => {
    const [docs, appts, pts] = await Promise.all([
      doctorsApi.list().catch(() => []),
      appointmentsApi.list().catch(() => []),
      user?.role === 'PATIENT' ? Promise.resolve([]) : patientsApi.list().catch(() => []),
    ])
    setDoctors(docs)
    setAppointmentCount(appts.length)
    setPatientCount(pts.length)
  }, [user?.role])

  useEffect(() => {
    void loadLiveContext()
  }, [loadLiveContext])

  const formattedClock = useMemo(() => {
    const datePart = new Intl.DateTimeFormat('en-GB', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(liveTime)
    const timePart = new Intl.DateTimeFormat('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(liveTime)
    return `${datePart} · ${timePart}`
  }, [liveTime])

  const greetingName = useMemo(() => {
    if (!user) return 'Doctor'
    const prefix = user.email.split('@')[0]
    const clean = prefix.replace(/^dr\./i, '').replace(/[._]/g, ' ')
    const titled = clean.charAt(0).toUpperCase() + clean.slice(1)
    return user.role === 'DOCTOR' ? `Dr. ${titled}` : titled
  }, [user])

  const totalBeds = 1556
  const occupiedBeds = 1244 + (admittedToday - 18)
  const occupancyPct = Math.round((occupiedBeds / totalBeds) * 100)
  const availableBeds = Math.max(0, totalBeds - occupiedBeds)
  const series = ADMISSIONS_SERIES[timeframe]

  const staffRows = useMemo(() => {
    if (doctors.length >= 2) {
      return doctors.slice(0, 2).map((d, idx) => ({
        name: d.fullName,
        unit: `${d.departmentName} · ${idx === 0 ? 'Ward B' : 'OR 2'}`,
        status: idx === 0 ? 'Available' : 'In surgery',
        available: idx === 0,
      }))
    }
    return [
      { name: 'Dr. Esther Howard', unit: 'Cardiology · Ward B', status: 'Available', available: true },
      { name: 'Dr. Darlene Robertson', unit: 'Emergency · OR 2', status: 'In surgery', available: false },
    ]
  }, [doctors])

  function handleCreateAlert(e: FormEvent) {
    e.preventDefault()
    if (!alertTitle.trim()) return
    setCriticalAlerts((c) => c + 1)
    if (alertSeverity === 'Urgent') {
      setUrgentAlerts((u) => u + 1)
    }
    toast.success(`Alert created: ${alertTitle.trim()}`)
    setAlertTitle('')
    setAlertOpen(false)
  }

  async function handleAdmitPatient(e: FormEvent) {
    e.preventDefault()
    if (!admitEmail.trim()) {
      toast.error('Patient email is required.')
      return
    }
    setAdmitting(true)
    try {
      if (user?.role === 'ADMIN' || user?.role === 'RECEPTIONIST') {
        await patientsApi.create({
          email: admitEmail.trim(),
          phone: admitPhone.trim(),
          dateOfBirth: '',
          gender: admitGender,
          address: 'Admitted via Hospital Overview',
          bloodGroup: admitBlood.trim(),
        })
      }
      setInpatientsCount((c) => c + 1)
      setAdmittedToday((a) => a + 1)
      toast.success(`Patient admitted (${admitEmail.trim()}).`)
      setAdmitEmail('')
      setAdmitPhone('')
      setAdmitOpen(false)
      void loadLiveContext()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not admit patient.')
    } finally {
      setAdmitting(false)
    }
  }

  function handleAssignIcuBed() {
    if (icuFree <= 0 || criticalWaiting <= 0) {
      toast.info('No pending ICU assignments.')
      setAssignOpen(false)
      return
    }
    setIcuFree((f) => Math.max(0, f - 1))
    setCriticalWaiting((w) => Math.max(0, w - 1))
    toast.success('ICU bed assigned and critical care team notified.')
    setAssignOpen(false)
  }

  return (
    <div className="space-y-5 pb-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs text-white/90">
            <span className="size-1.5 rounded-full bg-emerald-400" />
            <span>Live · {formattedClock}</span>
            {isPreview && <span className="text-white/65">· Preview</span>}
          </div>
          <h1 className="mt-3 text-3xl font-normal tracking-tight text-white">
            Hospital Overview
          </h1>
          <p className="mt-1 text-sm text-white/75">
            Good morning, {greetingName} — here&apos;s how every ward is doing right now
            {appointmentCount > 0 ? ` (${appointmentCount} active visits, ${patientCount} registered patients).` : '.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setAlertOpen(true)}
            className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-medium text-white backdrop-blur-sm transition-colors hover:bg-white/20"
          >
            <AlertTriangle className="size-3.5" />
            <span>Create Alert</span>
          </button>

          <button
            type="button"
            onClick={() => setAdmitOpen(true)}
            className="inline-flex items-center gap-2.5 rounded-full bg-white py-1.5 pr-1.5 pl-4 text-xs font-semibold text-[#0f2a2e] shadow-xs transition-colors hover:bg-white/90"
          >
            <span>Admit Patient</span>
            <span className="flex size-6 items-center justify-center rounded-full bg-[#0f5e63] text-white">
              <Plus className="size-3.5" />
            </span>
          </button>
        </div>
      </div>

      {/* 4 Glassmorphic KPI Cards */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-white/20 bg-white/12 p-4 text-white backdrop-blur-md">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-white/85">
              <span className="flex size-6 items-center justify-center rounded-lg bg-white/15">
                <Users className="size-3.5" />
              </span>
              <span>Total Patients</span>
            </div>
            <span className="rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-medium text-emerald-200">
              ↗ +8.2%
            </span>
          </div>
          <div className="mt-3 flex items-end justify-between gap-2">
            <div>
              <span className="text-2xl font-semibold tabular-nums">
                {(2480 + (admittedToday - 18)).toLocaleString()}
              </span>
              <span className="ml-1.5 text-xs text-white/70">today</span>
            </div>
            <MiniSparkBars values={[4, 6, 5, 7, 8, 6, 9, 10, 8, 11]} />
          </div>
        </div>

        <div className="rounded-2xl border border-white/20 bg-white/12 p-4 text-white backdrop-blur-md">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-white/85">
              <span className="flex size-6 items-center justify-center rounded-lg bg-white/15">
                <BedDouble className="size-3.5" />
              </span>
              <span>Bed Occupancy</span>
            </div>
            <span className="rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-medium text-emerald-200">
              ↗ {availableBeds} left
            </span>
          </div>
          <div className="mt-3 flex items-end justify-between gap-2">
            <div>
              <span className="text-2xl font-semibold tabular-nums">{occupancyPct}%</span>
              <span className="ml-1.5 text-xs text-white/70">
                of {totalBeds.toLocaleString()}
              </span>
            </div>
            <MiniSparkBars values={[7, 7, 8, 9, 8, 9, 10, 9, 10, 10]} />
          </div>
        </div>

        <div className="rounded-2xl border border-white/20 bg-white/12 p-4 text-white backdrop-blur-md">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-white/85">
              <span className="flex size-6 items-center justify-center rounded-lg bg-white/15">
                <HeartPulse className="size-3.5" />
              </span>
              <span>Active Inpatients</span>
            </div>
            <span className="rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-medium text-emerald-200">
              ↗ +{admittedToday - 11} net
            </span>
          </div>
          <div className="mt-3 flex items-end justify-between gap-2">
            <div>
              <span className="text-2xl font-semibold tabular-nums">
                {inpatientsCount.toLocaleString()}
              </span>
              <span className="ml-1.5 text-xs text-white/70">admitted</span>
            </div>
            <MiniSparkBars values={[5, 6, 6, 7, 8, 7, 9, 9, 10, 11]} />
          </div>
        </div>

        <div className="rounded-2xl border border-white/20 bg-white/12 p-4 text-white backdrop-blur-md">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-white/85">
              <span className="flex size-6 items-center justify-center rounded-lg bg-white/15">
                <AlertTriangle className="size-3.5" />
              </span>
              <span>Critical Alerts</span>
            </div>
            <span className="rounded-full bg-rose-500/85 px-2 py-0.5 text-[11px] font-medium text-white">
              {urgentAlerts} urgent
            </span>
          </div>
          <div className="mt-3 flex items-end justify-between gap-2">
            <div>
              <span className="text-2xl font-semibold tabular-nums">
                {String(criticalAlerts).padStart(2, '0')}
              </span>
              <span className="ml-1.5 text-xs text-white/70">open</span>
            </div>
            <MiniSparkBars values={[3, 4, 2, 5, 3, 4, 3, 2, 4, 6]} />
          </div>
        </div>
      </div>

      {/* Row 2: Patient Admissions, Bed Occupancy, Critical Care */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="rounded-3xl border border-border bg-card p-5 shadow-xs lg:col-span-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex size-8 items-center justify-center rounded-xl bg-muted text-primary">
                <Activity className="size-4" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-foreground">Patient Admissions</h2>
                <p className="text-xs text-muted-foreground">
                  Inpatient · Emergency · Outpatient
                </p>
              </div>
            </div>

            <div className="flex rounded-full bg-muted p-0.5 text-xs">
              {(['Day', 'Week', 'Month'] as Timeframe[]).map((tf) => (
                <button
                  key={tf}
                  type="button"
                  onClick={() => setTimeframe(tf)}
                  className={`rounded-full px-2.5 py-1 font-medium transition-colors ${
                    timeframe === tf
                      ? 'bg-[#0f2a2e] text-white'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {tf}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-baseline gap-2.5">
            <span className="text-2xl font-semibold tabular-nums text-foreground">
              {series.total}
            </span>
            <span className="text-xs text-muted-foreground">patients</span>
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
              ↗ {series.delta}
            </span>
          </div>

          <div className="mt-3 flex items-center gap-4 text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-[#0d9488]" />
              Inpatient
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-[#8b5cf6]" />
              Emergency
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-[#d97706]" />
              Outpatient
            </span>
          </div>

          <AdmissionsLollipopChart points={series.points} />
        </section>

        <section className="flex flex-col justify-between rounded-3xl border border-border bg-card p-5 shadow-xs lg:col-span-3">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex size-8 items-center justify-center rounded-xl bg-muted text-primary">
                <BedDouble className="size-4" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-foreground">Bed Occupancy</h2>
                <p className="text-xs text-muted-foreground">
                  Total capacity {totalBeds.toLocaleString()} beds
                </p>
              </div>
            </div>
            <Link
              to="/departments"
              aria-label="View facilities"
              className="rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <MoreHorizontal className="size-4" />
            </Link>
          </div>

          <div className="my-4">
            <BedOccupancyArcGauge percentage={occupancyPct} />
          </div>

          <div className="grid grid-cols-3 divide-x divide-border border-t border-border pt-3 text-center">
            <div>
              <div className="flex items-center justify-center gap-1 text-[11px] text-muted-foreground">
                <span className="size-1.5 rounded-full bg-primary" />
                Occupied
              </div>
              <div className="mt-0.5 text-sm font-semibold tabular-nums">
                {occupiedBeds.toLocaleString()}
              </div>
            </div>
            <div>
              <div className="flex items-center justify-center gap-1 text-[11px] text-muted-foreground">
                <span className="size-1.5 rounded-full bg-emerald-500" />
                Available
              </div>
              <div className="mt-0.5 text-sm font-semibold tabular-nums">{availableBeds}</div>
            </div>
            <div>
              <div className="flex items-center justify-center gap-1 text-[11px] text-muted-foreground">
                <span className="size-1.5 rounded-full bg-rose-500" />
                ICU free
              </div>
              <div className="mt-0.5 text-sm font-semibold tabular-nums">{icuFree} / 40</div>
            </div>
          </div>
        </section>

        <section className="critical-care-bg flex flex-col justify-between rounded-3xl p-5 text-white shadow-xs lg:col-span-4">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex size-8 items-center justify-center rounded-xl bg-white/10">
                <HeartPulse className="size-4" />
              </span>
              <div>
                <h2 className="text-sm font-semibold">Critical Care</h2>
                <p className="text-xs text-white/70">ICU, ventilators &amp; supplies</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-medium">
              <span className="size-1.5 rounded-full bg-rose-400" />
              Live
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-white/15 bg-white/10 p-3">
              <div className="flex items-center justify-between">
                <span className="text-lg font-semibold tabular-nums">{icuFree} / 40</span>
                <BedDouble className="size-4 text-white/65" />
              </div>
              <div className="mt-1 text-[11px] text-white/75">ICU beds available</div>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 p-3">
              <div className="flex items-center justify-between">
                <span className="text-lg font-semibold tabular-nums">3 low</span>
                <Pill className="size-4 text-violet-200" />
              </div>
              <div className="mt-1 text-[11px] text-white/75">Critical medications</div>
            </div>
          </div>

          <div className="mt-4 space-y-3 text-xs">
            <div>
              <div className="mb-1.5 flex items-center justify-between text-white/85">
                <span className="flex items-center gap-1.5">
                  <Wind className="size-3.5 text-white/70" />
                  Ventilator usage
                </span>
                <span className="font-mono tabular-nums">32 / 35</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: '91%',
                    background: 'linear-gradient(90deg, #a855f7 0%, #38bdf8 100%)',
                  }}
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between text-white/85">
                <span className="flex items-center gap-1.5">
                  <Activity className="size-3.5 text-white/70" />
                  Oxygen supply
                </span>
                <span className="font-mono tabular-nums">95%</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: '95%',
                    background: 'linear-gradient(90deg, #14b8a6 0%, #34d399 100%)',
                  }}
                />
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between gap-2 rounded-2xl bg-white px-3.5 py-2.5 text-[#0f2a2e]">
            <div className="flex items-center gap-2.5">
              <span className="flex size-7 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
                <AlertTriangle className="size-4" />
              </span>
              <div>
                <div className="text-xs font-semibold">
                  {criticalWaiting} critical patient{criticalWaiting === 1 ? '' : 's'}
                </div>
                <div className="text-[11px] text-slate-500">
                  {criticalWaiting > 0 ? 'Need ICU beds · flagged 13:00' : 'All ICU requests assigned'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setAssignOpen(true)}
              className="rounded-full bg-[#0f2a2e] px-3 py-1 text-xs font-medium text-white transition-colors hover:bg-[#194248]"
            >
              Assign →
            </button>
          </div>
        </section>
      </div>

      {/* Row 3: Inpatients, Staff on Duty, Inpatient Flow */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="flex flex-col justify-between rounded-3xl border border-border bg-card p-5 shadow-xs lg:col-span-4">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex size-8 items-center justify-center rounded-xl bg-muted text-primary">
                <Users className="size-4" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-foreground">Inpatients</h2>
                <p className="text-xs text-muted-foreground">Live ward census</p>
              </div>
            </div>
            <div className="flex items-center gap-1 text-muted-foreground">
              <Link
                to="/patients"
                aria-label="Filter inpatients"
                className="rounded-full p-1 hover:bg-muted hover:text-foreground"
              >
                <SlidersHorizontal className="size-3.5" />
              </Link>
              <Link
                to="/patients"
                aria-label="View all patients"
                className="rounded-full p-1 hover:bg-muted hover:text-foreground"
              >
                <MoreHorizontal className="size-4" />
              </Link>
            </div>
          </div>

          <div className="mt-4">
            <span className="text-2xl font-semibold tabular-nums">
              {inpatientsCount.toLocaleString()}
            </span>
            <span className="ml-2 text-xs text-muted-foreground">active patients</span>
          </div>

          <div className="mt-3 flex h-2.5 gap-1 overflow-hidden rounded-full">
            <div className="h-full rounded-full bg-[#14848a]" style={{ width: '84%' }} />
            <div className="h-full rounded-full bg-amber-400" style={{ width: '10%' }} />
            <div className="h-full rounded-full bg-rose-500" style={{ width: '6%' }} />
          </div>

          <div className="mt-3 grid grid-cols-3 text-xs">
            <div>
              <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <span className="size-1.5 rounded-full bg-[#14848a]" />
                Stable
              </div>
              <div className="mt-0.5 font-semibold tabular-nums">
                {(1005 + (admittedToday - 18)).toLocaleString()}
              </div>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <span className="size-1.5 rounded-full bg-amber-400" />
                Serious
              </div>
              <div className="mt-0.5 font-semibold tabular-nums">120</div>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <span className="size-1.5 rounded-full bg-rose-500" />
                Critical
              </div>
              <div className="mt-0.5 font-semibold tabular-nums">75</div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2">
            <div className="flex items-center gap-2 rounded-xl bg-muted/70 px-2.5 py-2">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[#0f5e63] text-white">
                <ArrowDownLeft className="size-3.5" />
              </span>
              <div className="min-w-0">
                <div className="text-xs font-semibold tabular-nums">{admittedToday}</div>
                <div className="truncate text-[10px] text-muted-foreground">Admitted</div>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-muted/70 px-2.5 py-2">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-700">
                <ArrowUpRight className="size-3.5" />
              </span>
              <div className="min-w-0">
                <div className="text-xs font-semibold tabular-nums">11</div>
                <div className="truncate text-[10px] text-muted-foreground">Discharged</div>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-muted/70 px-2.5 py-2">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <Plus className="size-3.5" />
              </span>
              <div className="min-w-0">
                <div className="text-xs font-semibold tabular-nums">
                  +{admittedToday - 11}
                </div>
                <div className="truncate text-[10px] text-muted-foreground">Net change</div>
              </div>
            </div>
          </div>
        </section>

        <section className="flex flex-col justify-between rounded-3xl border border-border bg-card p-5 shadow-xs lg:col-span-4">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex size-8 items-center justify-center rounded-xl bg-muted text-primary">
                <Stethoscope className="size-4" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-foreground">Staff on Duty</h2>
                <p className="text-xs text-muted-foreground">
                  66 on shift · Morning (08–16)
                </p>
              </div>
            </div>
            <Link
              to="/doctors"
              className="flex items-center -space-x-1.5 text-[10px] font-semibold"
            >
              <span className="flex size-6 items-center justify-center rounded-full border border-white bg-slate-200 text-slate-700">
                EH
              </span>
              <span className="flex size-6 items-center justify-center rounded-full border border-white bg-teal-100 text-teal-800">
                DR
              </span>
              <span className="flex size-6 items-center justify-center rounded-full border border-white bg-[#0f2a2e] text-white">
                +63
              </span>
            </Link>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl bg-[#f3efff] p-3">
              <div className="flex items-center justify-between text-[11px] text-violet-900/75">
                <span>Doctors</span>
                <Stethoscope className="size-3.5 text-violet-600" />
              </div>
              <div className="mt-1.5 text-lg font-semibold tabular-nums text-foreground">
                {doctors.length > 0 ? doctors.length + 10 : 12}
              </div>
            </div>

            <div className="rounded-2xl bg-[#e7f7f5] p-3">
              <div className="flex items-center justify-between text-[11px] text-teal-900/75">
                <span>Nurses</span>
                <Activity className="size-3.5 text-teal-600" />
              </div>
              <div className="mt-1.5 text-lg font-semibold tabular-nums text-foreground">
                34
              </div>
            </div>

            <div className="rounded-2xl bg-[#fff4e6] p-3">
              <div className="flex items-center justify-between text-[11px] text-amber-900/75">
                <span>Support</span>
                <UserCheck className="size-3.5 text-amber-600" />
              </div>
              <div className="mt-1.5 text-lg font-semibold tabular-nums text-foreground">
                20
              </div>
            </div>
          </div>

          <div className="mt-4 space-y-2">
            {staffRows.map((member) => (
              <div
                key={member.name}
                className="flex items-center justify-between rounded-2xl border border-border bg-muted/40 px-3 py-2"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white text-xs font-semibold text-primary ring-1 ring-border">
                    {member.name
                      .replace(/^Dr\.\s*/i, '')
                      .split(' ')
                      .map((p) => p[0])
                      .join('')
                      .slice(0, 2)}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-foreground">
                      {member.name}
                    </div>
                    <div className="truncate text-[11px] text-muted-foreground">
                      {member.unit}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                      member.available
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    ● {member.status}
                  </span>
                  <button
                    type="button"
                    aria-label={`Call ${member.name}`}
                    onClick={() => toast.info(`Paging ${member.name} on internal extension`)}
                    className="flex size-7 items-center justify-center rounded-full border border-border bg-white text-muted-foreground hover:text-foreground"
                  >
                    <Phone className="size-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="flex flex-col justify-between rounded-3xl border border-border bg-card p-5 shadow-xs lg:col-span-4">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex size-8 items-center justify-center rounded-xl bg-muted text-primary">
                <Activity className="size-4" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-foreground">Inpatient Flow</h2>
                <p className="text-xs text-muted-foreground">
                  Admitted vs discharged, today
                </p>
              </div>
            </div>
            <Link
              to="/appointments"
              aria-label="Open schedule"
              className="rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <MoreHorizontal className="size-4" />
            </Link>
          </div>

          <div className="mt-3 flex items-center gap-4 text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-[#0f766e]" />
              Admitted
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-[#8b5cf6]" />
              Discharged
            </span>
          </div>

          <InpatientFlowBarChart points={FLOW_POINTS} />
        </section>
      </div>

      {/* Create Alert Dialog */}
      <Dialog open={alertOpen} onOpenChange={setAlertOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create ward alert</DialogTitle>
            <DialogDescription>
              Flag an urgent clinical or operational notice for on-duty staff.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateAlert} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="alert-title">Alert message</Label>
              <Textarea
                id="alert-title"
                required
                rows={3}
                placeholder="ICU Ward B oxygen pressure check requested"
                value={alertTitle}
                onChange={(e) => setAlertTitle(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Severity</Label>
              <Select
                value={alertSeverity}
                onValueChange={(v) => setAlertSeverity((v as 'Urgent' | 'Standard') ?? 'Urgent')}
              >
                <SelectTrigger className="w-full">
                  <SelectValue>{alertSeverity}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Urgent">Urgent</SelectItem>
                  <SelectItem value="Standard">Standard</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAlertOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Publish alert</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Admit Patient Dialog */}
      <Dialog open={admitOpen} onOpenChange={setAdmitOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Admit patient</DialogTitle>
            <DialogDescription>
              Register an incoming patient profile and update live ward census.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAdmitPatient} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="admit-email">Patient account email</Label>
              <Input
                id="admit-email"
                type="email"
                required
                placeholder="patient@example.com"
                value={admitEmail}
                onChange={(e) => setAdmitEmail(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Gender</Label>
                <Select
                  value={admitGender}
                  onValueChange={(v) => setAdmitGender((v as Gender) ?? 'FEMALE')}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue>{admitGender}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="FEMALE">FEMALE</SelectItem>
                    <SelectItem value="MALE">MALE</SelectItem>
                    <SelectItem value="OTHER">OTHER</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="admit-blood">Blood group</Label>
                <Input
                  id="admit-blood"
                  value={admitBlood}
                  onChange={(e) => setAdmitBlood(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="admit-phone">Contact phone</Label>
              <Input
                id="admit-phone"
                placeholder="+880 1711-000000"
                value={admitPhone}
                onChange={(e) => setAdmitPhone(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAdmitOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={admitting}>
                {admitting ? 'Admitting...' : 'Confirm admission'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Assign ICU Bed Dialog */}
      <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Assign ICU bed</DialogTitle>
            <DialogDescription>
              {icuFree} of 40 ICU beds are currently available. Assign the next flagged critical patient?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setAssignOpen(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={handleAssignIcuBed}>
              Assign next bed
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
