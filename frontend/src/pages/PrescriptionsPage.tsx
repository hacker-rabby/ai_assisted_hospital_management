
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ComponentProps,
} from 'react'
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
  const [saving, setSaving] = useState(false)
  const [query, setQuery] = useState('')

  const [error, setError] = useState('')
  const [supportDataError, setSupportDataError] = useState('')

  const [viewing, setViewing] = useState<PrescriptionResponse | null>(null)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<PrescriptionResponse | null>(null)

  const [patientId, setPatientId] = useState('')
  const [appointmentId, setAppointmentId] = useState('NONE')
  const [medicalRecordId, setMedicalRecordId] = useState('NONE')
  const [notes, setNotes] = useState('')
  const [items, setItems] = useState<PrescriptionItemRequest[]>([
    { ...EMPTY_ITEM },
  ])

  // Load prescriptions and supporting data
  const loadAll = useCallback(async () => {
    setLoading(true)
    setError('')
    setSupportDataError('')

    try {
      if (isDoctor) {
        const [
          rxResult,
          patientResult,
          appointmentResult,
          recordResult,
        ] = await Promise.allSettled([
          prescriptionsApi.list(),
          patientsApi.list(),
          appointmentsApi.list(),
          medicalRecordsApi.list(),
        ])

        if (rxResult.status === 'rejected') {
          throw rxResult.reason
        }

        setPrescriptions(rxResult.value)

        const supportErrors: string[] = []

        if (patientResult.status === 'fulfilled') {
          setPatients(patientResult.value)
        } else {
          setPatients([])
          supportErrors.push('patients')
        }

        if (appointmentResult.status === 'fulfilled') {
          setAppointments(appointmentResult.value)
        } else {
          setAppointments([])
          supportErrors.push('appointments')
        }

        if (recordResult.status === 'fulfilled') {
          setRecords(recordResult.value)
        } else {
          setRecords([])
          supportErrors.push('medical records')
        }

        if (supportErrors.length > 0) {
          setSupportDataError(
            `Failed to load ${supportErrors.join(', ')}. Some prescription form options may be unavailable.`
          )
        }
      } else {
        const rxs = await prescriptionsApi.list()

        setPrescriptions(rxs)
        setPatients([])
        setAppointments([])
        setRecords([])
      }
    } catch (err) {
      setPrescriptions([])
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to load prescriptions.'
      )
    } finally {
      setLoading(false)
    }
  }, [isDoctor])

  useEffect(() => {
    void loadAll()
  }, [loadAll])

  // Search prescriptions
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()

    if (!q) return prescriptions

    return prescriptions.filter(
      (rx) =>
        rx.patientName.toLowerCase().includes(q) ||
        rx.doctorName.toLowerCase().includes(q) ||
        rx.items.some((item) =>
          item.medicineName.toLowerCase().includes(q)
        )
    )
  }, [prescriptions, query])

  // Completed appointments belonging to the selected patient
  const patientAppointments = useMemo(() => {
    if (!patientId) return []

    return appointments.filter(
      (appointment) =>
        String(appointment.patientId) === patientId &&
        appointment.status === 'COMPLETED'
    )
  }, [appointments, patientId])

  // Medical records belonging to the selected patient
  const patientRecords = useMemo(() => {
    if (!patientId) return []

    return records.filter(
      (record) => String(record.patientId) === patientId
    )
  }, [records, patientId])

  // Start creating a new prescription
  function openCreate() {
    setEditing(null)
    setPatientId('')
    setAppointmentId('NONE')
    setMedicalRecordId('NONE')
    setNotes('')
    setItems([{ ...EMPTY_ITEM }])
    setFormOpen(true)
  }

  // Load existing prescription data into edit form
  function openEdit(rx: PrescriptionResponse) {
    setEditing(rx)
    setPatientId(String(rx.patientId))
    setAppointmentId(
      rx.appointmentId != null ? String(rx.appointmentId) : 'NONE'
    )
    setMedicalRecordId(
      rx.medicalRecordId != null ? String(rx.medicalRecordId) : 'NONE'
    )
    setNotes(rx.notes ?? '')

    setItems(
      rx.items.length > 0
        ? rx.items.map((item) => ({
            medicineName: item.medicineName,
            dosage: item.dosage,
            frequency: item.frequency,
            duration: item.duration,
            instructions: item.instructions ?? '',
          }))
        : [{ ...EMPTY_ITEM }]
    )

    setFormOpen(true)
  }

  // Update one medicine
  function updateItem(
    index: number,
    patch: Partial<PrescriptionItemRequest>
  ) {
    setItems((previous) =>
      previous.map((item, i) =>
        i === index ? { ...item, ...patch } : item
      )
    )
  }

  // Add another medicine row
  function addItemRow() {
    setItems((previous) => [...previous, { ...EMPTY_ITEM }])
  }

  // Remove medicine row
  function removeItemRow(index: number) {
    if (items.length <= 1) return

    setItems((previous) => previous.filter((_, i) => i !== index))
  }

  // Create or update prescription
  const handleSubmit: ComponentProps<'form'>['onSubmit'] = async (event) => {
    event.preventDefault()

    if (!isDoctor) {
      toast.error('Only doctors can issue or update prescriptions.')
      return
    }

    if (!patientId) {
      toast.error('Please select a patient.')
      return
    }

    const cleanItems = items.map((item) => ({
      medicineName: item.medicineName.trim(),
      dosage: item.dosage.trim(),
      frequency: item.frequency.trim(),
      duration: item.duration.trim(),
      instructions: item.instructions.trim(),
    }))

    if (
      cleanItems.some(
        (item) =>
          !item.medicineName ||
          !item.dosage ||
          !item.frequency ||
          !item.duration
      )
    ) {
      toast.error(
        'Every medicine needs name, dosage, frequency, and duration.'
      )
      return
    }

    const payload = {
      patientId: Number(patientId),
      appointmentId:
        appointmentId !== 'NONE' ? Number(appointmentId) : null,
      medicalRecordId:
        medicalRecordId !== 'NONE' ? Number(medicalRecordId) : null,
      notes: notes.trim(),
      items: cleanItems,
    }

    setSaving(true)

    try {
      if (editing) {
        await prescriptionsApi.update(editing.id, payload)
        toast.success('Prescription updated successfully.')
      } else {
        await prescriptionsApi.create(payload)
        toast.success('Prescription issued successfully.')
      }

      setFormOpen(false)
      setEditing(null)

      await loadAll()
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : 'Failed to save prescription.'
      )
    } finally {
      setSaving(false)
    }
  }

  // Patient label
  const selectedPatientLabel = useMemo(() => {
    const patient = patients.find((p) => String(p.id) === patientId)

    return patient
      ? `${patient.fullName} (#${patient.id})`
      : 'Select patient'
  }, [patients, patientId])

  // Appointment label
  const selectedApptLabel = useMemo(() => {
    if (appointmentId === 'NONE') return 'None'

    const appointment = patientAppointments.find(
      (a) => String(a.id) === appointmentId
    )

    return appointment
      ? `#${appointment.id} — ${formatDateTime(
          appointment.appointmentDateTime
        )}`
      : `Appointment #${appointmentId}`
  }, [appointmentId, patientAppointments])

  // Medical record label
  const selectedRecordLabel = useMemo(() => {
    if (medicalRecordId === 'NONE') return 'None'

    const record = patientRecords.find(
      (r) => String(r.id) === medicalRecordId
    )

    return record
      ? `#${record.id} — ${record.diagnosis}`
      : `Record #${medicalRecordId}`
  }, [medicalRecordId, patientRecords])

  return (
    <div className="space-y-5">
      <PageHeader
        title="Prescriptions"
        subtitle="Medication orders, dosage schedules, and printable prescription sheets."
        actions={
          isDoctor ? (
            <Button
              size="sm"
              onClick={openCreate}
              disabled={loading || patients.length === 0}
            >
              <Plus className="size-4" />
              <span>Issue prescription</span>
            </Button>
          ) : null
        }
      />

      {/* Search */}
      <div className="flex items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />

          <Input
            type="search"
            placeholder="Search patient, doctor, or medicine..."
            className="bg-card pl-8"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>

        <span className="text-xs text-muted-foreground tabular-nums">
          {filtered.length} prescription{filtered.length === 1 ? '' : 's'}
        </span>
      </div>

      {/* Supporting data warning */}
      {isDoctor && supportDataError && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3">
          <p className="text-sm text-destructive">
            {supportDataError}
          </p>

          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadAll()}
          >
            Retry
          </Button>
        </div>
      )}

      {/* Prescription list */}
      <div className="rounded-lg border border-border bg-card">
        {loading ? (
          <div className="px-4 py-10 text-center text-sm text-muted-foreground">
            Loading prescriptions...
          </div>
        ) : error ? (
          <div className="space-y-3 px-4 py-10 text-center">
            <p className="text-sm text-destructive">{error}</p>

            <Button
              variant="outline"
              size="sm"
              onClick={() => void loadAll()}
            >
              Retry
            </Button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-muted-foreground">
            {query.trim()
              ? 'No prescriptions match your search.'
              : 'No prescriptions found.'}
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
                    {rx.items.map((item) => item.medicineName).join(', ')}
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

      {/* View prescription */}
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
              Patient: {viewing?.patientName} · Physician:{' '}
              {viewing?.doctorName} ·{' '}
              {viewing?.prescribedAt
                ? formatDateTime(viewing.prescribedAt)
                : ''}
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
                        <TableCell className="font-medium">
                          {item.medicineName}
                        </TableCell>

                        <TableCell className="font-mono text-xs">
                          {item.dosage}
                        </TableCell>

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
                  <span className="font-medium text-foreground">
                    Clinical notes:
                  </span>{' '}
                  <span className="text-muted-foreground">
                    {viewing.notes}
                  </span>
                </div>
              )}

              <DialogFooter className="no-print">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => window.print()}
                >
                  <Printer className="size-3.5" />
                  <span>Print prescription</span>
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Create / Update prescription */}
      <Dialog
        open={formOpen}
        onOpenChange={(next) => {
          if (!saving) setFormOpen(next)
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editing
                ? `Edit prescription #${editing.id}`
                : 'Issue prescription'}
            </DialogTitle>

            <DialogDescription>
              Select a patient and optionally link a completed appointment
              and medical record. Add one or more medicines.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Patient, appointment, and medical record */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {/* Patient */}
              <div className="space-y-1.5">
                <Label>Patient</Label>

                <Select
                  value={patientId}
                  disabled={Boolean(editing)}
                  onValueChange={(value) => {
                    setPatientId(value ?? '')
                    setAppointmentId('NONE')
                    setMedicalRecordId('NONE')
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue>{selectedPatientLabel}</SelectValue>
                  </SelectTrigger>

                  <SelectContent>
                    {patients.map((patient) => (
                      <SelectItem
                        key={patient.id}
                        value={String(patient.id)}
                      >
                        {patient.fullName} (#{patient.id})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Appointment */}
              <div className="space-y-1.5">
                <Label>Appointment (optional)</Label>

                <Select
                  value={appointmentId}
                  onValueChange={(value) =>
                    setAppointmentId(value ?? 'NONE')
                  }
                  disabled={!patientId}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue>{selectedApptLabel}</SelectValue>
                  </SelectTrigger>

                  <SelectContent>
                    <SelectItem value="NONE">None</SelectItem>

                    {patientAppointments.map((appointment) => (
                      <SelectItem
                        key={appointment.id}
                        value={String(appointment.id)}
                      >
                        #{appointment.id} —{' '}
                        {formatDateTime(
                          appointment.appointmentDateTime
                        )}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Medical record */}
              <div className="space-y-1.5">
                <Label>Medical record (optional)</Label>

                <Select
                  value={medicalRecordId}
                  onValueChange={(value) =>
                    setMedicalRecordId(value ?? 'NONE')
                  }
                  disabled={!patientId}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue>{selectedRecordLabel}</SelectValue>
                  </SelectTrigger>

                  <SelectContent>
                    <SelectItem value="NONE">None</SelectItem>

                    {patientRecords.map((record) => (
                      <SelectItem
                        key={record.id}
                        value={String(record.id)}
                      >
                        #{record.id} — {record.diagnosis}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Medicine items */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Medications</Label>

                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={addItemRow}
                >
                  <Plus className="size-3" />
                  <span>Add medicine</span>
                </Button>
              </div>

              <div className="space-y-3">
                {items.map((item, index) => (
                  <div
                    key={index}
                    className="grid grid-cols-1 gap-2 rounded-lg border border-border bg-muted/30 p-3 sm:grid-cols-12"
                  >
                    {/* Medicine name */}
                    <div className="space-y-1 sm:col-span-4">
                      <Label className="text-xs">Medicine</Label>

                      <Input
                        required
                        placeholder="Medicine name"
                        value={item.medicineName}
                        onChange={(event) =>
                          updateItem(index, {
                            medicineName: event.target.value,
                          })
                        }
                      />
                    </div>

                    {/* Dosage */}
                    <div className="space-y-1 sm:col-span-2">
                      <Label className="text-xs">Dosage</Label>

                      <Input
                        required
                        placeholder="Dosage"
                        value={item.dosage}
                        onChange={(event) =>
                          updateItem(index, {
                            dosage: event.target.value,
                          })
                        }
                      />
                    </div>

                    {/* Frequency */}
                    <div className="space-y-1 sm:col-span-3">
                      <Label className="text-xs">Frequency</Label>

                      <Input
                        required
                        placeholder="Frequency"
                        value={item.frequency}
                        onChange={(event) =>
                          updateItem(index, {
                            frequency: event.target.value,
                          })
                        }
                      />
                    </div>

                    {/* Duration */}
                    <div className="space-y-1 sm:col-span-2">
                      <Label className="text-xs">Duration</Label>

                      <Input
                        required
                        placeholder="Duration"
                        value={item.duration}
                        onChange={(event) =>
                          updateItem(index, {
                            duration: event.target.value,
                          })
                        }
                      />
                    </div>

                    {/* Remove */}
                    <div className="flex items-end justify-end sm:col-span-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        disabled={items.length <= 1}
                        className="text-muted-foreground hover:text-destructive"
                        aria-label="Remove medicine row"
                        onClick={() => removeItemRow(index)}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>

                    {/* Instructions */}
                    <div className="space-y-1 sm:col-span-12">
                      <Label className="text-xs">Instructions</Label>

                      <Input
                        placeholder="Medicine instructions"
                        value={item.instructions}
                        onChange={(event) =>
                          updateItem(index, {
                            instructions: event.target.value,
                          })
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Prescription clinical notes */}
            <div className="space-y-1.5">
              <Label htmlFor="rx-notes">Clinical notes</Label>

              <Textarea
                id="rx-notes"
                rows={3}
                placeholder="Enter clinical notes related to this prescription..."
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
              />
            </div>

            {/* Form actions */}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={saving}
                onClick={() => setFormOpen(false)}
              >
                Cancel
              </Button>

              <Button type="submit" disabled={saving || !patientId}>
                {saving
                  ? 'Saving...'
                  : editing
                    ? 'Save changes'
                    : 'Issue prescription'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
