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
import { HomePage } from '@/pages/HomePage'
import { LoginPage } from '@/pages/LoginPage'
import { MedicalRecordsPage } from '@/pages/MedicalRecordsPage'
import { OverviewPage } from '@/pages/OverviewPage'
import { PatientsPage } from '@/pages/PatientsPage'
import { PrescriptionsPage } from '@/pages/PrescriptionsPage'
import { UsersPage } from '@/pages/UsersPage'
import type { Role } from '@/types/hospital'

function RequireAuth({
  roles,
  children,
}: {
  roles?: Role[]
  children: ReactNode
}) {
  const { user, isLoading } = useAuth()
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
        Loading workspace...
      </div>
    )
  }
  if (!user) return <Navigate to="/login" replace />
  if (roles && !roles.includes(user.role)) return <Navigate to="/overview" replace />
  return <AppShell>{children}</AppShell>
}

function LoginRoute() {
  const { user, isLoading } = useAuth()
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
        Loading workspace...
      </div>
    )
  }
  if (user) return <Navigate to="/overview" replace />
  return <LoginPage />
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginRoute />} />
          <Route
            path="/overview"
            element={
              <RequireAuth>
                <OverviewPage />
              </RequireAuth>
            }
          />
          <Route
            path="/appointments"
            element={
              <RequireAuth>
                <AppointmentsPage />
              </RequireAuth>
            }
          />
          <Route
            path="/patients"
            element={
              <RequireAuth roles={['ADMIN', 'RECEPTIONIST', 'DOCTOR']}>
                <PatientsPage />
              </RequireAuth>
            }
          />
          <Route
            path="/doctors"
            element={
              <RequireAuth>
                <DoctorsPage />
              </RequireAuth>
            }
          />
          <Route
            path="/departments"
            element={
              <RequireAuth>
                <DepartmentsPage />
              </RequireAuth>
            }
          />
          <Route
            path="/records"
            element={
              <RequireAuth roles={['ADMIN', 'DOCTOR', 'PATIENT']}>
                <MedicalRecordsPage />
              </RequireAuth>
            }
          />
          <Route
            path="/prescriptions"
            element={
              <RequireAuth roles={['ADMIN', 'DOCTOR', 'PATIENT']}>
                <PrescriptionsPage />
              </RequireAuth>
            }
          />
          <Route
            path="/billing"
            element={
              <RequireAuth roles={['ADMIN', 'RECEPTIONIST', 'PATIENT']}>
                <BillingPage />
              </RequireAuth>
            }
          />
          <Route
            path="/assistant"
            element={
              <RequireAuth>
                <AssistantPage />
              </RequireAuth>
            }
          />
          <Route
            path="/users"
            element={
              <RequireAuth roles={['ADMIN']}>
                <UsersPage />
              </RequireAuth>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <Toaster theme="light" position="bottom-right" />
      </AuthProvider>
    </BrowserRouter>
  )
}
