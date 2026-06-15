import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { apiRequest, tokenStore } from '../lib/api'

export interface AuthUser {
  id: number
  email: string
  full_name: string | null
  role: string
}

interface AuthContextType {
  user: AuthUser | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (email: string, password: string, fullName?: string) => Promise<void>
  logout: () => void
  updateProfile: (data: { full_name?: string; password?: string }) => Promise<void>
  isAuthenticated: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)

  // Restore session on mount if a token exists.
  useEffect(() => {
    let active = true
    async function bootstrap() {
      if (!tokenStore.access) {
        setLoading(false)
        return
      }
      try {
        const data = await apiRequest<{ user: AuthUser }>('/api/auth/me', { auth: true })
        if (active) setUser(data.user)
      } catch {
        tokenStore.clear()
      } finally {
        if (active) setLoading(false)
      }
    }
    bootstrap()
    return () => {
      active = false
    }
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const data = await apiRequest<{ user: AuthUser; access_token: string; refresh_token: string }>(
      '/api/auth/login',
      { method: 'POST', body: { email, password } }
    )
    tokenStore.set(data.access_token, data.refresh_token)
    setUser(data.user)
  }, [])

  const register = useCallback(async (email: string, password: string, fullName?: string) => {
    const data = await apiRequest<{ user: AuthUser; access_token: string; refresh_token: string }>(
      '/api/auth/register',
      { method: 'POST', body: { email, password, full_name: fullName } }
    )
    tokenStore.set(data.access_token, data.refresh_token)
    setUser(data.user)
  }, [])

  const logout = useCallback(() => {
    tokenStore.clear()
    setUser(null)
  }, [])

  const updateProfile = useCallback(async (payload: { full_name?: string; password?: string }) => {
    const data = await apiRequest<{ user: AuthUser }>('/api/auth/me', {
      method: 'PATCH',
      auth: true,
      body: payload,
    })
    setUser(data.user)
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        updateProfile,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider')
  return ctx
}
