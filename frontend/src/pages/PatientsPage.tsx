import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { FileText, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/PageHeader'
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

export function PatientsPage() {
  const { user } = useAuth()
  const canEdit = user?.role === 'ADMIN' || user?.role === 'RECEPTIONIST'
  const canDelete = user?.role === 'ADMIN'
  const canViewChart = user?.role === 'ADMIN' || user?.role === 'DOCTOR'

  const [patients, setPatients] = useState<PatientResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')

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
    if (!q) return patients
    return patients.filter(
      (p) =>
        p.fullName.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        (p.phone ?? '').toLowerCase().includes(q) ||
        (p.bloodGroup ?? '').toLowerCase().includes(q)
    )
  }, [patients, query])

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
    <div className="space-y-5">
      <PageHeader
        title="Patients"
        subtitle="Demographics, contact details, blood groups, and clinical chart history."
        actions={
          canEdit ? (
            <Button size="sm" onClick={openCreate}>
              <Plus className="size-4" />
              <span>Register patient profile</span>
            </Button>
          ) : null
        }
      />

      <div className="flex items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search name, email, phone, blood group..."
            className="bg-card pl-8"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <span className="text-xs text-muted-foreground tabular-nums">
          {filtered.length} patient{filtered.length === 1 ? '' : 's'}
        </span>
      </div>

      <div className="rounded-lg border border-border bg-card">
        {loading ? (
          <div className="px-4 py-10 text-center text-sm text-muted-foreground">
            Loading patients...
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-muted-foreground">
            No patient profiles found.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Patient</TableHead>
                <TableHead>Gender</TableHead>
                <TableHead>DOB</TableHead>
                <TableHead>Blood</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((pt) => (
                <TableRow key={pt.id}>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    #{pt.id}
                  </TableCell>
                  <TableCell>
                    <div className="font-medium text-foreground">{pt.fullName}</div>
                    <div className="text-xs text-muted-foreground">{pt.email}</div>
                  </TableCell>
                  <TableCell>{formatGenderLabel(pt.gender)}</TableCell>
                  <TableCell className="font-mono text-xs tabular-nums">
                    {formatDateOnly(pt.dateOfBirth)}
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    {pt.bloodGroup || '—'}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {pt.phone || '—'}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      {canViewChart && (
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => openChart(pt)}
                        >
                          <FileText className="size-3" />
                          Chart
                        </Button>
                      )}
                      {canEdit && (
                        <Button
                          variant="ghost"
                          size="icon-xs"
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
                          className="text-muted-foreground hover:text-destructive"
                          aria-label={`Delete ${pt.fullName}`}
                          onClick={() => handleDelete(pt)}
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
      </div>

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
                      className="rounded-lg border border-border bg-muted/40 p-3 text-sm"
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
                      className="rounded-lg border border-border bg-muted/40 p-3 text-sm"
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
