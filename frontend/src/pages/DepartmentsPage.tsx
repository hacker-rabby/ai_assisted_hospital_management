import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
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
    <div className="space-y-5">
      <PageHeader
        title="Departments"
        subtitle="Clinical specialties and service units."
        actions={
          isAdmin ? (
            <Button size="sm" onClick={openCreate}>
              <Plus className="size-4" />
              <span>Add department</span>
            </Button>
          ) : null
        }
      />

      <div className="rounded-lg border border-border bg-card">
        {loading ? (
          <div className="px-4 py-10 text-center text-sm text-muted-foreground">
            Loading departments...
          </div>
        ) : departments.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-muted-foreground">
            No departments configured yet.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Name</TableHead>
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
                    <TableCell className="font-medium text-foreground">{dept.name}</TableCell>
                    <TableCell className="max-w-md truncate text-muted-foreground">
                      {dept.description || '—'}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums">
                      {count}
                    </TableCell>
                    {isAdmin && (
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            aria-label={`Edit ${dept.name}`}
                            onClick={() => openEdit(dept)}
                          >
                            <Pencil className="size-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            className="text-muted-foreground hover:text-destructive"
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
