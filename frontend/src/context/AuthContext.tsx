import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import {
  authApi,
  clearStoredCredentials,
  extractRole,
  getStoredToken,
  setStoredCredentials,
} from '@/lib/api'
import {
  clearPreviewRole,
  getPreviewRole,
  PREVIEW_EMAIL_BY_ROLE,
  setPreviewRole,
} from '@/lib/mockStore'
import type { AuthUser, RegisterRequest, Role } from '@/types/hospital'

interface AuthContextValue {
  user: AuthUser | null
  isPreview: boolean
  isLoading: boolean
  signIn: (email: string, password: string) => Promise<AuthUser>
  enterPreview: (role: Role) => void
  register: (payload: RegisterRequest) => Promise<void>
  signOut: () => void
  hasRole: (...roles: Role[]) => boolean
}

const AuthContext = createContext<AuthContextValue | null>(null)

function buildPreviewUser(role: Role): AuthUser {
  return {
    email: PREVIEW_EMAIL_BY_ROLE[role],
    role,
    authorities: [`ROLE_${role}`],
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isPreview, setIsPreview] = useState<boolean>(false)
  const [isLoading, setIsLoading] = useState<boolean>(true)

  const restoreSession = useCallback(async () => {
    const preview = getPreviewRole()
    if (preview) {
      setUser(buildPreviewUser(preview))
      setIsPreview(true)
      setIsLoading(false)
      return
    }

    const token = getStoredToken()
    if (!token) {
      setIsLoading(false)
      return
    }
    try {
      const me = await authApi.me(token)
      const authorities = me.authorities.map((a) => a.authority)
      setUser({
        email: me.email,
        role: extractRole(me.authorities),
        authorities,
      })
      setIsPreview(false)
    } catch {
      clearStoredCredentials()
      setUser(null)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void restoreSession()
  }, [restoreSession])

  const signIn = useCallback(async (email: string, password: string) => {
    clearPreviewRole()
    setIsPreview(false)
    const token = setStoredCredentials(email.trim(), password)
    try {
      const me = await authApi.me(token)
      const authorities = me.authorities.map((a) => a.authority)
      const nextUser: AuthUser = {
        email: me.email,
        role: extractRole(me.authorities),
        authorities,
      }
      setUser(nextUser)
      return nextUser
    } catch (error) {
      clearStoredCredentials()
      setUser(null)
      throw error
    }
  }, [])

  const enterPreview = useCallback((role: Role) => {
    clearStoredCredentials()
    setPreviewRole(role)
    setIsPreview(true)
    setUser(buildPreviewUser(role))
  }, [])

  const register = useCallback(async (payload: RegisterRequest) => {
    await authApi.register(payload)
  }, [])

  const signOut = useCallback(() => {
    clearStoredCredentials()
    clearPreviewRole()
    setIsPreview(false)
    setUser(null)
  }, [])

  const hasRole = useCallback(
    (...roles: Role[]) => {
      if (!user) return false
      return roles.includes(user.role)
    },
    [user]
  )

  return (
    <AuthContext.Provider
      value={{ user, isPreview, isLoading, signIn, enterPreview, register, signOut, hasRole }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return ctx
}
