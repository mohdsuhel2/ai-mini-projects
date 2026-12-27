'use client'

import { useAuth } from '@/store/auth-context'
import { getAccessToken } from '@/features/auth/session'
import { AuthScreens } from './auth-screens'

export function AuthGate({ children }: { children: React.ReactNode }) {
  const { cloudEnabled, ready } = useAuth()

  if (!cloudEnabled) return children
  if (!ready) {
    return <div className="min-h-dvh animate-pulse bg-bg" aria-busy aria-label="Loading" />
  }
  if (!getAccessToken()) return <AuthScreens />
  return children
}