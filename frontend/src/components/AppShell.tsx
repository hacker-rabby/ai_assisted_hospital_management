import { useEffect, useState, type ComponentProps } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  Activity,
  Building2,
  CalendarDays,
  FileText,
  Home,
  Menu,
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
import Logout from '@/pages/Logout'

type FormSubmitEvent = Parameters<
  NonNullable<ComponentProps<'form'>['onSubmit']>
>[0]

interface NavItem {
  to: string
  label: string
  icon: typeof Home
  roles: Role[]
}

interface NavSection {
  title: string
  items: NavItem[]
}

const ALL_ROLES: Role[] = [
  'ADMIN',
  'DOCTOR',
  'RECEPTIONIST',
  'PATIENT',
]

const NAV_SECTIONS: NavSection[] = [
  {
    title: 'Main',
    items: [
      {
        to: '/overview',
        label: 'Dashboard',
        icon: Home,
        roles: ALL_ROLES,
      },
      {
        to: '/appointments',
        label: 'Appointments',
        icon: CalendarDays,
        roles: ALL_ROLES,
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
        icon: ShieldCheck,
        roles: ALL_ROLES,
      },
      {
        to: '/departments',
        label: 'Departments',
        icon: Building2,
        roles: ALL_ROLES,
      },
    ],
  },
  {
    title: 'Clinical',
    items: [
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
        to: '/assistant',
        label: 'AI Clinical Assistant',
        icon: Sparkles,
        roles: ALL_ROLES,
      },
    ],
  },
  {
    title: 'Administration',
    items: [
      {
        to: '/billing',
        label: 'Billing & Payments',
        icon: Receipt,
        roles: ['ADMIN', 'RECEPTIONIST', 'PATIENT'],
      },
      {
        to: '/users',
        label: 'Staff & Users',
        icon: ShieldCheck,
        roles: ['ADMIN'],
      },
    ],
  },
]

export function AppShell({
  children,
}: {
  children: ComponentProps<'div'>['children']
}) {
  const { user, isPreview, enterPreview } = useAuth()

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

  if (!user) {
    return null
  }

  const currentUser = user

  // Filter navigation according to the logged-in user's role
  const visibleSections = NAV_SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter((item) =>
      item.roles.includes(currentUser.role),
    ),
  })).filter((section) => section.items.length > 0)

  const initials = currentUser.email
    .split('@')[0]
    .slice(0, 2)
    .toUpperCase()

  // Determine whether a navigation item is active
  function isItemActive(item: NavItem): boolean {
    if (item.to === '/overview') {
      return location.pathname === '/overview'
    }

    return (
      location.pathname === item.to ||
      location.pathname.startsWith(`${item.to}/`)
    )
  }

  // Navigate to a module using its name or related keywords
  function handleGlobalSearch(e: FormSubmitEvent) {
    e.preventDefault()

    const query = searchText.trim().toLowerCase()

    if (!query) return

    let destination: string | null = null

    if (query.includes('record') || query.includes('diagnos')) {
      destination = '/records'
    } else if (
      query.includes('presc') ||
      query.includes('medication') ||
      query === 'rx'
    ) {
      destination = '/prescriptions'
    } else if (
      query.includes('appointment') ||
      query.includes('schedule') ||
      query.includes('booking')
    ) {
      destination = '/appointments'
    } else if (
      query.includes('doctor') ||
      query.includes('staff')
    ) {
      destination = query.includes('user') ? '/users' : '/doctors'
    } else if (query.includes('patient')) {
      destination = '/patients'
    } else if (
      query.includes('department') ||
      query.includes('facility') ||
      query.includes('ward')
    ) {
      destination = '/departments'
    } else if (
      query.includes('bill') ||
      query.includes('payment') ||
      query.includes('invoice')
    ) {
      destination = '/billing'
    } else if (
      query.includes('assistant') ||
      query.includes('clinical')
    ) {
      destination = '/assistant'
    } else if (
      query.includes('dashboard') ||
      query.includes('overview')
    ) {
      destination = '/overview'
    }

    if (destination) {
      const hasAccess = visibleSections.some((section) =>
        section.items.some((item) => item.to === destination),
      )

      if (hasAccess) {
        navigate(destination)
      }
    }

    setSearchText('')
  }

  // Shared navigation used by desktop sidebar and mobile drawer
  function NavigationContent({
    onNavigate,
  }: {
    onNavigate?: () => void
  }) {
    return (
      <nav className="space-y-6" aria-label="Main navigation">
        {visibleSections.map((section) => (
          <div key={section.title}>
            <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/45">
              {section.title}
            </p>

            <div className="space-y-1">
              {section.items.map((item) => {
                const Icon = item.icon
                const active = isItemActive(item)

                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={onNavigate}
                    aria-current={active ? 'page' : undefined}
                    className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                      active
                        ? 'bg-white text-[#123B45] shadow-sm'
                        : 'text-white/75 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Icon
                      className={`size-[18px] shrink-0 ${
                        active
                          ? 'text-[#123B45]'
                          : 'text-white/65 group-hover:text-white'
                      }`}
                    />

                    <span>{item.label}</span>
                  </NavLink>
                )
              })}
            </div>
          </div>
        ))}
      </nav>
    )
  }

  return (
    <div className="flex min-h-screen bg-[#F3F7F5] text-[#19343A]">

      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[260px] flex-col bg-[#123B45] text-white lg:flex">

        {/* Brand */}
        <NavLink
          to="/overview"
          className="flex h-[76px] shrink-0 items-center gap-3 border-b border-white/10 px-6"
        >
          <div className="flex size-10 items-center justify-center rounded-xl bg-white text-[#123B45]">
            <Plus className="size-6 stroke-[2.6]" />
          </div>

          <div>
            <p className="text-lg font-bold tracking-tight">
              Wardline
            </p>

            <p className="text-[9px] font-medium tracking-[0.2em] text-white/55">
              HOSPITAL MANAGEMENT
            </p>
          </div>
        </NavLink>

        {/* Navigation */}
        <div className="flex-1 overflow-y-auto px-4 py-7">
          <NavigationContent />
        </div>

        {/* Sidebar Footer */}
        <div className="shrink-0 border-t border-white/10 p-4">
          <div className="flex items-center gap-2.5 rounded-xl bg-white/5 px-3 py-3">
            <Activity
              className={`size-4 shrink-0 ${
                apiHealthy === true
                  ? 'text-emerald-400'
                  : apiHealthy === false
                    ? 'text-rose-400'
                    : 'text-white/50'
              }`}
            />

            <div className="min-w-0">
              <p className="text-xs font-medium text-white/90">
                {isPreview
                  ? 'Preview mode'
                  : apiHealthy === true
                    ? 'Backend connected'
                    : apiHealthy === false
                      ? 'Backend unavailable'
                      : 'Connecting to backend'}
              </p>

              <p className="text-[10px] text-white/45">
                {isPreview
                  ? 'Using preview access'
                  : 'Spring Boot API status'}
              </p>
            </div>
          </div>

          <div className="mt-3">
            <Logout />
          </div>
        </div>
      </aside>

      {/* Main Application Area */}
      <div className="flex min-w-0 flex-1 flex-col lg:ml-[260px]">

        {/* Top Header */}
        <header className="sticky top-0 z-30 flex h-[76px] shrink-0 items-center justify-between gap-3 border-b border-[#DCE7E2] bg-white/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">

          {/* Mobile Brand and Navigation */}
          <div className="flex items-center gap-3 lg:hidden">
            <Sheet
              open={mobileOpen}
              onOpenChange={setMobileOpen}
            >
              <SheetTrigger
                render={
                  <button
                    type="button"
                    aria-label="Open navigation"
                    className="flex size-10 items-center justify-center rounded-xl border border-[#DCE7E2] text-[#19343A] transition-colors hover:bg-[#F3F7F5]"
                  />
                }
              >
                <Menu className="size-5" />
              </SheetTrigger>

              <SheetContent
                side="left"
                className="w-[280px] border-none bg-[#123B45] p-0 text-white"
              >
                <div className="flex h-[76px] items-center justify-between border-b border-white/10 px-5">
                  <div className="flex items-center gap-3">
                    <div className="flex size-9 items-center justify-center rounded-xl bg-white text-[#123B45]">
                      <Plus className="size-5 stroke-[2.6]" />
                    </div>

                    <div>
                      <p className="font-bold">Wardline</p>
                      <p className="text-[9px] tracking-[0.18em] text-white/55">
                        HOSPITAL MANAGEMENT
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex h-[calc(100%-76px)] flex-col overflow-y-auto px-4 py-7">
                  <div className="flex-1">
                    <NavigationContent
                      onNavigate={() => setMobileOpen(false)}
                    />
                  </div>

                  <div className="mt-6 border-t border-white/10 pt-4">
                    <Logout />
                  </div>
                </div>
              </SheetContent>
            </Sheet>

            <NavLink
              to="/overview"
              className="flex items-center gap-2 font-bold tracking-tight"
            >
              <div className="flex size-8 items-center justify-center rounded-lg bg-[#123B45] text-white">
                <Plus className="size-5" />
              </div>

              Wardline
            </NavLink>
          </div>

          {/* Desktop Header Context */}
          <div className="hidden min-w-0 lg:block">
            <p className="text-sm font-semibold text-[#19343A]">
              {visibleSections
                .flatMap((section) => section.items)
                .find((item) => isItemActive(item))?.label ?? 'Wardline'}
            </p>

            <p className="text-xs text-muted-foreground">
              Hospital Management System
            </p>
          </div>

          {/* Header Actions */}
          <div className="ml-auto flex items-center gap-3">

            {/* Module Navigation Search */}
            <form
              onSubmit={handleGlobalSearch}
              className="relative hidden sm:block"
            >
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

              <input
                type="search"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Find a module..."
                aria-label="Find a module"
                className="h-10 w-48 rounded-xl border border-[#DCE7E2] bg-[#F8FAF9] pl-9 pr-3 text-sm text-[#19343A] outline-none transition-colors placeholder:text-muted-foreground focus:border-[#438B7B] focus:ring-2 focus:ring-[#438B7B]/10 lg:w-64"
              />
            </form>

            {/* User Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <button
                    type="button"
                    aria-label="Open user menu"
                    className="flex size-10 items-center justify-center rounded-full bg-[#123B45] text-xs font-bold text-white transition-colors hover:bg-[#1B5661]"
                  />
                }
              >
                {initials}
              </DropdownMenuTrigger>

              <DropdownMenuContent
                align="end"
                className="w-64"
              >
                <DropdownMenuLabel className="font-normal">
                  <p className="truncate text-xs font-semibold text-foreground">
                    {currentUser.email}
                  </p>

                  <p className="mt-1 text-xs text-muted-foreground">
                    {formatRoleLabel(currentUser.role)}
                    {isPreview ? ' · Preview mode' : ''}
                  </p>
                </DropdownMenuLabel>

                <DropdownMenuSeparator />

                {/* Preview Role Switching */}
                {isPreview && (
                  <>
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
                        {formatRoleLabel(role)}
                      </DropdownMenuItem>
                    ))}

                    <DropdownMenuSeparator />
                  </>
                )}

                <DropdownMenuItem
                  onClick={() => navigate('/')}
                >
                  <Home className="size-4" />
                  <span>Visit Homepage</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Page Content */}
        <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  )
}
