'use client'

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { loginWithPhone, registerWithPhone } from '@/features/auth/api'
import {
  clearSession,
  getAccessToken,
  getSessionUser,
  setSession,
  type SessionUser,
} from '@/features/auth/session'
import { reconcileWorkspaceAfterAuth } from '@/features/sync/cloud-workspace'
import { markPendingCloudSync } from '@/features/sync/sync-state'
import { isCloudSyncEnabled } from '@/lib/api/config'

interface AuthContextValue {
  cloudEnabled: boolean
  user: SessionUser | null
  ready: boolean
  login: (phone: string, password: string) => Promise<void>
  register: (phone: string, password: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const cloudEnabled = isCloudSyncEnabled()
  const [user, setUser] = useState<SessionUser | null>(() =>
    cloudEnabled ? getSessionUser() : null,
  )
  const ready = true

  const afterAuth = useCallback(async (token: string, sessionUser: SessionUser) => {
    setSession(token, sessionUser)
    setUser(sessionUser)
    try {
      await reconcileWorkspaceAfterAuth()
    } catch {
      markPendingCloudSync()
    }
  }, [])

  const login = useCallback(
    async (phone: string, password: string) => {
      const result = await loginWithPhone(phone, password)
      await afterAuth(result.accessToken, result.user)
    },
    [afterAuth],
  )

  const register = useCallback(
    async (phone: string, password: string) => {
      const result = await registerWithPhone(phone, password)
      await afterAuth(result.accessToken, result.user)
    },
    [afterAuth],
  )

  const logout = useCallback(() => {
    clearSession()
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({
      cloudEnabled,
      user: cloudEnabled && getAccessToken() ? user : null,
      ready,
      login,
      register,
      logout,
    }),
    [cloudEnabled, user, ready, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}