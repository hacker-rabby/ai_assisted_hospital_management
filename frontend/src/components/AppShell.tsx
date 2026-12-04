import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  Activity,
  Bell,
  Building2,
  CalendarClock,
  FileText,
  Home,
  LogOut,
  Menu,
  Pill,
  Plus,
  Receipt,
  Search,
  ShieldCheck,
  Sparkles,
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

interface PrimaryNavItem {
  to: string
  label: string
  icon: typeof Home
  roles: Role[]
  matchPrefixes: string[]
}

const PRIMARY_NAV: PrimaryNavItem[] = [
  {
    to: '/',
    label: 'Overview',
    icon: Home,
    roles: ['ADMIN', 'DOCTOR', 'RECEPTIONIST', 'PATIENT'],
    matchPrefixes: ['/'],
  },
  {
    to: '/patients',
    label: 'Patients',
    icon: Users,
    roles: ['ADMIN', 'RECEPTIONIST', 'DOCTOR'],
    matchPrefixes: ['/patients', '/records', '/prescriptions'],
  },
  {
    to: '/appointments',
    label: 'Schedule',
    icon: CalendarClock,
    roles: ['ADMIN', 'RECEPTIONIST', 'DOCTOR', 'PATIENT'],
    matchPrefixes: ['/appointments'],
  },
  {
    to: '/departments',
    label: 'Facilities',
    icon: Building2,
    roles: ['ADMIN', 'RECEPTIONIST', 'DOCTOR', 'PATIENT'],
    matchPrefixes: ['/departments', '/billing', '/assistant'],
  },
  {
    to: '/doctors',
    label: 'Staff',
    icon: ShieldCheck,
    roles: ['ADMIN', 'RECEPTIONIST', 'DOCTOR', 'PATIENT'],
    matchPrefixes: ['/doctors', '/users'],
  },
]

const SECONDARY_LINKS: Array<{
  to: string
  label: string
  icon: typeof FileText
  roles: Role[]
}> = [
  { to: '/records', label: 'Medical Records', icon: FileText, roles: ['ADMIN', 'DOCTOR', 'PATIENT'] },
  { to: '/prescriptions', label: 'Prescriptions', icon: Pill, roles: ['ADMIN', 'DOCTOR', 'PATIENT'] },
  { to: '/billing', label: 'Billing', icon: Receipt, roles: ['ADMIN', 'RECEPTIONIST', 'PATIENT'] },
  { to: '/assistant', label: 'Clinical Assistant', icon: Sparkles, roles: ['ADMIN', 'DOCTOR', 'RECEPTIONIST', 'PATIENT'] },
  { to: '/users', label: 'Staff & Access', icon: ShieldCheck, roles: ['ADMIN'] },
]

const ALL_ROLES: Role[] = ['ADMIN', 'DOCTOR', 'RECEPTIONIST', 'PATIENT']

export function AppShell({ children }: { children: ReactNode }) {
  const { user, isPreview, enterPreview, signOut } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [apiHealthy, setApiHealthy] = useState<boolean | null>(null)
  const [searchText, setSearchText] = useState('')

  const isOverview = location.pathname === '/'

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

  if (!user) return null

  const primaryItems = PRIMARY_NAV.filter((item) => item.roles.includes(user.role))
  const secondaryItems = SECONDARY_LINKS.filter((item) => item.roles.includes(user.role))

  function isItemActive(item: PrimaryNavItem): boolean {
    if (item.to === '/') return location.pathname === '/'
    return item.matchPrefixes.some((p) => p !== '/' && location.pathname.startsWith(p))
  }

  function handleGlobalSearch(e: FormEvent) {
    e.preventDefault()
    const q = searchText.trim().toLowerCase()
    if (!q) return
    if (q.includes('rx') || q.includes('presc') || q.includes('med')) {
      navigate('/prescriptions')
    } else if (q.includes('record') || q.includes('diag')) {
      navigate('/records')
    } else if (q.includes('doc') || q.includes('staff')) {
      navigate('/doctors')
    } else if (q.includes('dept') || q.includes('ward') || q.includes('room')) {
      navigate('/departments')
    } else if (q.includes('bill') || q.includes('inv')) {
      navigate('/billing')
    } else if (q.includes('sched') || q.includes('appt')) {
      navigate('/appointments')
    } else if (user && ['ADMIN', 'RECEPTIONIST', 'DOCTOR'].includes(user.role)) {
      navigate('/patients')
    } else {
      navigate('/assistant')
    }
    setSearchText('')
  }

  const initials = user.email
    .split('@')[0]
    .slice(0, 2)
    .toUpperCase()

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className={isOverview ? 'hospital-hero-bg pb-6' : 'bg-[#0e343a]'}>
        <header className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-4 px-4 lg:px-8">
          <div className="flex items-center gap-3">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="text-white hover:bg-white/10 lg:hidden"
                    aria-label="Open navigation"
                  />
                }
              >
                <Menu className="size-4" />
              </SheetTrigger>
              <SheetContent side="left" className="w-[260px] bg-[#0e343a] p-4 text-white">
                <div className="mb-5 flex items-center gap-2.5">
                  <div className="flex size-8 items-center justify-center rounded-full bg-white text-[#0e343a]">
                    <Plus className="size-4 stroke-[2.5]" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold leading-tight">Wardline</div>
                    <div className="text-[9px] tracking-widest text-white/65">HOSPITAL OS</div>
                  </div>
                </div>
                <nav className="space-y-1">
                  {primaryItems.map((item) => {
                    const Icon = item.icon
                    const active = isItemActive(item)
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        onClick={() => setMobileOpen(false)}
                        className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm ${
                          active ? 'bg-white text-[#0f2a2e] font-medium' : 'text-white/80 hover:bg-white/10'
                        }`}
                      >
                        <Icon className="size-4" />
                        <span>{item.label}</span>
                      </NavLink>
                    )
                  })}
                  <div className="my-3 border-t border-white/15 pt-3 text-[11px] uppercase tracking-wider text-white/50">
                    Clinical & Operations
                  </div>
                  {secondaryItems.map((item) => {
                    const Icon = item.icon
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        onClick={() => setMobileOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm ${
                            isActive ? 'bg-white/20 text-white font-medium' : 'text-white/75 hover:bg-white/10'
                          }`
                        }
                      >
                        <Icon className="size-4" />
                        <span>{item.label}</span>
                      </NavLink>
                    )
                  })}
                </nav>
              </SheetContent>
            </Sheet>

            <NavLink to="/" className="flex items-center gap-2.5 text-white">
              <div className="flex size-8 items-center justify-center rounded-full bg-white text-[#0e343a]">
                <Plus className="size-4 stroke-[2.6]" />
              </div>
              <div className="leading-none">
                <div className="text-sm font-semibold tracking-tight">Wardline</div>
                <div className="mt-0.5 text-[9px] tracking-[0.14em] text-white/65">
                  HOSPITAL OS
                </div>
              </div>
            </NavLink>
          </div>

          <nav
            className="hidden items-center gap-1 rounded-full border border-white/15 bg-white/10 p-1 backdrop-blur-sm lg:flex"
            aria-label="Primary"
          >
            {primaryItems.map((item) => {
              const Icon = item.icon
              const active = isItemActive(item)
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-white text-[#0f2a2e] shadow-xs'
                      : 'text-white/80 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {active && <Icon className="size-3.5" />}
                  <span>{item.label}</span>
                </NavLink>
              )
            })}
          </nav>

          <div className="flex items-center gap-2">
            <form onSubmit={handleGlobalSearch} className="relative hidden md:block">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-white/60" />
              <input
                type="search"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Search patients, staff, rooms..."
                className="h-8 w-52 rounded-full border border-white/15 bg-white/10 pr-3 pl-8 text-xs text-white placeholder:text-white/60 focus:border-white/35 focus:outline-none lg:w-60"
              />
            </form>

            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <button
                    type="button"
                    aria-label="Clinical alerts and status"
                    className="relative flex size-8 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white/90 hover:bg-white/20"
                  />
                }
              >
                <Bell className="size-4" />
                <span className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-rose-400" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-72">
                <DropdownMenuLabel className="flex items-center justify-between text-xs">
                  <span>Ward Alerts & Status</span>
                  <span className="flex items-center gap-1 font-normal text-muted-foreground">
                    <Activity className="size-3 text-primary" />
                    {isPreview
                      ? 'Preview'
                      : apiHealthy
                        ? 'API Online'
                        : 'API Offline'}
                  </span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate('/')}>
                  <span className="text-xs">2 critical patients flagged for ICU bed assignment</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/prescriptions')}>
                  <span className="text-xs">3 critical medications running low</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <button
                    type="button"
                    aria-label="User menu"
                    className="flex size-8 items-center justify-center rounded-full border border-white/25 bg-white/20 text-xs font-semibold text-white hover:bg-white/30"
                  />
                }
              >
                {initials}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuLabel className="font-normal">
                  <div className="truncate text-xs font-medium text-foreground">
                    {user.email}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {formatRoleLabel(user.role)}
                    {isPreview ? ' · Preview mode' : ''}
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuLabel className="text-[11px] text-muted-foreground">
                  Clinical Modules
                </DropdownMenuLabel>
                {secondaryItems.map((item) => {
                  const Icon = item.icon
                  return (
                    <DropdownMenuItem key={item.to} onClick={() => navigate(item.to)}>
                      <Icon className="size-3.5" />
                      <span>{item.label}</span>
                    </DropdownMenuItem>
                  )
                })}
                {isPreview && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuLabel className="text-[11px] text-muted-foreground">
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
          </div>
        </header>

        {!isOverview && (
          <div className="border-t border-white/10 bg-[#0b2a2f]">
            <div className="mx-auto flex max-w-[1320px] items-center gap-1 overflow-x-auto px-4 py-2 lg:px-8">
              {secondaryItems.map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'text-white/65 hover:bg-white/10 hover:text-white'
                      }`
                    }
                  >
                    <Icon className="size-3.5" />
                    <span>{item.label}</span>
                  </NavLink>
                )
              })}
            </div>
          </div>
        )}

        {isOverview && (
          <div className="mx-auto max-w-[1320px] px-4 pt-3 lg:px-8">{children}</div>
        )}
      </div>

      {!isOverview && (
        <main className="mx-auto w-full max-w-[1320px] px-4 py-6 lg:px-8">
          {children}
        </main>
      )}
    </div>
  )
}
