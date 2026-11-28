import type { ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from '@/components/AppShell'
import { Toaster } from '@/components/ui/sonner'
import { AuthProvider, useAuth } from '@/context/AuthContext'
import { AppointmentsPage } from '@/pages/AppointmentsPage'
import { AssistantPage } from '@/pages/AssistantPage'
import { BillingPage } from '@/pages/BillingPage'
import { DepartmentsPage } from '@/pages/DepartmentsPage'
import { DoctorsPage } from '@/pages/DoctorsPage'
import { LoginPage } from '@/pages/LoginPage'
import { MedicalRecordsPage } from '@/pages/MedicalRecordsPage'
import { OverviewPage } from '@/pages/OverviewPage'
import { PatientsPage } from '@/pages/PatientsPage'
import { PrescriptionsPage } from '@/pages/PrescriptionsPage'
import { UsersPage } from '@/pages/UsersPage'
import type { Role } from '@/types/hospital'

function RequireRole({
  roles,
  children,
}: {
  roles: Role[]
  children: ReactNode
}) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (!roles.includes(user.role)) return <Navigate to="/" replace />
  return <>{children}</>
}

function AuthenticatedRoutes() {
  const { user, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
        Loading workspace...
      </div>
    )
  }

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    )
  }

  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<OverviewPage />} />
        <Route path="/appointments" element={<AppointmentsPage />} />
        <Route
          path="/patients"
          element={
            <RequireRole roles={['ADMIN', 'RECEPTIONIST', 'DOCTOR']}>
              <PatientsPage />
            </RequireRole>
          }
        />
        <Route path="/doctors" element={<DoctorsPage />} />
        <Route path="/departments" element={<DepartmentsPage />} />
        <Route
          path="/records"
          element={
            <RequireRole roles={['ADMIN', 'DOCTOR', 'PATIENT']}>
              <MedicalRecordsPage />
            </RequireRole>
          }
        />
        <Route
          path="/prescriptions"
          element={
            <RequireRole roles={['ADMIN', 'DOCTOR', 'PATIENT']}>
              <PrescriptionsPage />
            </RequireRole>
          }
        />
        <Route
          path="/billing"
          element={
            <RequireRole roles={['ADMIN', 'RECEPTIONIST', 'PATIENT']}>
              <BillingPage />
            </RequireRole>
          }
        />
        <Route path="/assistant" element={<AssistantPage />} />
        <Route
          path="/users"
          element={
            <RequireRole roles={['ADMIN']}>
              <UsersPage />
            </RequireRole>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AuthenticatedRoutes />
        <Toaster theme="light" position="bottom-right" />
      </AuthProvider>
    </BrowserRouter>
  )
}
