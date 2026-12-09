
import { useCallback, useEffect, useMemo, useState, type ComponentProps } from 'react'
import { Link } from 'react-router-dom'
import {
  FileText,
  Pencil,
  Pill,
  Plus,
  Search,
  Trash2,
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

type FormSubmitEvent = Parameters<
  NonNullable<ComponentProps<'form'>['onSubmit']>
>[0]

export function PatientsPage() {
  const { user } = useAuth()

  const canEdit = user?.role === 'ADMIN' || user?.role === 'RECEPTIONIST'
  const canDelete = user?.role === 'ADMIN'
  const canViewChart = user?.role === 'ADMIN' || user?.role === 'DOCTOR'

  const [patients, setPatients] = useState<PatientResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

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
  const [chartError, setChartError] = useState<string | null>(null)

  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const list = await patientsApi.list()
      setPatients(list)
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to load patients.'

      setPatients([])
      setError(message)
      toast.error(message)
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
      .filter((patient) =>
        genderFilter === 'ALL' ? true : patient.gender === genderFilter,
      )
      .filter((patient) => {
        if (!q) return true

        return (
          patient.fullName.toLowerCase().includes(q) ||
          patient.email.toLowerCase().includes(q) ||
          (patient.phone ?? '').toLowerCase().includes(q) ||
          (patient.bloodGroup ?? '').toLowerCase().includes(q)
        )
      })
  }, [genderFilter, patients, query])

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
    setChartRecords([])
    setChartPrescriptions([])
    setChartError(null)
    setChartLoading(true)

    try {
      const [records, prescriptions] = await Promise.all([
        medicalRecordsApi.listByPatient(patient.id),
        prescriptionsApi.listByPatient(patient.id),
      ])

      setChartRecords(records)
      setChartPrescriptions(prescriptions)
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Failed to load the patient chart.'

      setChartError(message)
      toast.error(message)
    } finally {
      setChartLoading(false)
    }
  }

  async function handleSubmit(e: FormSubmitEvent) {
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
      await loadData()
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to save patient.',
      )
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(patient: PatientResponse) {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${patient.fullName}'s patient profile?`,
    )

    if (!confirmed) return

    try {
      await patientsApi.remove(patient.id)
      toast.success(`Deleted ${patient.fullName}.`)
      await loadData()
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Cannot delete patient.',
      )
    }
  }

  return (
    <div className="space-y-5 pb-6">
      <PageHero
        pillLabel="Patient Registry"
        title="Patients"
        subtitle="Manage patient demographics, contact information, and authorized clinical charts."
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
      />

      <section className="rounded-3xl border border-border bg-card p-5 shadow-xs">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-xl bg-muted text-primary">
              <Users className="size-4" />
            </span>

            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Patient Directory
              </h2>

              <p className="text-xs text-muted-foreground">
                {loading
                  ? 'Loading patient information...'
                  : `${filtered.length} matching patient${filtered.length === 1 ? '' : 's'}`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex rounded-full bg-muted p-0.5 text-xs">
              {(['ALL', 'FEMALE', 'MALE', 'OTHER'] as GenderFilter[]).map(
                (value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setGenderFilter(value)}
                    className={`rounded-full px-3 py-1 font-medium transition-colors ${
                      genderFilter === value
                        ? 'bg-[#0f2a2e] text-white'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {value === 'ALL' ? 'All' : formatGenderLabel(value)}
                  </button>
                ),
              )}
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
        ) : error ? (
          <div className="py-12 text-center">
            <p className="text-sm text-destructive">{error}</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => void loadData()}
            >
              Retry
            </Button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">
            {patients.length === 0
              ? 'No patient profiles are currently available.'
              : 'No patient profiles match the current filters.'}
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
              {filtered.map((patient) => {
                const initials = patient.fullName
                  .split(' ')
                  .map((part) => part[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()

                return (
                  <TableRow key={patient.id}>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      #{patient.id}
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-primary">
                          {initials}
                        </span>

                        <div>
                          <div className="font-medium text-foreground">
                            {patient.fullName}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {patient.email}
                          </div>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell>
                      {formatGenderLabel(patient.gender)}
                    </TableCell>

                    <TableCell className="font-mono text-xs tabular-nums">
                      {formatDateOnly(patient.dateOfBirth)}
                    </TableCell>

                    <TableCell>
                      {patient.bloodGroup ? (
                        <span className="inline-flex rounded-full bg-rose-50 px-2.5 py-0.5 font-mono text-xs font-medium text-rose-700">
                          {patient.bloodGroup}
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          —
                        </span>
                      )}
                    </TableCell>

                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {patient.phone || '—'}
                    </TableCell>

                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1.5">
                        {canViewChart && (
                          <button
                            type="button"
                            onClick={() => void openChart(patient)}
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
                            aria-label={`Edit ${patient.fullName}`}
                            onClick={() => openEdit(patient)}
                          >
                            <Pencil className="size-3.5" />
                          </Button>
                        )}

                        {canDelete && (
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            className="rounded-full text-muted-foreground hover:text-destructive"
                            aria-label={`Delete ${patient.fullName}`}
                            onClick={() => void handleDelete(patient)}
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

      {/* Create / Edit Patient */}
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
                  onValueChange={(value) =>
                    setGender((value as Gender) ?? 'MALE')
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue>
                      {formatGenderLabel(gender)}
                    </SelectValue>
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
                  placeholder="Phone number"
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
                placeholder="Patient address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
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

              <Button type="submit" disabled={saving}>
                {saving
                  ? 'Saving...'
                  : editing
                    ? 'Save changes'
                    : 'Save profile'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Patient Clinical Chart */}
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
              {chartPatient?.email} ·{' '}
              {chartPatient
                ? formatGenderLabel(chartPatient.gender)
                : ''}
              {chartPatient?.bloodGroup
                ? ` · Blood ${chartPatient.bloodGroup}`
                : ''}
            </DialogDescription>
          </DialogHeader>

          {chartLoading ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              Loading patient history...
            </div>
          ) : chartError ? (
            <div className="py-8 text-center">
              <p className="text-sm text-destructive">{chartError}</p>
              {chartPatient && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-4"
                  onClick={() => void openChart(chartPatient)}
                >
                  Retry
                </Button>
              )}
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

              <TabsContent
                value="records"
                className="mt-3 max-h-80 space-y-3 overflow-y-auto"
              >
                {chartRecords.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    No medical records found for this patient.
                  </p>
                ) : (
                  chartRecords.map((record) => (
                    <div
                      key={record.id}
                      className="rounded-2xl border border-border bg-muted/40 p-3.5 text-sm"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-foreground">
                          {record.diagnosis}
                        </span>

                        <span className="font-mono text-xs text-muted-foreground">
                          {formatDateTime(record.createAt)}
                        </span>
                      </div>

                      <div className="mt-1 text-xs text-muted-foreground">
                        Dr. {record.doctorName} ({record.specialization})
                      </div>

                      {record.treatment && (
                        <p className="mt-2 text-xs text-foreground">
                          <span className="font-medium">Treatment:</span>{' '}
                          {record.treatment}
                        </p>
                      )}
                    </div>
                  ))
                )}
              </TabsContent>

              <TabsContent
                value="prescriptions"
                className="mt-3 max-h-80 space-y-3 overflow-y-auto"
              >
                {chartPrescriptions.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    No prescriptions found for this patient.
                  </p>
                ) : (
                  chartPrescriptions.map((prescription) => (
                    <div
                      key={prescription.id}
                      className="rounded-2xl border border-border bg-muted/40 p-3.5 text-sm"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-medium">
                          Prescription #{prescription.id}
                        </span>

                        <span className="font-mono text-xs text-muted-foreground">
                          {formatDateTime(prescription.prescribedAt)}
                        </span>
                      </div>

                      <ul className="mt-2 space-y-1 text-xs text-foreground">
                        {prescription.items.map((item) => (
                          <li key={item.id}>
                            <span className="font-medium">
                              {item.medicineName}
                            </span>{' '}
                            — {item.dosage}, {item.frequency} (
                            {item.duration})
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
