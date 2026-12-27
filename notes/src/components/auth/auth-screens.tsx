'use client'

import { useState } from 'react'
import { Button } from '@/components/common/button'
import { BrandMark } from '@/components/layout/brand'
import { useAuth } from '@/store/auth-context'
import { cn } from '@/lib/utils/cn'

type Mode = 'login' | 'register'

export function AuthScreens() {
  const { login, register } = useAuth()
  const [mode, setMode] = useState<Mode>('login')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setError(null)
    if (mode === 'register' && password !== confirm) {
      setError('Passwords do not match')
      return
    }
    setBusy(true)
    try {
      if (mode === 'register') await register(phone, password)
      else await login(phone, password)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-4 py-10">
      <div className="sn-panel w-full max-w-md p-6 sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <BrandMark className="mb-4 size-12 rounded-2xl" />
          <h1 className="text-[22px] font-semibold tracking-[-0.03em] text-fg">Simply Notes</h1>
          <p className="mt-2 text-[14px] leading-relaxed text-fg-muted">
            {mode === 'login'
              ? 'Sign in with your mobile number to load your tasks and notes from the cloud.'
              : 'Create an account with your mobile number and password.'}
          </p>
        </div>

        <div className="mb-5 grid grid-cols-2 gap-2 rounded-2xl border border-card-line bg-bg-sunk/80 p-1">
          <Tab active={mode === 'login'} onClick={() => setMode('login')}>
            Sign in
          </Tab>
          <Tab active={mode === 'register'} onClick={() => setMode('register')}>
            Register
          </Tab>
        </div>

        <form onSubmit={(e) => void submit(e)} className="space-y-4">
          <Field label="Mobile number">
            <input
              inputMode="tel"
              autoComplete="tel"
              placeholder="10-digit mobile"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={inputClass}
              required
            />
          </Field>

          <Field label="Password">
            <input
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              placeholder="At least 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
              minLength={8}
              required
            />
          </Field>

          {mode === 'register' && (
            <Field label="Confirm password">
              <input
                type="password"
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className={inputClass}
                minLength={8}
                required
              />
            </Field>
          )}

          {error && (
            <p role="alert" className="rounded-xl bg-danger-soft px-3 py-2 text-[13px] text-danger">
              {error}
            </p>
          )}

          <Button type="submit" variant="primary" className="h-11 w-full rounded-2xl" disabled={busy}>
            {busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
          </Button>
        </form>
      </div>
    </div>
  )
}

function Tab({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'rounded-xl py-2.5 text-[14px] font-semibold transition-colors',
        active ? 'bg-accent text-accent-fg shadow-card' : 'text-fg-muted hover:text-fg',
      )}
    >
      {children}
    </button>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-medium text-fg-muted">{label}</span>
      {children}
    </label>
  )
}

const inputClass =
  'w-full rounded-xl border border-line bg-bg-sunk px-3.5 py-3 text-[15px] text-fg outline-none placeholder:text-fg-faint focus:border-accent-line focus:ring-2 focus:ring-accent-soft'