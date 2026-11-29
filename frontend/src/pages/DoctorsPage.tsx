import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Pencil, Plus, Search, Trash2 } from 'lucide-react'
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
import { useAuth } from '@/context/AuthContext'
import { departmentsApi, doctorsApi } from '@/lib/api'
import { formatCurrency } from '@/lib/format'
import type { DepartmentResponse, DoctorResponse } from '@/types/hospital'

export function DoctorsPage() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'ADMIN'

  const [doctors, setDoctors] = useState<DoctorResponse[]>([])
  const [departments, setDepartments] = useState<DepartmentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [deptFilter, setDeptFilter] = useState<string>('ALL')
  const [query, setQuery] = useState('')

  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<DoctorResponse | null>(null)
  const [email, setEmail] = useState('')
  const [departmentId, setDepartmentId] = useState('')
  const [specialization, setSpecialization] = useState('')
  const [licenseNumber, setLicenseNumber] = useState('')
  const [consultationFee, setConsultationFee] = useState('700')
  const [saving, setSaving] = useState(false)

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [docs, depts] = await Promise.all([
        doctorsApi.list(),
        departmentsApi.list().catch(() => []),
      ])
      setDoctors(docs)
      setDepartments(depts)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load doctors.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return doctors
      .filter((d) => (deptFilter === 'ALL' ? true : String(d.departmentId) === deptFilter))
      .filter((d) => {
        if (!q) return true
        return (
          d.fullName.toLowerCase().includes(q) ||
          d.specialization.toLowerCase().includes(q) ||
          d.departmentName.toLowerCase().includes(q) ||
          d.licenseNumber.toLowerCase().includes(q)
        )
      })
  }, [deptFilter, doctors, query])

  function openCreate() {
    setEditing(null)
    setEmail('')
    setDepartmentId(departments[0] ? String(departments[0].id) : '')
    setSpecialization('')
    setLicenseNumber('')
    setConsultationFee('100')
    setOpen(true)
  }

  function openEdit(doc: DoctorResponse) {
    setEditing(doc)
    setEmail(doc.email)
    setDepartmentId(String(doc.departmentId))
    setSpecialization(doc.specialization)
    setLicenseNumber(doc.licenseNumber)
    setConsultationFee(String(doc.consultationFee))
    setOpen(true)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!email.trim() || !departmentId || !specialization.trim() || !licenseNumber.trim()) {
      toast.error('Complete all required doctor profile fields.')
      return
    }
    const fee = Number(consultationFee)
    if (Number.isNaN(fee) || fee < 0) {
      toast.error('Consultation fee must be 0 or greater.')
      return
    }
    setSaving(true)
    try {
      const payload = {
        email: email.trim(),
        departmentId: Number(departmentId),
        specialization: specialization.trim(),
        licenseNumber: licenseNumber.trim(),
        consultationFee: fee,
      }
      if (editing) {
        await doctorsApi.update(editing.id, payload)
        toast.success('Doctor profile updated.')
      } else {
        await doctorsApi.create(payload)
        toast.success('Doctor profile created.')
      }
      setOpen(false)
      void loadData()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save doctor profile.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(doc: DoctorResponse) {
    try {
      await doctorsApi.remove(doc.id)
      toast.success(`Removed ${doc.fullName}.`)
      void loadData()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Cannot delete doctor.')
    }
  }

  const filterDeptLabel = useMemo(() => {
    if (deptFilter === 'ALL') return 'All departments'
    return departments.find((d) => String(d.id) === deptFilter)?.name ?? 'Department'
  }, [departments, deptFilter])

  const modalDeptLabel = useMemo(() => {
    return departments.find((d) => String(d.id) === departmentId)?.name ?? 'Select department'
  }, [departmentId, departments])

  return (
    <div className="space-y-5">
      <PageHeader
        title="Doctors"
        subtitle="Physician directory, departments, licenses, and consultation fees."
        actions={
          isAdmin ? (
            <Button size="sm" onClick={openCreate}>
              <Plus className="size-4" />
              <span>Add doctor</span>
            </Button>
          ) : null
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="w-full sm:w-56">
          <Select value={deptFilter} onValueChange={(v) => setDeptFilter(v ?? 'ALL')}>
            <SelectTrigger className="w-full bg-card">
              <SelectValue>{filterDeptLabel}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All departments</SelectItem>
              {departments.map((d) => (
                <SelectItem key={d.id} value={String(d.id)}>
                  {d.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search name, specialty, license..."
            className="bg-card pl-8"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card">
        {loading ? (
          <div className="px-4 py-10 text-center text-sm text-muted-foreground">
            Loading doctors...
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-muted-foreground">
            No doctors found.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Doctor</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Specialization</TableHead>
                <TableHead>License</TableHead>
                <TableHead className="text-right">Fee</TableHead>
                {isAdmin && <TableHead className="text-right">Actions</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((doc) => (
                <TableRow key={doc.id}>
                  <TableCell>
                    <div className="font-medium text-foreground">{doc.fullName}</div>
                    <div className="text-xs text-muted-foreground">{doc.email}</div>
                  </TableCell>
                  <TableCell>{doc.departmentName}</TableCell>
                  <TableCell className="text-muted-foreground">{doc.specialization}</TableCell>
                  <TableCell className="font-mono text-xs">{doc.licenseNumber}</TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums">
                    {formatCurrency(doc.consultationFee)}
                  </TableCell>
                  {isAdmin && (
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          aria-label={`Edit ${doc.fullName}`}
                          onClick={() => openEdit(doc)}
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          className="text-muted-foreground hover:text-destructive"
                          aria-label={`Delete ${doc.fullName}`}
                          onClick={() => handleDelete(doc)}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit doctor profile' : 'Create doctor profile'}</DialogTitle>
            <DialogDescription>
              The user account must already exist in Staff & Access with the Doctor role.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="doc-email">Doctor account email</Label>
              <Input
                id="doc-email"
                type="email"
                required
                placeholder="dr.khan@hospital.org"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Department</Label>
              <Select
                value={departmentId}
                onValueChange={(v) => setDepartmentId(v ?? '')}
              >
                <SelectTrigger className="w-full">
                  <SelectValue>{modalDeptLabel}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {departments.map((d) => (
                    <SelectItem key={d.id} value={String(d.id)}>
                      {d.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="doc-spec">Specialization</Label>
                <Input
                  id="doc-spec"
                  required
                  maxLength={100}
                  placeholder="Interventional Cardiology"
                  value={specialization}
                  onChange={(e) => setSpecialization(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="doc-lic">License number</Label>
                <Input
                  id="doc-lic"
                  required
                  maxLength={50}
                  placeholder="MED-20419"
                  value={licenseNumber}
                  onChange={(e) => setLicenseNumber(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="doc-fee">Consultation fee (BDT)</Label>
              <Input
                id="doc-fee"
                type="number"
                step="0.01"
                min="0"
                required
                value={consultationFee}
                onChange={(e) => setConsultationFee(e.target.value)}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : editing ? 'Save changes' : 'Create profile'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
