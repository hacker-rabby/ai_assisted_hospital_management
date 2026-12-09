
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { LogOut } from 'lucide-react'

import { useAuth } from '@/context/AuthContext'
import { Button } from '@/components/ui/button'

export default function Logout() {
  const { signOut } = useAuth()
  const navigate = useNavigate()
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  const handleLogout = async () => {
    const confirmed = window.confirm(
      'Are you sure you want to log out of Wardline HMS?'
    )

    if (!confirmed) return

    setIsLoggingOut(true)

    try {
      await signOut()
      navigate('/login', { replace: true })
    } finally {
      setIsLoggingOut(false)
    }
  }

  return (
    <Button
      variant="ghost"
      onClick={handleLogout}
      disabled={isLoggingOut}
      className="w-full justify-start gap-2.5 text-destructive hover:bg-destructive/10 hover:text-destructive"
    >
      <LogOut className="size-4 shrink-0" />
      <span>{isLoggingOut ? 'Logging out...' : 'Logout'}</span>
    </Button>
  )
}
