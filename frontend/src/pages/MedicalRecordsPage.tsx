import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Eye, Pencil, Plus, Search } from 'lucide-react'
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
import { Textarea } from '@/components/ui/textarea'
import { useAuth } from '@/context/AuthContext'
import { appointmentsApi, medicalRecordsApi, patientsApi } from '@/lib/api'
import { formatDateTime } from '@/lib/format'
import { explainMedicalText } from '@/lib/medicalGlossary'
import type {
  AppointmentResponse,
  MedicalRecordResponse,
  PatientResponse,
} from '@/types/hospital'

export function MedicalRecordsPage() {
  const { user } = useAuth()
  const isDoctor = user?.role === 'DOCTOR'

  const [records, setRecords] = useState<MedicalRecordResponse[]>([])
  const [patients, setPatients] = useState<PatientResponse[]>([])
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')

  const [selected, setSelected] = useState<MedicalRecordResponse | null>(null)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<MedicalRecordResponse | null>(null)
  const [patientId, setPatientId] = useState('')
  const [appointmentId, setAppointmentId] = useState('NONE')
  const [diagnosis, setDiagnosis] = useState('')
  const [symptoms, setSymptoms] = useState('')
  const [treatment, setTreatment] = useState('')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)

  const loadAll = useCallback(async () => {
    setLoading(true)
    try {
      const [recs, pts, appts] = await Promise.all([
        medicalRecordsApi.list(),
        isDoctor || user?.role === 'ADMIN'
          ? patientsApi.list().catch(() => [])
          : Promise.resolve([]),
        isDoctor ? appointmentsApi.list().catch(() => []) : Promise.resolve([]),
      ])
      setRecords(recs)
      setPatients(pts)
      setAppointments(appts)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load medical records.')
    } finally {
      setLoading(false)
    }
  }, [isDoctor, user?.role])

  useEffect(() => {
    void loadAll()
  }, [loadAll])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return records
    return records.filter(
      (r) =>
        r.patientName.toLowerCase().includes(q) ||
        r.doctorName.toLowerCase().includes(q) ||
        r.diagnosis.toLowerCase().includes(q) ||
        (r.symptoms ?? '').toLowerCase().includes(q) ||
        (r.treatment ?? '').toLowerCase().includes(q)
    )
  }, [query, records])

  const completedPatientAppointments = useMemo(() => {
    if (!patientId) return []
    return appointments.filter(
      (a) => String(a.patientId) === patientId && a.status === 'COMPLETED'
    )
  }, [appointments, patientId])

  function openCreate() {
    setEditing(null)
    setPatientId(patients[0] ? String(patients[0].id) : '')
    setAppointmentId('NONE')
    setDiagnosis('')
    setSymptoms('')
    setTreatment('')
    setNotes('')
    setFormOpen(true)
  }

  function openEdit(rec: MedicalRecordResponse) {
    setEditing(rec)
    setPatientId(String(rec.patientId))
    setAppointmentId(rec.appointmentId ? String(rec.appointmentId) : 'NONE')
    setDiagnosis(rec.diagnosis)
    setSymptoms(rec.symptoms ?? '')
    setTreatment(rec.treatment ?? '')
    setNotes(rec.notes ?? '')
    setFormOpen(true)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!patientId || !diagnosis.trim()) {
      toast.error('Patient and diagnosis are required.')
      return
    }
    setSaving(true)
    try {
      const payload = {
        patientId: Number(patientId),
        appointmentId: appointmentId !== 'NONE' ? Number(appointmentId) : null,
        diagnosis: diagnosis.trim(),
        symptoms: symptoms.trim(),
        treatment: treatment.trim(),
        notes: notes.trim(),
      }
      if (editing) {
        await medicalRecordsApi.update(editing.id, payload)
        toast.success('Medical record updated.')
      } else {
        await medicalRecordsApi.create(payload)
        toast.success('Medical record created.')
      }
      setFormOpen(false)
      void loadAll()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save medical record.')
    } finally {
      setSaving(false)
    }
  }

  const selectedPatientLabel = useMemo(() => {
    const found = patients.find((p) => String(p.id) === patientId)
    return found ? `${found.fullName} (#${found.id})` : 'Select patient'
  }, [patientId, patients])

  const selectedAppointmentLabel = useMemo(() => {
    if (appointmentId === 'NONE') return 'None (standalone record)'
    const found = completedPatientAppointments.find((a) => String(a.id) === appointmentId)
    return found
      ? `#${found.id} — ${formatDateTime(found.appointmentDateTime)}`
      : `Appointment #${appointmentId}`
  }, [appointmentId, completedPatientAppointments])

  const matchedTerms = useMemo(() => {
    if (!selected) return []
    const combined = [
      selected.diagnosis,
      selected.symptoms ?? '',
      selected.treatment ?? '',
      selected.notes ?? '',
    ].join(' ')
    return explainMedicalText(combined)
  }, [selected])

  return (
    <div className="space-y-5">
      <PageHeader
        title="Medical Records"
        subtitle="Authorized clinical encounters, diagnoses, treatments, and plain-language summaries."
        actions={
          isDoctor ? (
            <Button size="sm" onClick={openCreate}>
              <Plus className="size-4" />
              <span>New record</span>
            </Button>
          ) : null
        }
      />

      <div className="flex items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search diagnosis, patient, doctor..."
            className="bg-card pl-8"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <span className="text-xs text-muted-foreground tabular-nums">
          {filtered.length} record{filtered.length === 1 ? '' : 's'}
        </span>
      </div>

      <div className="rounded-lg border border-border bg-card">
        {loading ? (
          <div className="px-4 py-10 text-center text-sm text-muted-foreground">
            Loading medical records...
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-muted-foreground">
            No authorized medical records available.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Patient</TableHead>
                <TableHead>Doctor</TableHead>
                <TableHead>Diagnosis</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((rec) => (
                <TableRow key={rec.id}>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    #{rec.id}
                  </TableCell>
                  <TableCell>
                    <div className="font-medium text-foreground">{rec.patientName}</div>
                    <div className="text-xs text-muted-foreground">{rec.patientEmail}</div>
                  </TableCell>
                  <TableCell>
                    <div>{rec.doctorName}</div>
                    <div className="text-xs text-muted-foreground">{rec.specialization}</div>
                  </TableCell>
                  <TableCell className="max-w-xs truncate font-medium">
                    {rec.diagnosis}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground tabular-nums">
                    {formatDateTime(rec.createAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={() => setSelected(rec)}
                      >
                        <Eye className="size-3" />
                        View
                      </Button>
                      {isDoctor && rec.doctorEmail.toLowerCase() === user?.email.toLowerCase() && (
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          aria-label={`Edit record ${rec.id}`}
                          onClick={() => openEdit(rec)}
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
        open={Boolean(selected)}
        onOpenChange={(next) => {
          if (!next) setSelected(null)
        }}
      >
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Medical Record #{selected?.id}</DialogTitle>
            <DialogDescription>
              {selected?.patientName} · Recorded by {selected?.doctorName} (
              {selected?.specialization})
            </DialogDescription>
          </DialogHeader>

          {selected && (
            <Tabs defaultValue="clinical">
              <TabsList variant="line" className="border-b border-border">
                <TabsTrigger value="clinical">Clinical note</TabsTrigger>
                <TabsTrigger value="summary">Plain-language summary</TabsTrigger>
              </TabsList>

              <TabsContent value="clinical" className="mt-4 space-y-3 text-sm">
                <div className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-muted/40 p-3 text-xs">
                  <div>
                    <span className="text-muted-foreground">Created:</span>{' '}
                    <span className="font-mono">{formatDateTime(selected.createAt)}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Linked appointment:</span>{' '}
                    <span className="font-mono">
                      {selected.appointmentId ? `#${selected.appointmentId}` : 'None'}
                    </span>
                  </div>
                </div>

                <div>
                  <div className="text-xs font-medium text-muted-foreground">Diagnosis</div>
                  <p className="mt-0.5 text-foreground">{selected.diagnosis}</p>
                </div>
                <div>
                  <div className="text-xs font-medium text-muted-foreground">Symptoms</div>
                  <p className="mt-0.5 whitespace-pre-wrap text-foreground">
                    {selected.symptoms || 'Not documented'}
                  </p>
                </div>
                <div>
                  <div className="text-xs font-medium text-muted-foreground">Treatment plan</div>
                  <p className="mt-0.5 whitespace-pre-wrap text-foreground">
                    {selected.treatment || 'Not documented'}
                  </p>
                </div>
                <div>
                  <div className="text-xs font-medium text-muted-foreground">Clinical notes</div>
                  <p className="mt-0.5 whitespace-pre-wrap text-foreground">
                    {selected.notes || 'None'}
                  </p>
                </div>
              </TabsContent>

              <TabsContent value="summary" className="mt-4 space-y-4 text-sm">
                <div className="rounded-lg border border-border bg-muted/40 p-4 space-y-2">
                  <div className="font-medium text-foreground">Structured Visit Summary</div>
                  <p className="text-foreground">
                    During this consultation with {selected.doctorName} ({selected.specialization}),
                    the primary recorded finding was{' '}
                    <span className="font-medium">{selected.diagnosis}</span>.
                  </p>
                  {selected.symptoms && (
                    <p className="text-muted-foreground">
                      Reported symptoms: {selected.symptoms}.
                    </p>
                  )}
                  {selected.treatment && (
                    <p className="text-muted-foreground">
                      Recommended care: {selected.treatment}.
                    </p>
                  )}
                </div>

                <div>
                  <div className="mb-2 text-xs font-medium text-muted-foreground">
                    Terminology reference
                  </div>
                  {matchedTerms.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      No specialized terms matched in the local glossary for this note. Use the
                      Clinical Assistant page to look up any additional terms.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {matchedTerms.map((item) => (
                        <div
                          key={item.term}
                          className="rounded-md border border-border px-3 py-2 text-xs"
                        >
                          <div className="font-medium text-foreground">{item.term}</div>
                          <div className="mt-0.5 text-muted-foreground">
                            {item.plainLanguage}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </TabsContent>
            </Tabs>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit medical record' : 'Create medical record'}</DialogTitle>
            <DialogDescription>
              Only completed appointments with this patient can be linked.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Patient</Label>
              <Select
                value={patientId}
                disabled={Boolean(editing)}
                onValueChange={(v) => {
                  setPatientId(v ?? '')
                  setAppointmentId('NONE')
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
              <Label>Completed appointment (optional)</Label>
              <Select
                value={appointmentId}
                onValueChange={(v) => setAppointmentId(v ?? 'NONE')}
              >
                <SelectTrigger className="w-full">
                  <SelectValue>{selectedAppointmentLabel}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">None (standalone record)</SelectItem>
                  {completedPatientAppointments.map((a) => (
                    <SelectItem key={a.id} value={String(a.id)}>
                      #{a.id} — {formatDateTime(a.appointmentDateTime)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="rec-diag">Diagnosis</Label>
              <Input
                id="rec-diag"
                required
                maxLength={500}
                placeholder="Essential hypertension, stage 1"
                value={diagnosis}
                onChange={(e) => setDiagnosis(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="rec-sym">Symptoms</Label>
              <Textarea
                id="rec-sym"
                rows={2}
                placeholder="Mild morning headache, elevated resting BP"
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="rec-treat">Treatment</Label>
              <Textarea
                id="rec-treat"
                rows={2}
                placeholder="Low-sodium diet, home BP monitoring, antihypertensive therapy"
                value={treatment}
                onChange={(e) => setTreatment(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="rec-notes">Additional notes</Label>
              <Textarea
                id="rec-notes"
                rows={2}
                placeholder="Follow up in 4 weeks with blood pressure log"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : editing ? 'Update record' : 'Save record'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
