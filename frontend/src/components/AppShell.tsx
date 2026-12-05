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
  Pill,
  Plus,
  Receipt,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react'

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

interface SecondaryNavItem {
  to: string
  label: string
  icon: typeof FileText
  roles: Role[]
}

const PRIMARY_NAV: PrimaryNavItem[] = [
  {
    to: '/overview',
    label: 'Overview',
    icon: Home,
    roles: ['ADMIN', 'DOCTOR', 'RECEPTIONIST', 'PATIENT'],
    matchPrefixes: ['/overview'],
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

const SECONDARY_LINKS: SecondaryNavItem[] = [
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

const ALL_ROLES: Role[] = [
  'ADMIN',
  'DOCTOR',
  'RECEPTIONIST',
  'PATIENT',
]

export function AppShell({ children }: { children: ReactNode }) {
  const { user, isPreview, enterPreview, signOut } = useAuth()

  const location = useLocation()
  const navigate = useNavigate()

  const [mobileOpen, setMobileOpen] = useState(false)
  const [apiHealthy, setApiHealthy] = useState<boolean | null>(null)
  const [searchText, setSearchText] = useState('')

  // Check backend API health
  useEffect(() => {
    if (isPreview) {
      setApiHealthy(null)
      return
    }

    let mounted = true

    healthApi
      .check()
      .then((res) => {
        if (mounted) {
          setApiHealthy(res.status === 'up')
        }
      })
      .catch(() => {
        if (mounted) {
          setApiHealthy(false)
        }
      })

    return () => {
      mounted = false
    }
  }, [isPreview])

  // Stop rendering when the user is not authenticated
  if (!user) {
    return null
  }

  // TypeScript now knows currentUser cannot be null
  const currentUser = user

  const primaryItems = PRIMARY_NAV.filter((item) =>
    item.roles.includes(currentUser.role),
  )

  const secondaryItems = SECONDARY_LINKS.filter((item) =>
    item.roles.includes(currentUser.role),
  )

  // Generate user initials
  const initials = currentUser.email
    .split('@')[0]
    .slice(0, 2)
    .toUpperCase()

  // Determine active navigation item
  function isItemActive(item: PrimaryNavItem): boolean {
    if (item.to === '/overview') {
      return location.pathname === '/overview'
    }

    return item.matchPrefixes.some(
      (prefix) =>
        prefix !== '/overview' &&
        location.pathname.startsWith(prefix),
    )
  }

  // Global search navigation
  function handleGlobalSearch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()

    const query = searchText.trim().toLowerCase()

    if (!query) return

    if (
      query.includes('rx') ||
      query.includes('presc') ||
      query.includes('med')
    ) {
      navigate('/prescriptions')
    } else if (
      query.includes('record') ||
      query.includes('diag')
    ) {
      navigate('/records')
    } else if (
      query.includes('doc') ||
      query.includes('staff')
    ) {
      navigate('/doctors')
    } else if (
      query.includes('dept') ||
      query.includes('ward') ||
      query.includes('room')
    ) {
      navigate('/departments')
    } else if (
      query.includes('bill') ||
      query.includes('inv')
    ) {
      navigate('/billing')
    } else if (
      query.includes('sched') ||
      query.includes('appt')
    ) {
      navigate('/appointments')
    } else if (
      ['ADMIN', 'RECEPTIONIST', 'DOCTOR'].includes(
        currentUser.role,
      )
    ) {
      navigate('/patients')
    } else {
      navigate('/assistant')
    }

    setSearchText('')
  }

  return (
    <div className="min-h-screen bg-background text-foreground">

      {/* Main Header */}
      <div className="bg-[#123B45]">

        <header className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-4 px-4 lg:px-8">

          {/* Left: Logo and Mobile Navigation */}
          <div className="flex items-center gap-3">

            <Sheet
              open={mobileOpen}
              onOpenChange={setMobileOpen}
            >
              <SheetTrigger
                render={
                  <button
                    type="button"
                    aria-label="Open navigation"
                    className="flex size-9 items-center justify-center rounded-full border border-white/30 text-white transition-colors hover:bg-white/15 lg:hidden"
                  />
                }
              >
                <span className="text-lg">☰</span>
              </SheetTrigger>

              <SheetContent
                side="left"
                className="w-[280px] border-none bg-[#0e343a] p-4 text-white"
              >
                <div className="mb-6 flex items-center gap-2.5">

                  <div className="flex size-8 items-center justify-center rounded-full bg-white text-[#0e343a]">
                    <Plus className="size-4 stroke-[2.5]" />
                  </div>

                  <div>
                    <div className="text-sm font-semibold">
                      Wardline
                    </div>

                    <div className="text-[9px] tracking-widest text-white/65">
                      HOSPITAL OS
                    </div>
                  </div>
                </div>

                {/* Primary Navigation */}
                <nav className="space-y-1">

                  {primaryItems.map((item) => {
                    const Icon = item.icon
                    const active = isItemActive(item)

                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        onClick={() => setMobileOpen(false)}
                        className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors ${
                          active
                            ? 'bg-white font-semibold text-[#123B45]'
                            : 'text-white/85 hover:bg-white/15 hover:text-white'
                        }`}
                      >
                        <Icon className="size-4" />
                        <span>{item.label}</span>
                      </NavLink>
                    )
                  })}

                  <div className="my-3 border-t border-white/20 pt-3 text-[11px] uppercase tracking-wider text-white/60">
                    Clinical &amp; Operations
                  </div>

                  {/* Secondary Navigation */}
                  {secondaryItems.map((item) => {
                    const Icon = item.icon

                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        onClick={() => setMobileOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors ${
                            isActive
                              ? 'bg-white font-semibold text-[#123B45]'
                              : 'text-white/85 hover:bg-white/15 hover:text-white'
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

            {/* Logo */}
            <NavLink
              to="/overview"
              className="flex items-center gap-2.5 text-white"
            >
              <div className="flex size-8 items-center justify-center rounded-full bg-white text-[#123B45]">
                <Plus className="size-4 stroke-[2.6]" />
              </div>

              <div className="leading-none">
                <div className="text-sm font-semibold tracking-tight">
                  Wardline
                </div>

                <div className="mt-0.5 text-[9px] tracking-[0.14em] text-white/70">
                  HOSPITAL OS
                </div>
              </div>
            </NavLink>
          </div>

          {/* Desktop Primary Navigation */}
          <nav
            className="hidden items-center gap-1 rounded-xl border border-white/20 bg-[#0D3038] p-1.5 shadow-md lg:flex"
            aria-label="Primary"
          >
            {primaryItems.map((item) => {
              const Icon = item.icon
              const active = isItemActive(item)

              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={`flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition-all duration-200 ${
                    active
                      ? 'bg-white text-[#123B45] shadow-sm'
                      : 'text-white hover:bg-white/15 hover:text-white'
                  }`}
                >
                  {active && <Icon className="size-3.5" />}
                  <span>{item.label}</span>
                </NavLink>
              )
            })}
          </nav>

          {/* Right Side: Search, Alerts and User Menu */}
          <div className="flex items-center gap-2">

            {/* Global Search */}
            <form
              onSubmit={handleGlobalSearch}
              className="relative hidden md:block"
            >
              <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-white/75" />

              <input
                type="search"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Search patients, staff, rooms..."
                className="h-9 w-52 rounded-lg border border-white/25 bg-white/10 pr-3 pl-8 text-sm text-white placeholder:text-white/70 transition-colors focus:border-white focus:bg-white/15 focus:outline-none lg:w-60"
              />
            </form>

            {/* Notifications */}
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <button
                    type="button"
                    aria-label="Clinical alerts and status"
                    className="relative flex size-9 items-center justify-center rounded-lg border border-white/25 bg-white/10 text-white transition-colors hover:bg-white/20"
                  />
                }
              >
                <Bell className="size-4" />

                <span className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-rose-400" />
              </DropdownMenuTrigger>

              <DropdownMenuContent
                align="end"
                className="w-72"
              >
                <DropdownMenuLabel className="flex items-center justify-between text-xs">
                  <span>Ward Alerts &amp; Status</span>

                  <span className="flex items-center gap-1 font-normal text-muted-foreground">
                    <Activity className="size-3 text-primary" />

                    {isPreview
                      ? 'Preview'
                      : apiHealthy === true
                        ? 'API Online'
                        : apiHealthy === false
                          ? 'API Offline'
                          : 'Checking API'}
                  </span>
                </DropdownMenuLabel>

                <DropdownMenuSeparator />

                <DropdownMenuItem
                  onClick={() => navigate('/overview')}
                >
                  <span className="text-xs">
                    2 critical patients flagged for ICU bed assignment
                  </span>
                </DropdownMenuItem>

                <DropdownMenuItem
                  onClick={() => navigate('/prescriptions')}
                >
                  <span className="text-xs">
                    3 critical medications running low
                  </span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* User Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <button
                    type="button"
                    aria-label="User menu"
                    className="flex size-9 items-center justify-center rounded-full border border-white/30 bg-white/20 text-xs font-bold text-white transition-colors hover:bg-white/30"
                  />
                }
              >
                {initials}
              </DropdownMenuTrigger>

              <DropdownMenuContent
                align="end"
                className="w-60"
              >
                <DropdownMenuLabel className="font-normal">
                  <div className="truncate text-xs font-medium text-foreground">
                    {currentUser.email}
                  </div>

                  <div className="text-xs text-muted-foreground">
                    {formatRoleLabel(currentUser.role)}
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
                    <DropdownMenuItem
                      key={item.to}
                      onClick={() => navigate(item.to)}
                    >
                      <Icon className="size-3.5" />
                      <span>{item.label}</span>
                    </DropdownMenuItem>
                  )
                })}

                {/* Preview Role Switching */}
                {isPreview && (
                  <>
                    <DropdownMenuSeparator />

                    <DropdownMenuLabel className="text-[11px] text-muted-foreground">
                      Switch preview role
                    </DropdownMenuLabel>

                    {ALL_ROLES.map((role) => (
                      <DropdownMenuItem
                        key={role}
                        onClick={() => enterPreview(role)}
                        className={
                          role === currentUser.role
                            ? 'font-medium text-primary'
                            : ''
                        }
                      >
                        <span>{formatRoleLabel(role)}</span>
                      </DropdownMenuItem>
                    ))}
                  </>
                )}

                <DropdownMenuSeparator />

                <DropdownMenuItem
                  onClick={() => navigate('/')}
                >
                  <Home className="size-4" />
                  <span>Homepage</span>
                </DropdownMenuItem>

                <DropdownMenuItem
                  onClick={signOut}
                  className="text-destructive"
                >
                  <LogOut className="size-4" />
                  <span>
                    {isPreview ? 'Exit preview' : 'Sign out'}
                  </span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

          </div>
        </header>
      </div>

      {/* Backend API Status */}
      <div className="mx-auto flex w-full max-w-[1320px] items-center justify-end px-4 pt-3 lg:px-8">
        <div
          className="flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1 text-xs text-muted-foreground"
          title={
            apiHealthy === true
              ? 'Spring Boot API reachable'
              : apiHealthy === false
                ? 'Spring Boot API offline'
                : 'Checking Spring Boot API'
          }
        >
          <Activity
            className={`size-3.5 ${
              apiHealthy === true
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
      </div>

      {/* Page Content */}
      <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-6 lg:px-8">
        {children}
      </main>

    </div>
  )
}
