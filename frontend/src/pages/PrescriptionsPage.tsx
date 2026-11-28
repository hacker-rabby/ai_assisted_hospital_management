import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Eye, Pencil, Plus, Printer, Search, Trash2 } from 'lucide-react'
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
import { Textarea } from '@/components/ui/textarea'
import { useAuth } from '@/context/AuthContext'
import {
  appointmentsApi,
  medicalRecordsApi,
  patientsApi,
  prescriptionsApi,
} from '@/lib/api'
import { formatDateTime } from '@/lib/format'
import type {
  AppointmentResponse,
  MedicalRecordResponse,
  PatientResponse,
  PrescriptionItemRequest,
  PrescriptionResponse,
} from '@/types/hospital'

const EMPTY_ITEM: PrescriptionItemRequest = {
  medicineName: '',
  dosage: '',
  frequency: '',
  duration: '',
  instructions: '',
}

export function PrescriptionsPage() {
  const { user } = useAuth()
  const isDoctor = user?.role === 'DOCTOR'

  const [prescriptions, setPrescriptions] = useState<PrescriptionResponse[]>([])
  const [patients, setPatients] = useState<PatientResponse[]>([])
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([])
  const [records, setRecords] = useState<MedicalRecordResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')

  const [viewing, setViewing] = useState<PrescriptionResponse | null>(null)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<PrescriptionResponse | null>(null)
  const [patientId, setPatientId] = useState('')
  const [appointmentId, setAppointmentId] = useState('NONE')
  const [medicalRecordId, setMedicalRecordId] = useState('NONE')
  const [notes, setNotes] = useState('')
  const [items, setItems] = useState<PrescriptionItemRequest[]>([{ ...EMPTY_ITEM }])
  const [saving, setSaving] = useState(false)

  const loadAll = useCallback(async () => {
    setLoading(true)
    try {
      const [rxs, pts, appts, recs] = await Promise.all([
        prescriptionsApi.list(),
        isDoctor ? patientsApi.list().catch(() => []) : Promise.resolve([]),
        isDoctor ? appointmentsApi.list().catch(() => []) : Promise.resolve([]),
        isDoctor ? medicalRecordsApi.list().catch(() => []) : Promise.resolve([]),
      ])
      setPrescriptions(rxs)
      setPatients(pts)
      setAppointments(appts)
      setRecords(recs)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load prescriptions.')
    } finally {
      setLoading(false)
    }
  }, [isDoctor])

  useEffect(() => {
    void loadAll()
  }, [loadAll])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return prescriptions
    return prescriptions.filter(
      (rx) =>
        rx.patientName.toLowerCase().includes(q) ||
        rx.doctorName.toLowerCase().includes(q) ||
        rx.items.some((i) => i.medicineName.toLowerCase().includes(q))
    )
  }, [prescriptions, query])

  const patientAppointments = useMemo(() => {
    if (!patientId) return []
    return appointments.filter(
      (a) => String(a.patientId) === patientId && a.status === 'COMPLETED'
    )
  }, [appointments, patientId])

  const patientRecords = useMemo(() => {
    if (!patientId) return []
    return records.filter((r) => String(r.patientId) === patientId)
  }, [patientId, records])

  function openCreate() {
    setEditing(null)
    setPatientId(patients[0] ? String(patients[0].id) : '')
    setAppointmentId('NONE')
    setMedicalRecordId('NONE')
    setNotes('')
    setItems([{ ...EMPTY_ITEM }])
    setFormOpen(true)
  }

  function openEdit(rx: PrescriptionResponse) {
    setEditing(rx)
    setPatientId(String(rx.patientId))
    setAppointmentId(rx.appointmentId ? String(rx.appointmentId) : 'NONE')
    setMedicalRecordId(rx.medicalRecordId ? String(rx.medicalRecordId) : 'NONE')
    setNotes(rx.notes ?? '')
    setItems(
      rx.items.length > 0
        ? rx.items.map((i) => ({
            medicineName: i.medicineName,
            dosage: i.dosage,
            frequency: i.frequency,
            duration: i.duration,
            instructions: i.instructions ?? '',
          }))
        : [{ ...EMPTY_ITEM }]
    )
    setFormOpen(true)
  }

  function updateItem(index: number, patch: Partial<PrescriptionItemRequest>) {
    setItems((prev) => prev.map((it, i) => (i === index ? { ...it, ...patch } : it)))
  }

  function addItemRow() {
    setItems((prev) => [...prev, { ...EMPTY_ITEM }])
  }

  function removeItemRow(index: number) {
    if (items.length <= 1) return
    setItems((prev) => prev.filter((_, i) => i !== index))
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!patientId) {
      toast.error('Select a patient.')
      return
    }
    const cleanItems = items.map((i) => ({
      medicineName: i.medicineName.trim(),
      dosage: i.dosage.trim(),
      frequency: i.frequency.trim(),
      duration: i.duration.trim(),
      instructions: i.instructions.trim(),
    }))
    if (
      cleanItems.some(
        (i) => !i.medicineName || !i.dosage || !i.frequency || !i.duration
      )
    ) {
      toast.error('Every medication needs name, dosage, frequency, and duration.')
      return
    }
    setSaving(true)
    try {
      const payload = {
        patientId: Number(patientId),
        appointmentId: appointmentId !== 'NONE' ? Number(appointmentId) : null,
        medicalRecordId: medicalRecordId !== 'NONE' ? Number(medicalRecordId) : null,
        notes: notes.trim(),
        items: cleanItems,
      }
      if (editing) {
        await prescriptionsApi.update(editing.id, payload)
        toast.success('Prescription updated.')
      } else {
        await prescriptionsApi.create(payload)
        toast.success('Prescription issued.')
      }
      setFormOpen(false)
      void loadAll()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save prescription.')
    } finally {
      setSaving(false)
    }
  }

  const selectedPatientLabel = useMemo(() => {
    const found = patients.find((p) => String(p.id) === patientId)
    return found ? `${found.fullName} (#${found.id})` : 'Select patient'
  }, [patientId, patients])

  const selectedApptLabel = useMemo(() => {
    if (appointmentId === 'NONE') return 'None'
    const found = patientAppointments.find((a) => String(a.id) === appointmentId)
    return found
      ? `#${found.id} — ${formatDateTime(found.appointmentDateTime)}`
      : `Appointment #${appointmentId}`
  }, [appointmentId, patientAppointments])

  const selectedRecordLabel = useMemo(() => {
    if (medicalRecordId === 'NONE') return 'None'
    const found = patientRecords.find((r) => String(r.id) === medicalRecordId)
    return found ? `#${found.id} — ${found.diagnosis}` : `Record #${medicalRecordId}`
  }, [medicalRecordId, patientRecords])

  return (
    <div className="space-y-5">
      <PageHeader
        title="Prescriptions"
        subtitle="Medication orders, dosage schedules, and printable prescription sheets."
        actions={
          isDoctor ? (
            <Button size="sm" onClick={openCreate}>
              <Plus className="size-4" />
              <span>Issue prescription</span>
            </Button>
          ) : null
        }
      />

      <div className="flex items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search patient, doctor, or medicine..."
            className="bg-card pl-8"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <span className="text-xs text-muted-foreground tabular-nums">
          {filtered.length} prescription{filtered.length === 1 ? '' : 's'}
        </span>
      </div>

      <div className="rounded-lg border border-border bg-card">
        {loading ? (
          <div className="px-4 py-10 text-center text-sm text-muted-foreground">
            Loading prescriptions...
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-muted-foreground">
            No prescriptions found.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Rx ID</TableHead>
                <TableHead>Patient</TableHead>
                <TableHead>Prescribed by</TableHead>
                <TableHead>Medicines</TableHead>
                <TableHead>Issued</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((rx) => (
                <TableRow key={rx.id}>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    #{rx.id}
                  </TableCell>
                  <TableCell className="font-medium text-foreground">
                    {rx.patientName}
                  </TableCell>
                  <TableCell>{rx.doctorName}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {rx.items.map((i) => i.medicineName).join(', ')}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground tabular-nums">
                    {formatDateTime(rx.prescribedAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={() => setViewing(rx)}
                      >
                        <Eye className="size-3" />
                        View
                      </Button>
                      {isDoctor && (
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          aria-label={`Edit prescription ${rx.id}`}
                          onClick={() => openEdit(rx)}
                        >
                          <Pencil className="size-3.5" />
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

      <Dialog
        open={Boolean(viewing)}
        onOpenChange={(next) => {
          if (!next) setViewing(null)
        }}
      >
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Prescription #{viewing?.id}</DialogTitle>
            <DialogDescription>
              Patient: {viewing?.patientName} · Physician: {viewing?.doctorName} ·{' '}
              {formatDateTime(viewing?.prescribedAt)}
            </DialogDescription>
          </DialogHeader>

          {viewing && (
            <div className="space-y-4">
              <div className="rounded-lg border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Medicine</TableHead>
                      <TableHead>Dosage</TableHead>
                      <TableHead>Frequency</TableHead>
                      <TableHead>Duration</TableHead>
                      <TableHead>Instructions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {viewing.items.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell className="font-medium">{item.medicineName}</TableCell>
                        <TableCell className="font-mono text-xs">{item.dosage}</TableCell>
                        <TableCell>{item.frequency}</TableCell>
                        <TableCell>{item.duration}</TableCell>
                        <TableCell className="text-muted-foreground">
                          {item.instructions || '—'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {viewing.notes && (
                <div className="rounded-md border border-border bg-muted/40 p-3 text-xs">
                  <span className="font-medium text-foreground">Physician notes:</span>{' '}
                  <span className="text-muted-foreground">{viewing.notes}</span>
                </div>
              )}

              <DialogFooter className="no-print">
                <Button variant="outline" size="sm" onClick={() => window.print()}>
                  <Printer className="size-3.5" />
                  <span>Print Rx</span>
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editing ? `Edit prescription #${editing.id}` : 'Issue prescription'}
            </DialogTitle>
            <DialogDescription>
              Add one or more medications with dosage, frequency, and duration.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Patient</Label>
                <Select
                  value={patientId}
                  disabled={Boolean(editing)}
                  onValueChange={(v) => {
                    setPatientId(v ?? '')
                    setAppointmentId('NONE')
                    setMedicalRecordId('NONE')
                  }}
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

              <div className="space-y-1.5">
                <Label>Appointment (optional)</Label>
                <Select
                  value={appointmentId}
                  onValueChange={(v) => setAppointmentId(v ?? 'NONE')}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue>{selectedApptLabel}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">None</SelectItem>
                    {patientAppointments.map((a) => (
                      <SelectItem key={a.id} value={String(a.id)}>
                        #{a.id} — {formatDateTime(a.appointmentDateTime)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Medical record (optional)</Label>
                <Select
                  value={medicalRecordId}
                  onValueChange={(v) => setMedicalRecordId(v ?? 'NONE')}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue>{selectedRecordLabel}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">None</SelectItem>
                    {patientRecords.map((r) => (
                      <SelectItem key={r.id} value={String(r.id)}>
                        #{r.id} — {r.diagnosis}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Medications</Label>
                <Button type="button" variant="outline" size="xs" onClick={addItemRow}>
                  <Plus className="size-3" />
                  <span>Add medicine</span>
                </Button>
              </div>

              <div className="space-y-3">
                {items.map((item, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 gap-2 rounded-lg border border-border bg-muted/30 p-3 sm:grid-cols-12"
                  >
                    <div className="space-y-1 sm:col-span-4">
                      <Label className="text-xs">Medicine</Label>
                      <Input
                        required
                        placeholder="Amoxicillin"
                        value={item.medicineName}
                        onChange={(e) =>
                          updateItem(idx, { medicineName: e.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-1 sm:col-span-2">
                      <Label className="text-xs">Dosage</Label>
                      <Input
                        required
                        placeholder="500 mg"
                        value={item.dosage}
                        onChange={(e) => updateItem(idx, { dosage: e.target.value })}
                      />
                    </div>
                    <div className="space-y-1 sm:col-span-3">
                      <Label className="text-xs">Frequency</Label>
                      <Input
                        required
                        placeholder="Every 8 hours"
                        value={item.frequency}
                        onChange={(e) => updateItem(idx, { frequency: e.target.value })}
                      />
                    </div>
                    <div className="space-y-1 sm:col-span-2">
                      <Label className="text-xs">Duration</Label>
                      <Input
                        required
                        placeholder="7 days"
                        value={item.duration}
                        onChange={(e) => updateItem(idx, { duration: e.target.value })}
                      />
                    </div>
                    <div className="flex items-end justify-end sm:col-span-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        disabled={items.length <= 1}
                        className="text-muted-foreground hover:text-destructive"
                        aria-label="Remove medicine row"
                        onClick={() => removeItemRow(idx)}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                    <div className="space-y-1 sm:col-span-12">
                      <Label className="text-xs">Instructions</Label>
                      <Input
                        placeholder="Take after food with water"
                        value={item.instructions}
                        onChange={(e) =>
                          updateItem(idx, { instructions: e.target.value })
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="rx-notes">Clinical notes</Label>
              <Textarea
                id="rx-notes"
                rows={2}
                placeholder="Complete the full course even if symptoms improve"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : editing ? 'Save changes' : 'Issue prescription'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
