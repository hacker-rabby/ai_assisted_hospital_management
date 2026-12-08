import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  Droplet,
  FileText,
  Pencil,
  Pill,
  Plus,
  Search,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react'
import { toast } from 'sonner'
import { PageHero } from '@/components/PageHero'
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useAuth } from '@/context/AuthContext'
import { medicalRecordsApi, patientsApi, prescriptionsApi } from '@/lib/api'
import { formatDateOnly, formatDateTime, formatGenderLabel } from '@/lib/format'
import type {
  Gender,
  MedicalRecordResponse,
  PatientResponse,
  PrescriptionResponse,
} from '@/types/hospital'

type GenderFilter = 'ALL' | Gender

export function PatientsPage() {
  const { user } = useAuth()
  const canEdit = user?.role === 'ADMIN' || user?.role === 'RECEPTIONIST'
  const canDelete = user?.role === 'ADMIN'
  const canViewChart = user?.role === 'ADMIN' || user?.role === 'DOCTOR'

  const [patients, setPatients] = useState<PatientResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [genderFilter, setGenderFilter] = useState<GenderFilter>('ALL')

  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<PatientResponse | null>(null)
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [dateOfBirth, setDateOfBirth] = useState('')
  const [gender, setGender] = useState<Gender>('MALE')
  const [bloodGroup, setBloodGroup] = useState('')
  const [address, setAddress] = useState('')
  const [saving, setSaving] = useState(false)

  const [chartPatient, setChartPatient] = useState<PatientResponse | null>(null)
  const [chartRecords, setChartRecords] = useState<MedicalRecordResponse[]>([])
  const [chartPrescriptions, setChartPrescriptions] = useState<PrescriptionResponse[]>([])
  const [chartLoading, setChartLoading] = useState(false)

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const list = await patientsApi.list()
      setPatients(list)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load patients.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return patients
      .filter((p) => (genderFilter === 'ALL' ? true : p.gender === genderFilter))
      .filter((p) => {
        if (!q) return true
        return (
          p.fullName.toLowerCase().includes(q) ||
          p.email.toLowerCase().includes(q) ||
          (p.phone ?? '').toLowerCase().includes(q) ||
          (p.bloodGroup ?? '').toLowerCase().includes(q)
        )
      })
  }, [genderFilter, patients, query])

  const stats = useMemo(() => {
    const bloodTypes = new Set(patients.map((p) => p.bloodGroup).filter(Boolean)).size
    const withPhone = patients.filter((p) => Boolean(p.phone)).length
    const completeness = patients.length > 0 ? Math.round((withPhone / patients.length) * 100) : 100
    return { bloodTypes, withPhone, completeness }
  }, [patients])

  function openCreate() {
    setEditing(null)
    setEmail('')
    setPhone('')
    setDateOfBirth('')
    setGender('MALE')
    setBloodGroup('')
    setAddress('')
    setOpen(true)
  }

  function openEdit(patient: PatientResponse) {
    setEditing(patient)
    setEmail(patient.email)
    setPhone(patient.phone ?? '')
    setDateOfBirth(patient.dateOfBirth ?? '')
    setGender(patient.gender)
    setBloodGroup(patient.bloodGroup ?? '')
    setAddress(patient.address ?? '')
    setOpen(true)
  }

  async function openChart(patient: PatientResponse) {
    setChartPatient(patient)
    setChartLoading(true)
    try {
      const [recs, rxs] = await Promise.all([
        medicalRecordsApi.listByPatient(patient.id).catch(() => []),
        prescriptionsApi.listByPatient(patient.id).catch(() => []),
      ])
      setChartRecords(recs)
      setChartPrescriptions(rxs)
    } finally {
      setChartLoading(false)
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!email.trim()) {
      toast.error('Patient account email is required.')
      return
    }
    setSaving(true)
    try {
      const payload = {
        email: email.trim(),
        phone: phone.trim(),
        dateOfBirth: dateOfBirth || '',
        gender,
        address: address.trim(),
        bloodGroup: bloodGroup.trim(),
      }
      if (editing) {
        await patientsApi.update(editing.id, payload)
        toast.success('Patient profile updated.')
      } else {
        await patientsApi.create(payload)
        toast.success('Patient profile created.')
      }
      setOpen(false)
      void loadData()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save patient.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(patient: PatientResponse) {
    try {
      await patientsApi.remove(patient.id)
      toast.success(`Deleted ${patient.fullName}.`)
      void loadData()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Cannot delete patient.')
    }
  }

  return (
    <div className="space-y-5 pb-6">
      <PageHero
        pillLabel="Patient Registry · Active"
        title="Patients"
        subtitle="Demographics, contact records, blood groups, and authorized clinical charts."
        actions={
          <>
            {canViewChart && (
              <>
                <Link
                  to="/records"
                  className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-medium text-white backdrop-blur-sm transition-colors hover:bg-white/20"
                >
                  <FileText className="size-3.5" />
                  <span>Medical Records</span>
                </Link>
                <Link
                  to="/prescriptions"
                  className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-medium text-white backdrop-blur-sm transition-colors hover:bg-white/20"
                >
                  <Pill className="size-3.5" />
                  <span>Prescriptions</span>
                </Link>
              </>
            )}
            {canEdit && (
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex items-center gap-2.5 rounded-full bg-white py-1.5 pr-1.5 pl-4 text-xs font-semibold text-[#0f2a2e] shadow-xs transition-colors hover:bg-white/90"
              >
                <span>Register Patient</span>
                <span className="flex size-6 items-center justify-center rounded-full bg-[#0f5e63] text-white">
                  <Plus className="size-3.5" />
                </span>
              </button>
            )}
          </>
        }
        kpis={[
          {
            label: 'Total Registered',
            value: patients.length,
            unit: 'profiles',
            badge: 'Live registry',
            badgeTone: 'positive',
            icon: <Users className="size-3.5" />,
            spark: [4, 5, 6, 5, 7, 8, 9, 10],
          },
          {
            label: 'Filtered View',
            value: filtered.length,
            unit: 'matching',
            badge: genderFilter === 'ALL' ? 'All genders' : formatGenderLabel(genderFilter),
            badgeTone: 'neutral',
            icon: <UserCheck className="size-3.5" />,
            spark: [3, 4, 4, 6, 5, 7, 8, 8],
          },
          {
            label: 'Blood Groups',
            value: stats.bloodTypes,
            unit: 'types recorded',
            badge: 'Verified',
            badgeTone: 'positive',
            icon: <Droplet className="size-3.5" />,
            spark: [2, 3, 3, 4, 4, 5, 5, 6],
          },
          {
            label: 'Contact Coverage',
            value: `${stats.completeness}%`,
            unit: `${stats.withPhone} with phone`,
            badge: 'Demographics',
            badgeTone: 'neutral',
            icon: <FileText className="size-3.5" />,
            spark: [6, 7, 7, 8, 8, 9, 9, 10],
          },
        ]}
      />

      <section className="rounded-3xl border border-border bg-card p-5 shadow-xs">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-xl bg-muted text-primary">
              <Users className="size-4" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-foreground">Patient Directory</h2>
              <p className="text-xs text-muted-foreground">
                {filtered.length} registered patient{filtered.length === 1 ? '' : 's'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex rounded-full bg-muted p-0.5 text-xs">
              {(['ALL', 'FEMALE', 'MALE', 'OTHER'] as GenderFilter[]).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGenderFilter(g)}
                  className={`rounded-full px-3 py-1 font-medium transition-colors ${
                    genderFilter === g
                      ? 'bg-[#0f2a2e] text-white'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {g === 'ALL' ? 'All' : formatGenderLabel(g)}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                placeholder="Search name, email, blood..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="h-8 w-full rounded-full border border-border bg-muted/40 pr-3 pl-8 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
              />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="py-12 text-center text-sm text-muted-foreground">
            Loading patients...
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">
            No patient profiles match the current filters.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Patient</TableHead>
                <TableHead>Gender</TableHead>
                <TableHead>Date of Birth</TableHead>
                <TableHead>Blood Group</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((pt) => {
                const initials = pt.fullName
                  .split(' ')
                  .map((p) => p[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()
                return (
                  <TableRow key={pt.id}>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      #{pt.id}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-primary">
                          {initials}
                        </span>
                        <div>
                          <div className="font-medium text-foreground">{pt.fullName}</div>
                          <div className="text-xs text-muted-foreground">{pt.email}</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{formatGenderLabel(pt.gender)}</TableCell>
                    <TableCell className="font-mono text-xs tabular-nums">
                      {formatDateOnly(pt.dateOfBirth)}
                    </TableCell>
                    <TableCell>
                      {pt.bloodGroup ? (
                        <span className="inline-flex rounded-full bg-rose-50 px-2.5 py-0.5 font-mono text-xs font-medium text-rose-700">
                          {pt.bloodGroup}
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {pt.phone || '—'}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1.5">
                        {canViewChart && (
                          <button
                            type="button"
                            onClick={() => openChart(pt)}
                            className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/40 px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted"
                          >
                            <FileText className="size-3" />
                            Chart
                          </button>
                        )}
                        {canEdit && (
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            className="rounded-full"
                            aria-label={`Edit ${pt.fullName}`}
                            onClick={() => openEdit(pt)}
                          >
                            <Pencil className="size-3.5" />
                          </Button>
                        )}
                        {canDelete && (
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            className="rounded-full text-muted-foreground hover:text-destructive"
                            aria-label={`Delete ${pt.fullName}`}
                            onClick={() => handleDelete(pt)}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}
      </section>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editing ? 'Edit patient profile' : 'Register patient profile'}
            </DialogTitle>
            <DialogDescription>
              Link demographic details to an existing Patient user account email.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="pt-email">Patient account email</Label>
              <Input
                id="pt-email"
                type="email"
                required
                placeholder="patient@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Gender</Label>
                <Select
                  value={gender}
                  onValueChange={(v) => setGender((v as Gender) ?? 'MALE')}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue>{formatGenderLabel(gender)}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="MALE">Male</SelectItem>
                    <SelectItem value="FEMALE">Female</SelectItem>
                    <SelectItem value="OTHER">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pt-dob">Date of birth</Label>
                <Input
                  id="pt-dob"
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="pt-phone">Phone</Label>
                <Input
                  id="pt-phone"
                  placeholder="+1 555-0142"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pt-blood">Blood group</Label>
                <Input
                  id="pt-blood"
                  placeholder="O+"
                  value={bloodGroup}
                  onChange={(e) => setBloodGroup(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pt-address">Address</Label>
              <Input
                id="pt-address"
                placeholder="142 Elm Street"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : editing ? 'Save changes' : 'Save profile'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(chartPatient)}
        onOpenChange={(next) => {
          if (!next) setChartPatient(null)
        }}
      >
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {chartPatient?.fullName} — Patient Chart (#{chartPatient?.id})
            </DialogTitle>
            <DialogDescription>
              {chartPatient?.email} · {chartPatient ? formatGenderLabel(chartPatient.gender) : ''}{' '}
              {chartPatient?.bloodGroup ? `· Blood ${chartPatient.bloodGroup}` : ''}
            </DialogDescription>
          </DialogHeader>

          {chartLoading ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              Loading patient history...
            </div>
          ) : (
            <Tabs defaultValue="records">
              <TabsList variant="line" className="border-b border-border">
                <TabsTrigger value="records">
                  Medical records ({chartRecords.length})
                </TabsTrigger>
                <TabsTrigger value="prescriptions">
                  Prescriptions ({chartPrescriptions.length})
                </TabsTrigger>
              </TabsList>

              <TabsContent value="records" className="mt-3 max-h-80 space-y-3 overflow-y-auto">
                {chartRecords.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    No authorized medical records found for this patient.
                  </p>
                ) : (
                  chartRecords.map((rec) => (
                    <div
                      key={rec.id}
                      className="rounded-2xl border border-border bg-muted/40 p-3.5 text-sm"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-foreground">{rec.diagnosis}</span>
                        <span className="font-mono text-xs text-muted-foreground">
                          {formatDateTime(rec.createAt)}
                        </span>
                      </div>
                      <div className="mt-1 text-xs text-muted-foreground">
                        Dr. {rec.doctorName} ({rec.specialization})
                      </div>
                      {rec.treatment && (
                        <p className="mt-2 text-xs text-foreground">
                          <span className="font-medium">Treatment:</span> {rec.treatment}
                        </p>
                      )}
                    </div>
                  ))
                )}
              </TabsContent>

              <TabsContent value="prescriptions" className="mt-3 max-h-80 space-y-3 overflow-y-auto">
                {chartPrescriptions.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    No prescriptions found for this patient.
                  </p>
                ) : (
                  chartPrescriptions.map((rx) => (
                    <div
                      key={rx.id}
                      className="rounded-2xl border border-border bg-muted/40 p-3.5 text-sm"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-medium">Prescription #{rx.id}</span>
                        <span className="font-mono text-xs text-muted-foreground">
                          {formatDateTime(rx.prescribedAt)}
                        </span>
                      </div>
                      <ul className="mt-2 space-y-1 text-xs text-foreground">
                        {rx.items.map((item) => (
                          <li key={item.id}>
                            <span className="font-medium">{item.medicineName}</span> —{' '}
                            {item.dosage}, {item.frequency} ({item.duration})
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))
                )}
              </TabsContent>
            </Tabs>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
