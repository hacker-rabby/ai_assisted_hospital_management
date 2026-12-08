import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Activity, ArrowLeft, ClipboardList } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useAuth } from '@/context/AuthContext'
import { ApiError, healthApi } from '@/lib/api'
import type { Role } from '@/types/hospital'

const PREVIEW_ROLES: Array<{ role: Role; label: string }> = [
  { role: 'ADMIN', label: 'Admin' },
  { role: 'DOCTOR', label: 'Doctor' },
  { role: 'RECEPTIONIST', label: 'Receptionist' },
  { role: 'PATIENT', label: 'Patient' },
]

export function LoginPage() {
  const { signIn, register, enterPreview } = useAuth()
  const [tab, setTab] = useState<'login' | 'register'>('login')
  const [apiUp, setApiUp] = useState<boolean | null>(null)

  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [loginBusy, setLoginBusy] = useState(false)

  const [regName, setRegName] = useState('')
  const [regEmail, setRegEmail] = useState('')
  const [regPassword, setRegPassword] = useState('')
  const [regBusy, setRegBusy] = useState(false)

  useEffect(() => {
    healthApi
      .check()
      .then((res) => setApiUp(res.status === 'up'))
      .catch(() => setApiUp(false))
  }, [])

  async function handleLogin(e: FormEvent) {
    e.preventDefault()
    if (!loginEmail.trim() || !loginPassword) {
      toast.error('Enter both email and password.')
      return
    }
    setLoginBusy(true)
    try {
      const account = await signIn(loginEmail.trim(), loginPassword)
      toast.success(`Signed in as ${account.email}`)
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        toast.error('Invalid email or password, or account is inactive.')
      } else if (err instanceof ApiError && err.status === 502) {
        toast.error('Backend API is offline on port 8080. Use Preview mode below or start Spring Boot.')
      } else {
        toast.error(err instanceof Error ? err.message : 'Unable to sign in.')
      }
    } finally {
      setLoginBusy(false)
    }
  }

  async function handleRegister(e: FormEvent) {
    e.preventDefault()
    if (regPassword.length < 8) {
      toast.error('Password must be at least 8 characters.')
      return
    }
    setRegBusy(true)
    try {
      await register({
        fullName: regName.trim(),
        email: regEmail.trim(),
        password: regPassword,
      })
      toast.success('Patient account created. You can sign in now.')
      setLoginEmail(regEmail.trim())
      setLoginPassword('')
      setRegName('')
      setRegEmail('')
      setRegPassword('')
      setTab('login')
    } catch (err) {
      if (err instanceof ApiError && err.status === 502) {
        toast.error('Backend API is offline on port 8080. Use Preview mode below or start Spring Boot.')
      } else {
        toast.error(err instanceof Error ? err.message : 'Registration failed.')
      }
    } finally {
      setRegBusy(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-[400px] space-y-5">
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="flex items-center gap-2 text-foreground hover:opacity-80"
          >
            <ArrowLeft className="size-4 text-muted-foreground" />
            <ClipboardList className="size-5 text-primary" />
            <span className="text-base font-semibold tracking-tight text-foreground">
              Wardline HMS
            </span>
          </Link>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Activity
              className={`size-3.5 ${
                apiUp === true
                  ? 'text-primary'
                  : apiUp === false
                    ? 'text-destructive'
                    : 'text-muted-foreground'
              }`}
            />
            <span>
              {apiUp === true
                ? 'API online'
                : apiUp === false
                  ? 'API offline'
                  : 'Checking API'}
            </span>
          </div>
        </div>

        <Card className="border border-border shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-semibold">
              {tab === 'login' ? 'Sign in to hospital portal' : 'Register patient account'}
            </CardTitle>
            <CardDescription>
              {tab === 'login'
                ? 'Use your staff or patient credentials.'
                : 'Self-registration creates a patient portal account.'}
            </CardDescription>
          </CardHeader>

          <CardContent className="pt-2">
            <Tabs value={tab} onValueChange={(v) => setTab(v as 'login' | 'register')}>
              <TabsList variant="line" className="mb-4 w-full border-b border-border">
                <TabsTrigger value="login">Sign in</TabsTrigger>
                <TabsTrigger value="register">Register</TabsTrigger>
              </TabsList>

              <TabsContent value="login">
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="login-email">Email</Label>
                    <Input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      required
                      placeholder="name@hospital.org"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="login-password">Password</Label>
                    <Input
                      id="login-password"
                      type="password"
                      autoComplete="current-password"
                      required
                      placeholder="Enter password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={loginBusy}>
                    {loginBusy ? 'Signing in...' : 'Sign in'}
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="register">
                <form onSubmit={handleRegister} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-name">Full name</Label>
                    <Input
                      id="reg-name"
                      type="text"
                      required
                      placeholder="Amina Rahman"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-email">Email</Label>
                    <Input
                      id="reg-email"
                      type="email"
                      autoComplete="email"
                      required
                      placeholder="patient@example.com"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-password">Password</Label>
                    <Input
                      id="reg-password"
                      type="password"
                      autoComplete="new-password"
                      required
                      minLength={8}
                      placeholder="At least 8 characters"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={regBusy}>
                    {regBusy ? 'Creating account...' : 'Create patient account'}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        <Card className="border border-border shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">
              Skip login (UI preview mode)
            </CardTitle>
            <CardDescription className="text-xs">
              Explore all screens with local in-memory sample data when the Spring Boot API is not running.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-2">
            {PREVIEW_ROLES.map((item) => (
              <Button
                key={item.role}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => enterPreview(item.role)}
              >
                {item.label}
              </Button>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
