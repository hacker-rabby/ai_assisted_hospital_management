
import {
  useCallback,
  useEffect,
  useState,
  type ComponentProps,
} from 'react'
import { Plus, Power} from 'lucide-react'
import { toast } from 'sonner'

import { PageHeader } from '@/components/PageHeader'
import { RoleBadge } from '@/components/StatusBadge'
import { Badge } from '@/components/ui/badge'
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

import { adminUsersApi } from '@/lib/api'
import { formatRoleLabel } from '@/lib/format'
import type { AdminUserResponse, Role } from '@/types/hospital'

const roles: Role[] = [
  'PATIENT',
  'DOCTOR',
  'RECEPTIONIST',
  'ADMIN',
]

export function UsersPage() {
  const [users, setUsers] = useState<AdminUserResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [updatingRoleId, setUpdatingRoleId] = useState<number | null>(null)
  const [updatingStatusId, setUpdatingStatusId] = useState<number | null>(null)

  const [createOpen, setCreateOpen] = useState(false)
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<Role>('DOCTOR')
  const [creating, setCreating] = useState(false)

  const loadUsers = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const data = await adminUsersApi.list()
      setUsers(data)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to load user accounts.',
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadUsers()
  }, [loadUsers])

  const handleCreate: ComponentProps<'form'>['onSubmit'] = async (e) => {
    e.preventDefault()

    if (password.length < 8) {
      toast.error('Password must be at least 8 characters.')
      return
    }

    setCreating(true)

    try {
      await adminUsersApi.create({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        role,
      })

      toast.success(`Created ${formatRoleLabel(role)} account.`)

      setCreateOpen(false)
      setFullName('')
      setEmail('')
      setPassword('')
      setRole('DOCTOR')

      await loadUsers()
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to create user.',
      )
    } finally {
      setCreating(false)
    }
  }

  async function handleChangeRole(user: AdminUserResponse, newRole: Role) {
    if (user.role === newRole) return

    setUpdatingRoleId(user.id)

    try {
      await adminUsersApi.changeRole(user.id, newRole)

      toast.success(
        `${user.fullName}'s role changed to ${formatRoleLabel(newRole)}.`,
      )

      await loadUsers()
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : 'Could not update user role.',
      )
    } finally {
      setUpdatingRoleId(null)
    }
  }

  async function handleToggleStatus(user: AdminUserResponse) {
    setUpdatingStatusId(user.id)

    try {
      await adminUsersApi.updateStatus(user.id, !user.active)

      toast.success(
        `${user.fullName} is now ${!user.active ? 'active' : 'inactive'}.`,
      )

      await loadUsers()
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : 'Could not update account status.',
      )
    } finally {
      setUpdatingStatusId(null)
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Staff & Access"
        subtitle="Create accounts, manage user roles, and control access."
        actions={
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="size-4" />
            <span>Create user</span>
          </Button>
        }
      />

      <div className="rounded-lg border border-border bg-card">
        {loading ? (
          <div className="px-4 py-10 text-center text-sm text-muted-foreground">
            Loading accounts...
          </div>
        ) : error ? (
          <div className="space-y-3 px-4 py-10 text-center">
            <p className="text-sm text-destructive">{error}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void loadUsers()}
            >
              Retry
            </Button>
          </div>
        ) : users.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-muted-foreground">
            No user accounts found.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Name / Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    #{user.id}
                  </TableCell>

                  <TableCell>
                    <div className="font-medium text-foreground">
                      {user.fullName}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {user.email}
                    </div>
                  </TableCell>

                  <TableCell>
                    <div className="min-w-36 space-y-1.5">
                      <RoleBadge role={user.role} />
                      <Select
                        value={user.role}
                        disabled={updatingRoleId === user.id}
                        onValueChange={(value) => {
                          if (value) {
                            void handleChangeRole(user, value as Role)
                          }
                        }}
                      >
                        <SelectTrigger className="h-8 w-full">
                          <SelectValue>
                            {updatingRoleId === user.id
                              ? 'Updating...'
                              : 'Change role'}
                          </SelectValue>
                        </SelectTrigger>

                        <SelectContent>
                          {roles.map((item) => (
                            <SelectItem key={item} value={item}>
                              {formatRoleLabel(item)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </TableCell>

                  <TableCell>
                    <Badge
                      variant="outline"
                      className={`rounded-md font-medium ${
                        user.active
                          ? 'border-teal-200 bg-teal-50 text-teal-800'
                          : 'border-rose-200 bg-rose-50 text-rose-700'
                      }`}
                    >
                      {user.active ? 'Active' : 'Disabled'}
                    </Badge>
                  </TableCell>

                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="xs"
                      disabled={updatingStatusId === user.id}
                      onClick={() => void handleToggleStatus(user)}
                    >
                      <Power className="size-3" />
                      {updatingStatusId === user.id
                        ? 'Updating...'
                        : user.active
                          ? 'Disable'
                          : 'Activate'}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create user account</DialogTitle>
            <DialogDescription>
              Create login credentials for hospital staff or patients.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="user-name">Full name</Label>
              <Input
                id="user-name"
                required
                maxLength={100}
                placeholder="Dr. Farhan Ahmed"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="user-email">Email</Label>
              <Input
                id="user-email"
                type="email"
                required
                placeholder="dr.farhan@hospital.org"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Role</Label>
              <Select
                value={role}
                onValueChange={(value) =>
                  setRole((value as Role) ?? 'DOCTOR')
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue>{formatRoleLabel(role)}</SelectValue>
                </SelectTrigger>

                <SelectContent>
                  <SelectItem value="DOCTOR">Doctor</SelectItem>
                  <SelectItem value="RECEPTIONIST">
                    Receptionist
                  </SelectItem>
                  <SelectItem value="ADMIN">Administrator</SelectItem>
                  <SelectItem value="PATIENT">Patient</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="user-pw">Initial password</Label>
              <Input
                id="user-pw"
                type="password"
                required
                minLength={8}
                placeholder="At least 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={creating}
                onClick={() => setCreateOpen(false)}
              >
                Cancel
              </Button>

              <Button type="submit" disabled={creating}>
                {creating ? 'Creating...' : 'Create account'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
