import { useEffect, useState, type ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import {
  Activity,
  Building2,
  CalendarClock,
  ClipboardList,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Pill,
  Receipt,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Users,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet'
import { useAuth } from '@/context/AuthContext'
import { healthApi } from '@/lib/api'
import { formatRoleLabel } from '@/lib/format'
import type { Role } from '@/types/hospital'

interface NavItem {
  to: string
  label: string
  icon: typeof LayoutDashboard
  roles: Role[]
}

const NAV_ITEMS: NavItem[] = [
  {
    to: '/',
    label: 'Overview',
    icon: LayoutDashboard,
    roles: ['ADMIN', 'DOCTOR', 'RECEPTIONIST', 'PATIENT'],
  },
  {
    to: '/appointments',
    label: 'Appointments',
    icon: CalendarClock,
    roles: ['ADMIN', 'RECEPTIONIST', 'DOCTOR', 'PATIENT'],
  },
  {
    to: '/patients',
    label: 'Patients',
    icon: Users,
    roles: ['ADMIN', 'RECEPTIONIST', 'DOCTOR'],
  },
  {
    to: '/doctors',
    label: 'Doctors',
    icon: Stethoscope,
    roles: ['ADMIN', 'RECEPTIONIST', 'DOCTOR', 'PATIENT'],
  },
  {
    to: '/departments',
    label: 'Departments',
    icon: Building2,
    roles: ['ADMIN', 'RECEPTIONIST', 'DOCTOR', 'PATIENT'],
  },
  {
    to: '/records',
    label: 'Medical Records',
    icon: FileText,
    roles: ['ADMIN', 'DOCTOR', 'PATIENT'],
  },
  {
    to: '/prescriptions',
    label: 'Prescriptions',
    icon: Pill,
    roles: ['ADMIN', 'DOCTOR', 'PATIENT'],
  },
  {
    to: '/billing',
    label: 'Billing',
    icon: Receipt,
    roles: ['ADMIN', 'RECEPTIONIST', 'PATIENT'],
  },
  {
    to: '/assistant',
    label: 'Clinical Assistant',
    icon: Sparkles,
    roles: ['ADMIN', 'DOCTOR', 'RECEPTIONIST', 'PATIENT'],
  },
  {
    to: '/users',
    label: 'Staff & Access',
    icon: ShieldCheck,
    roles: ['ADMIN'],
  },
]

const ALL_ROLES: Role[] = ['ADMIN', 'DOCTOR', 'RECEPTIONIST', 'PATIENT']

function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const { user, isPreview } = useAuth()
  if (!user) return null

  const items = NAV_ITEMS.filter((item) => item.roles.includes(user.role))

  return (
    <div className="flex h-full flex-col bg-sidebar">
      <div className="flex h-14 items-center gap-2.5 border-b border-sidebar-border px-4">
        <ClipboardList className="size-4 text-primary" />
        <span className="text-sm font-semibold tracking-tight text-foreground">
          Wardline HMS
        </span>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-3" aria-label="Primary">
        {items.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={onNavigate}
              className={({ isActive }) =>
                [
                  'flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium transition-colors duration-150',
                  isActive
                    ? 'bg-sidebar-accent text-foreground'
                    : 'text-muted-foreground hover:bg-sidebar-accent/70 hover:text-foreground',
                ].join(' ')
              }
            >
              <Icon className="size-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          )
        })}
      </nav>

      <div className="border-t border-sidebar-border px-4 py-3 text-xs text-muted-foreground">
        <div className="truncate font-medium text-foreground">{user.email}</div>
        <div>
          {formatRoleLabel(user.role)}
          {isPreview ? ' (Preview)' : ''}
        </div>
      </div>
    </div>
  )
}

export function AppShell({ children }: { children: ReactNode }) {
  const { user, isPreview, enterPreview, signOut } = useAuth()
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [apiHealthy, setApiHealthy] = useState<boolean | null>(null)

  useEffect(() => {
    if (isPreview) return
    let mounted = true
    healthApi
      .check()
      .then((res) => {
        if (mounted) setApiHealthy(res.status === 'up')
      })
      .catch(() => {
        if (mounted) setApiHealthy(false)
      })
    return () => {
      mounted = false
    }
  }, [isPreview, location.pathname])

  const currentItem = NAV_ITEMS.find((item) =>
    item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to)
  )

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <aside className="hidden w-[248px] shrink-0 border-r border-sidebar-border bg-sidebar lg:block">
        <div className="sticky top-0 h-screen">
          <SidebarNav />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-border bg-card px-4 lg:px-6">
          <div className="flex items-center gap-3">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger
                render={
                  <Button
                    variant="outline"
                    size="icon-sm"
                    className="lg:hidden"
                    aria-label="Open navigation"
                  />
                }
              >
                <Menu className="size-4" />
              </SheetTrigger>
              <SheetContent side="left" className="w-[248px] p-0">
                <SidebarNav onNavigate={() => setMobileOpen(false)} />
              </SheetContent>
            </Sheet>
            <span className="text-sm font-medium text-foreground">
              {currentItem?.label ?? 'Wardline HMS'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div
              className="hidden items-center gap-1.5 rounded-md border border-border px-2.5 py-1 text-xs text-muted-foreground sm:flex"
              title={
                isPreview
                  ? 'Running in offline UI preview mode with sample data'
                  : apiHealthy
                    ? 'Spring Boot API reachable'
                    : 'Spring Boot API offline'
              }
            >
              <Activity
                className={`size-3.5 ${
                  isPreview
                    ? 'text-amber-600'
                    : apiHealthy === true
                      ? 'text-primary'
                      : apiHealthy === false
                        ? 'text-destructive'
                        : 'text-muted-foreground'
                }`}
              />
              <span>
                {isPreview
                  ? 'Preview mode'
                  : apiHealthy === true
                    ? 'API connected'
                    : apiHealthy === false
                      ? 'API offline'
                      : 'Checking API'}
              </span>
            </div>

            {user && (
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button variant="outline" size="sm" className="max-w-[200px] truncate" />
                  }
                >
                  <span className="truncate">{user.email}</span>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel className="font-normal">
                    <div className="truncate text-xs font-medium text-foreground">
                      {user.email}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {formatRoleLabel(user.role)}
                      {isPreview ? ' · Preview' : ''}
                    </div>
                  </DropdownMenuLabel>
                  {isPreview && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuLabel className="text-xs text-muted-foreground">
                        Switch preview role
                      </DropdownMenuLabel>
                      {ALL_ROLES.map((r) => (
                        <DropdownMenuItem
                          key={r}
                          onClick={() => enterPreview(r)}
                          className={r === user.role ? 'font-medium text-primary' : ''}
                        >
                          <span>{formatRoleLabel(r)}</span>
                        </DropdownMenuItem>
                      ))}
                    </>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={signOut} className="text-destructive">
                    <LogOut className="size-4" />
                    <span>{isPreview ? 'Exit preview' : 'Sign out'}</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  )
}
