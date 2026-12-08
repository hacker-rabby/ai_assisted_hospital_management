import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  BedDouble,
  Building2,
  HeartPulse,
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

const WARD_ALLOCATION = [
  { name: 'General Inpatient Wards', used: 980, total: 1200, color: '#14b8a6' },
  { name: 'Intensive Care (ICU)', used: 35, total: 40, color: '#a855f7' },
  { name: 'Emergency & Observation', used: 145, total: 190, color: '#38bdf8' },
  { name: 'Surgical & Recovery', used: 84, total: 126, color: '#34d399' },
]

export function DepartmentsPage() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'ADMIN'
  const canSeeBilling = user?.role === 'ADMIN' || user?.role === 'RECEPTIONIST' || user?.role === 'PATIENT'

  const [departments, setDepartments] = useState<DepartmentResponse[]>([])
  const [doctors, setDoctors] = useState<DoctorResponse[]>([])
  const [loading, setLoading] = useState(true)

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<DepartmentResponse | null>(null)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [saving, setSaving] = useState(false)

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [depts, docs] = await Promise.all([
        departmentsApi.list(),
        doctorsApi.list().catch(() => []),
      ])
      setDepartments(depts)
      setDoctors(docs)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load departments.')
    } finally {
      setLoading(false)
    }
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

  function openEdit(dept: DepartmentResponse) {
    setEditing(dept)
    setName(dept.name)
    setDescription(dept.description ?? '')
    setDialogOpen(true)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) {
      toast.error('Department name is required.')
      return
    }
    setSaving(true)
    try {
      if (editing) {
        await departmentsApi.update(editing.id, {
          name: name.trim(),
          description: description.trim(),
        })
        toast.success('Department updated.')
      } else {
        await departmentsApi.create({
          name: name.trim(),
          description: description.trim(),
        })
        toast.success('Department created.')
      }
      setDialogOpen(false)
      void loadData()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save department.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(dept: DepartmentResponse) {
    try {
      await departmentsApi.remove(dept.id)
      toast.success(`Removed ${dept.name}.`)
      void loadData()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Cannot delete department.')
    }
  }

  return (
    <div className="space-y-5 pb-6">
      <PageHero
        pillLabel="Clinical Facilities · 1,556 Beds"
        title="Facilities"
        subtitle="Hospital departments, ward bed allocations, and outpatient service units."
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
            value: departments.length,
            unit: 'active units',
            badge: 'Operational',
            badgeTone: 'positive',
            icon: <Building2 className="size-3.5" />,
            spark: [3, 4, 4, 5, 5, 6, 6, 7],
          },
          {
            label: 'Bed Capacity',
            value: '1,556',
            unit: 'total beds',
            badge: '312 free',
            badgeTone: 'positive',
            icon: <BedDouble className="size-3.5" />,
            spark: [7, 7, 8, 8, 9, 8, 9, 9],
          },
          {
            label: 'ICU Capacity',
            value: '5 / 40',
            unit: 'beds free',
            badge: 'Live',
            badgeTone: 'danger',
            icon: <HeartPulse className="size-3.5" />,
            spark: [5, 4, 6, 5, 4, 6, 5, 5],
          },
          {
            label: 'Assigned Staff',
            value: doctors.length,
            unit: 'physicians',
            badge: 'Rostered',
            badgeTone: 'neutral',
            icon: <Stethoscope className="size-3.5" />,
            spark: [4, 5, 5, 6, 7, 7, 8, 8],
          },
        ]}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="rounded-3xl border border-border bg-card p-5 shadow-xs lg:col-span-8">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex size-8 items-center justify-center rounded-xl bg-muted text-primary">
                <Building2 className="size-4" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  Departments Directory
                </h2>
                <p className="text-xs text-muted-foreground">
                  {departments.length} configured clinical service unit{departments.length === 1 ? '' : 's'}
                </p>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="py-10 text-center text-sm text-muted-foreground">
              Loading departments...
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
                  {isAdmin && <TableHead className="text-right">Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {departments.map((dept) => {
                  const count = doctors.filter((d) => d.departmentId === dept.id).length
                  return (
                    <TableRow key={dept.id}>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        #{dept.id}
                      </TableCell>
                      <TableCell>
                        <span className="font-medium text-foreground">{dept.name}</span>
                      </TableCell>
                      <TableCell className="max-w-md truncate text-muted-foreground">
                        {dept.description || '—'}
                      </TableCell>
                      <TableCell className="text-right">
                        <span className="inline-flex rounded-full bg-muted px-2.5 py-0.5 font-mono text-xs font-medium tabular-nums">
                          {count}
                        </span>
                      </TableCell>
                      {isAdmin && (
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              className="rounded-full"
                              aria-label={`Edit ${dept.name}`}
                              onClick={() => openEdit(dept)}
                            >
                              <Pencil className="size-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              className="rounded-full text-muted-foreground hover:text-destructive"
                              aria-label={`Delete ${dept.name}`}
                              onClick={() => handleDelete(dept)}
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

        <section className="critical-care-bg flex flex-col justify-between rounded-3xl p-5 text-white shadow-xs lg:col-span-4">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex size-8 items-center justify-center rounded-xl bg-white/10">
                <Activity className="size-4" />
              </span>
              <div>
                <h2 className="text-sm font-semibold">Ward &amp; ICU Allocation</h2>
                <p className="text-xs text-white/70">Live bed utilization by unit</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-medium">
              <span className="size-1.5 rounded-full bg-emerald-400" />
              Live
            </span>
          </div>

          <div className="my-5 space-y-4 text-xs">
            {WARD_ALLOCATION.map((ward) => {
              const pct = Math.round((ward.used / ward.total) * 100)
              return (
                <div key={ward.name}>
                  <div className="mb-1.5 flex items-center justify-between text-white/90">
                    <span>{ward.name}</span>
                    <span className="font-mono tabular-nums">
                      {ward.used} / {ward.total} ({pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-white/15">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${pct}%`, backgroundColor: ward.color }}
                    />
                  </div>
                </div>
              )
            })}
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-xs">
            <span className="text-white/80">Oxygen &amp; ventilator readiness</span>
            <span className="font-mono font-semibold text-emerald-200">95%</span>
          </div>
        </section>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit department' : 'Add department'}</DialogTitle>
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
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dept-desc">Description</Label>
              <Textarea
                id="dept-desc"
                rows={3}
                maxLength={500}
                placeholder="Cardiac diagnostics, outpatient clinics, and follow-ups"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : editing ? 'Save changes' : 'Create department'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
