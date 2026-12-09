
import {
  useCallback,
  useEffect,
  useState,
  type ComponentProps,
} from 'react'
import { KeyRound, Plus, Power } from 'lucide-react'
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

export function UsersPage() {
  const [users, setUsers] = useState<AdminUserResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [createOpen, setCreateOpen] = useState(false)
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<Role>('DOCTOR')
  const [creating, setCreating] = useState(false)

  const [resetTarget, setResetTarget] = useState<AdminUserResponse | null>(null)
  const [newPassword, setNewPassword] = useState('')
  const [resetting, setResetting] = useState(false)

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
          : 'Failed to load user accounts.'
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
        err instanceof Error ? err.message : 'Failed to create user.'
      )
    } finally {
      setCreating(false)
    }
  }

  const handleResetPassword: ComponentProps<'form'>['onSubmit'] = async (e) => {
    e.preventDefault()

    if (!resetTarget) return

    if (newPassword.length < 8) {
      toast.error('New password must be at least 8 characters.')
      return
    }

    setResetting(true)

    try {
      await adminUsersApi.resetPassword(resetTarget.id, {
        newPassword,
      })

      toast.success(`Password updated for ${resetTarget.fullName}.`)

      setResetTarget(null)
      setNewPassword('')
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to reset password.'
      )
    } finally {
      setResetting(false)
    }
  }

  async function handleToggleStatus(user: AdminUserResponse) {
    try {
      await adminUsersApi.updateStatus(user.id, !user.active)

      toast.success(
        `${user.fullName} is now ${!user.active ? 'active' : 'inactive'}.`
      )

      await loadUsers()
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : 'Could not update account status.'
      )
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Staff & Access"
        subtitle="Provision hospital accounts, assign roles, and manage access state."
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
                <TableHead>Name</TableHead>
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
                    <RoleBadge role={user.role} />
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
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={() => {
                          setResetTarget(user)
                          setNewPassword('')
                        }}
                      >
                        <KeyRound className="size-3" />
                        Reset password
                      </Button>

                      <Button
                        variant="ghost"
                        size="xs"
                        onClick={() => void handleToggleStatus(user)}
                      >
                        <Power className="size-3" />
                        {user.active ? 'Disable' : 'Activate'}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      {/* Create User Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create user account</DialogTitle>
            <DialogDescription>
              Create login credentials for staff or patients before linking
              clinical profiles.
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
                  <SelectItem value="RECEPTIONIST">Receptionist</SelectItem>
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

      {/* Reset Password Dialog */}
      <Dialog
        open={Boolean(resetTarget)}
        onOpenChange={(next) => {
          if (!next && !resetting) {
            setResetTarget(null)
            setNewPassword('')
          }
        }}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Reset password</DialogTitle>
            <DialogDescription>
              Set a new password for {resetTarget?.fullName}.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleResetPassword} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="reset-pw">New password</Label>
              <Input
                id="reset-pw"
                type="password"
                required
                minLength={8}
                placeholder="At least 8 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={resetting}
                onClick={() => {
                  setResetTarget(null)
                  setNewPassword('')
                }}
              >
                Cancel
              </Button>

              <Button type="submit" disabled={resetting}>
                {resetting ? 'Updating...' : 'Update password'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
