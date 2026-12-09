
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ComponentProps,
} from 'react'
import { Link } from 'react-router-dom'
import {
  Building2,
  DollarSign,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Stethoscope,
  Trash2,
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

import { useAuth } from '@/context/AuthContext'
import { departmentsApi, doctorsApi } from '@/lib/api'
import { formatCurrency } from '@/lib/format'
import type {
  DepartmentResponse,
  DoctorResponse,
} from '@/types/hospital'

export function DoctorsPage() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'ADMIN'

  const [doctors, setDoctors] = useState<DoctorResponse[]>([])
  const [departments, setDepartments] = useState<DepartmentResponse[]>([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [departmentError, setDepartmentError] = useState<string | null>(null)

  const [deptFilter, setDeptFilter] = useState('ALL')
  const [query, setQuery] = useState('')

  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<DoctorResponse | null>(null)

  const [email, setEmail] = useState('')
  const [departmentId, setDepartmentId] = useState('')
  const [specialization, setSpecialization] = useState('')
  const [licenseNumber, setLicenseNumber] = useState('')
  const [consultationFee, setConsultationFee] = useState('')

  const [saving, setSaving] = useState(false)

  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)
    setDepartmentError(null)

    const [doctorResult, departmentResult] = await Promise.allSettled([
      doctorsApi.list(),
      departmentsApi.list(),
    ])

    if (doctorResult.status === 'fulfilled') {
      setDoctors(doctorResult.value)
    } else {
      const message =
        doctorResult.reason instanceof Error
          ? doctorResult.reason.message
          : 'Failed to load doctors.'

      setDoctors([])
      setError(message)
    }

    if (departmentResult.status === 'fulfilled') {
      setDepartments(departmentResult.value)
    } else {
      const message =
        departmentResult.reason instanceof Error
          ? departmentResult.reason.message
          : 'Failed to load departments.'

      setDepartments([])
      setDepartmentError(message)
    }

    setLoading(false)
  }, [])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()

    return doctors
      .filter((doctor) =>
        deptFilter === 'ALL'
          ? true
          : String(doctor.departmentId) === deptFilter,
      )
      .filter((doctor) => {
        if (!q) return true

        return (
          doctor.fullName.toLowerCase().includes(q) ||
          doctor.specialization.toLowerCase().includes(q) ||
          doctor.departmentName.toLowerCase().includes(q) ||
          doctor.licenseNumber.toLowerCase().includes(q)
        )
      })
  }, [deptFilter, doctors, query])

  const stats = useMemo(() => {
    const coveredDepts = new Set(
      doctors.map((doctor) => doctor.departmentId),
    ).size

    const avgFee =
      doctors.length > 0
        ? doctors.reduce(
            (total, doctor) =>
              total + Number(doctor.consultationFee || 0),
            0,
          ) / doctors.length
        : 0

    return { coveredDepts, avgFee }
  }, [doctors])

  function openCreate() {
    setEditing(null)
    setEmail('')
    setDepartmentId(
      departments[0] ? String(departments[0].id) : '',
    )
    setSpecialization('')
    setLicenseNumber('')
    setConsultationFee('')
    setOpen(true)
  }

  function openEdit(doctor: DoctorResponse) {
    setEditing(doctor)
    setEmail(doctor.email)
    setDepartmentId(String(doctor.departmentId))
    setSpecialization(doctor.specialization)
    setLicenseNumber(doctor.licenseNumber)
    setConsultationFee(String(doctor.consultationFee))
    setOpen(true)
  }

  const handleSubmit: ComponentProps<'form'>['onSubmit'] = async (e) => {
    e.preventDefault()

    if (
      !email.trim() ||
      !departmentId ||
      !specialization.trim() ||
      !licenseNumber.trim() ||
      !consultationFee.trim()
    ) {
      toast.error('Complete all required doctor profile fields.')
      return
    }

    const fee = Number(consultationFee)

    if (!Number.isFinite(fee) || fee < 0) {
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
      await loadData()
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : 'Failed to save doctor profile.',
      )
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(doctor: DoctorResponse) {
    const confirmed = window.confirm(
      `Are you sure you want to remove ${doctor.fullName}'s doctor profile?`,
    )

    if (!confirmed) return

    try {
      await doctorsApi.remove(doctor.id)
      toast.success(`Removed ${doctor.fullName}.`)
      await loadData()
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : 'Cannot delete doctor.',
      )
    }
  }

  const filterDeptLabel = useMemo(() => {
    if (deptFilter === 'ALL') return 'All departments'

    return (
      departments.find(
        (department) => String(department.id) === deptFilter,
      )?.name ?? 'Department'
    )
  }, [departments, deptFilter])

  const modalDeptLabel = useMemo(() => {
    return (
      departments.find(
        (department) => String(department.id) === departmentId,
      )?.name ?? 'Select department'
    )
  }, [departmentId, departments])

  return (
    <div className="space-y-5 pb-6">
      <PageHero
        pillLabel="Medical Staff Roster"
        title="Staff"
        subtitle="Physicians, specializations, medical licenses, and consultation fee schedules."
        actions={
          <>
            {isAdmin && (
              <>
                <Link
                  to="/users"
                  className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-medium text-white backdrop-blur-sm transition-colors hover:bg-white/20"
                >
                  <ShieldCheck className="size-3.5" />
                  <span>Staff &amp; Access</span>
                </Link>

                <button
                  type="button"
                  onClick={openCreate}
                  disabled={departments.length === 0}
                  className="inline-flex items-center gap-2.5 rounded-full bg-white py-1.5 pr-1.5 pl-4 text-xs font-semibold text-[#0f2a2e] shadow-xs transition-colors hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span>Add Doctor</span>
                  <span className="flex size-6 items-center justify-center rounded-full bg-[#0f5e63] text-white">
                    <Plus className="size-3.5" />
                  </span>
                </button>
              </>
            )}
          </>
        }
        kpis={[
          {
            label: 'Physicians',
            value: doctors.length,
            unit: 'registered',
            badge: 'Registered',
            badgeTone: 'positive',
            icon: <Stethoscope className="size-3.5" />,
            spark: [],
          },
          {
            label: 'Departments Covered',
            value: stats.coveredDepts,
            unit: `of ${departments.length}`,
            badge: 'Specialties',
            badgeTone: 'neutral',
            icon: <Building2 className="size-3.5" />,
            spark: [],
          },
          {
            label: 'Avg. Consultation',
            value: formatCurrency(stats.avgFee),
            badge: 'Fee schedule',
            badgeTone: 'neutral',
            icon: <DollarSign className="size-3.5" />,
            spark: [],
          },
        ]}
      />

      <section className="rounded-3xl border border-border bg-card p-5 shadow-xs">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-xl bg-muted text-primary">
              <Stethoscope className="size-4" />
            </span>

            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Physician Roster
              </h2>

              <p className="text-xs text-muted-foreground">
                {loading
                  ? 'Loading physician information...'
                  : `${filtered.length} physician${filtered.length === 1 ? '' : 's'} listed`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="w-48">
              <Select
                value={deptFilter}
                onValueChange={(value) => setDeptFilter(value ?? 'ALL')}
              >
                <SelectTrigger className="h-8 w-full rounded-full bg-muted/40 text-xs">
                  <SelectValue>{filterDeptLabel}</SelectValue>
                </SelectTrigger>

                <SelectContent>
                  <SelectItem value="ALL">All departments</SelectItem>

                  {departments.map((department) => (
                    <SelectItem
                      key={department.id}
                      value={String(department.id)}
                    >
                      {department.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />

              <input
                type="search"
                placeholder="Search name, specialty, license..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="h-8 w-full rounded-full border border-border bg-muted/40 pr-3 pl-8 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
              />
            </div>
          </div>
        </div>

        {departmentError && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            <span>{departmentError}</span>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() => void loadData()}
            >
              Retry
            </Button>
          </div>
        )}

        {loading ? (
          <div className="py-12 text-center text-sm text-muted-foreground">
            Loading doctors...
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
            {doctors.length === 0
              ? 'No doctor profiles are currently available.'
              : 'No doctors match the current filters.'}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Doctor</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Specialization</TableHead>
                <TableHead>License</TableHead>
                <TableHead className="text-right">
                  Consultation Fee
                </TableHead>
                {isAdmin && (
                  <TableHead className="text-right">Actions</TableHead>
                )}
              </TableRow>
            </TableHeader>

            <TableBody>
              {filtered.map((doctor) => {
                const initials = doctor.fullName
                  .replace(/^Dr\.\s*/i, '')
                  .split(' ')
                  .map((part) => part[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()

                return (
                  <TableRow key={doctor.id}>
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-primary">
                          {initials}
                        </span>

                        <div>
                          <div className="font-medium text-foreground">
                            {doctor.fullName}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {doctor.email}
                          </div>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell>
                      <span className="inline-flex rounded-full bg-muted px-2.5 py-0.5 text-xs text-foreground">
                        {doctor.departmentName}
                      </span>
                    </TableCell>

                    <TableCell className="text-muted-foreground">
                      {doctor.specialization}
                    </TableCell>

                    <TableCell className="font-mono text-xs">
                      {doctor.licenseNumber}
                    </TableCell>

                    <TableCell className="text-right font-mono text-xs font-medium tabular-nums">
                      {formatCurrency(doctor.consultationFee)}
                    </TableCell>

                    {isAdmin && (
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            className="rounded-full"
                            aria-label={`Edit ${doctor.fullName}`}
                            onClick={() => openEdit(doctor)}
                          >
                            <Pencil className="size-3.5" />
                          </Button>

                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            className="rounded-full text-muted-foreground hover:text-destructive"
                            aria-label={`Delete ${doctor.fullName}`}
                            onClick={() => void handleDelete(doctor)}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    )}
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
              {editing ? 'Edit doctor profile' : 'Create doctor profile'}
            </DialogTitle>

            <DialogDescription>
              The user account must already exist in Staff &amp; Access with
              the Doctor role.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="doc-email">Doctor email account</Label>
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
                onValueChange={(value) => setDepartmentId(value ?? '')}
              >
                <SelectTrigger className="w-full">
                  <SelectValue>{modalDeptLabel}</SelectValue>
                </SelectTrigger>

                <SelectContent>
                  {departments.map((department) => (
                    <SelectItem
                      key={department.id}
                      value={String(department.id)}
                    >
                      {department.name}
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
                placeholder="Enter consultation fee"
                value={consultationFee}
                onChange={(e) => setConsultationFee(e.target.value)}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={saving}
                onClick={() => setOpen(false)}
              >
                Cancel
              </Button>

              <Button type="submit" disabled={saving || departments.length === 0}>
                {saving
                  ? 'Saving...'
                  : editing
                    ? 'Save changes'
                    : 'Create profile'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
