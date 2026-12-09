
import { useCallback, useEffect, useState, type ComponentProps } from 'react'
import { Link } from 'react-router-dom'
import {
  Building2,
  Pencil,
  Plus,
  Receipt,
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { useAuth } from '@/context/AuthContext'
import { departmentsApi, doctorsApi } from '@/lib/api'
import type { DepartmentResponse, DoctorResponse } from '@/types/hospital'

export function DepartmentsPage() {
  const { user } = useAuth()

  const isAdmin = user?.role === 'ADMIN'
  const canSeeBilling =
    user?.role === 'ADMIN' ||
    user?.role === 'RECEPTIONIST' ||
    user?.role === 'PATIENT'

  const [departments, setDepartments] = useState<DepartmentResponse[]>([])
  const [doctors, setDoctors] = useState<DoctorResponse[]>([])

  const [loading, setLoading] = useState(true)
  const [departmentError, setDepartmentError] = useState<string | null>(null)
  const [doctorError, setDoctorError] = useState<string | null>(null)

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<DepartmentResponse | null>(null)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [saving, setSaving] = useState(false)

  const loadData = useCallback(async () => {
    setLoading(true)
    setDepartmentError(null)
    setDoctorError(null)

    const [departmentResult, doctorResult] = await Promise.allSettled([
      departmentsApi.list(),
      doctorsApi.list(),
    ])

    if (departmentResult.status === 'fulfilled') {
      setDepartments(departmentResult.value)
    } else {
      setDepartmentError(
        departmentResult.reason instanceof Error
          ? departmentResult.reason.message
          : 'Failed to load departments.',
      )
    }

    if (doctorResult.status === 'fulfilled') {
      setDoctors(doctorResult.value)
    } else {
      setDoctorError(
        doctorResult.reason instanceof Error
          ? doctorResult.reason.message
          : 'Failed to load doctors.',
      )
    }

    setLoading(false)
  }, [])

  useEffect(() => {
    void loadData()
  }, [loadData])

  function openCreate() {
    setEditing(null)
    setName('')
    setDescription('')
    setDialogOpen(true)
  }

  function openEdit(department: DepartmentResponse) {
    setEditing(department)
    setName(department.name)
    setDescription(department.description ?? '')
    setDialogOpen(true)
  }

  const handleSubmit: ComponentProps<'form'>['onSubmit'] = async (event) => {
    event.preventDefault()

    if (!name.trim()) {
      toast.error('Department name is required.')
      return
    }

    setSaving(true)

    try {
      const request = {
        name: name.trim(),
        description: description.trim(),
      }

      if (editing) {
        await departmentsApi.update(editing.id, request)
        toast.success('Department updated.')
      } else {
        await departmentsApi.create(request)
        toast.success('Department created.')
      }

      setDialogOpen(false)
      await loadData()
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to save department.',
      )
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(department: DepartmentResponse) {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${department.name}?`,
    )

    if (!confirmed) return

    try {
      await departmentsApi.remove(department.id)
      toast.success(`Removed ${department.name}.`)
      await loadData()
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Cannot delete department.',
      )
    }
  }

  return (
    <div className="space-y-5 pb-6">
      <PageHero
        pillLabel="Clinical Services"
        title="Facilities"
        subtitle="Manage hospital departments and their assigned physicians."
        actions={
          <>
            {canSeeBilling && (
              <Link
                to="/billing"
                className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-medium text-white backdrop-blur-sm transition-colors hover:bg-white/20"
              >
                <Receipt className="size-3.5" />
                <span>Billing &amp; Invoices</span>
              </Link>
            )}

            {isAdmin && (
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex items-center gap-2.5 rounded-full bg-white py-1.5 pr-1.5 pl-4 text-xs font-semibold text-[#0f2a2e] shadow-xs transition-colors hover:bg-white/90"
              >
                <span>Add Department</span>
                <span className="flex size-6 items-center justify-center rounded-full bg-[#0f5e63] text-white">
                  <Plus className="size-3.5" />
                </span>
              </button>
            )}
          </>
        }
        kpis={[
          {
            label: 'Departments',
            value: departmentError ? '—' : departments.length,
            unit: 'configured units',
            badge: departmentError ? 'Unavailable' : 'From database',
            badgeTone: departmentError ? 'danger' : 'positive',
            icon: <Building2 className="size-3.5" />,
            spark: [],
          },
          {
            label: 'Physicians',
            value: doctorError ? '—' : doctors.length,
            unit: 'registered doctors',
            badge: doctorError ? 'Unavailable' : 'From database',
            badgeTone: doctorError ? 'danger' : 'positive',
            icon: <Stethoscope className="size-3.5" />,
            spark: [],
          },
        ]}
      />

      <section className="rounded-3xl border border-border bg-card p-5 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-xl bg-muted text-primary">
              <Building2 className="size-4" />
            </span>

            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Departments Directory
              </h2>
              <p className="text-xs text-muted-foreground">
                {departmentError
                  ? 'Department information is unavailable.'
                  : `${departments.length} configured department${departments.length === 1 ? '' : 's'}`}
              </p>
            </div>
          </div>

          {departmentError && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void loadData()}
              disabled={loading}
            >
              Retry
            </Button>
          )}
        </div>

        {loading ? (
          <div className="py-10 text-center text-sm text-muted-foreground">
            Loading departments...
          </div>
        ) : departmentError ? (
          <div className="py-10 text-center">
            <p className="text-sm text-destructive">{departmentError}</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-3"
              onClick={() => void loadData()}
            >
              Try again
            </Button>
          </div>
        ) : departments.length === 0 ? (
          <div className="py-10 text-center text-sm text-muted-foreground">
            No departments configured yet.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="text-right">Doctors</TableHead>
                {isAdmin && (
                  <TableHead className="text-right">Actions</TableHead>
                )}
              </TableRow>
            </TableHeader>

            <TableBody>
              {departments.map((department) => {
                const doctorCount = doctorError
                  ? null
                  : doctors.filter(
                      (doctor) => doctor.departmentId === department.id,
                    ).length

                return (
                  <TableRow key={department.id}>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      #{department.id}
                    </TableCell>

                    <TableCell>
                      <span className="font-medium text-foreground">
                        {department.name}
                      </span>
                    </TableCell>

                    <TableCell className="max-w-md truncate text-muted-foreground">
                      {department.description || '—'}
                    </TableCell>

                    <TableCell className="text-right">
                      <span className="inline-flex rounded-full bg-muted px-2.5 py-0.5 font-mono text-xs font-medium tabular-nums">
                        {doctorCount ?? '—'}
                      </span>
                    </TableCell>

                    {isAdmin && (
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            className="rounded-full"
                            aria-label={`Edit ${department.name}`}
                            onClick={() => openEdit(department)}
                          >
                            <Pencil className="size-3.5" />
                          </Button>

                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            className="rounded-full text-muted-foreground hover:text-destructive"
                            aria-label={`Delete ${department.name}`}
                            onClick={() => void handleDelete(department)}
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

        {!loading && !doctorError && !departmentError && doctors.length === 0 && (
          <p className="mt-3 text-xs text-muted-foreground">
            No doctors are currently registered.
          </p>
        )}

        {doctorError && !loading && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-muted/40 px-3 py-2">
            <p className="text-xs text-muted-foreground">
              Doctor counts are unavailable: {doctorError}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void loadData()}
            >
              Retry
            </Button>
          </div>
        )}
      </section>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editing ? 'Edit department' : 'Add department'}
            </DialogTitle>
            <DialogDescription>
              Departments group physicians and outpatient consultations.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="dept-name">Department name</Label>
              <Input
                id="dept-name"
                required
                maxLength={100}
                placeholder="Cardiology"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="dept-desc">Description</Label>
              <Textarea
                id="dept-desc"
                rows={3}
                maxLength={500}
                placeholder="Department description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
                disabled={saving}
              >
                Cancel
              </Button>

              <Button type="submit" disabled={saving}>
                {saving
                  ? 'Saving...'
                  : editing
                    ? 'Save changes'
                    : 'Create department'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
