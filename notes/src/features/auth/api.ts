import { notesApiBaseUrl } from '@/lib/api/config'
import type { SessionUser } from './session'

export interface AuthResult {
  accessToken: string
  expiresInSeconds: number
  user: SessionUser
}

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const base = notesApiBaseUrl()
  if (!base) throw new Error('Cloud API is not configured')

  const response = await fetch(`${base}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  })

  const payload = (await response.json().catch(() => ({}))) as { message?: string }
  if (!response.ok) {
    throw new Error(payload.message ?? 'Request failed')
  }
  return payload as T
}

export async function registerWithPhone(phone: string, password: string): Promise<AuthResult> {
  const data = await postJson<{
    accessToken: string
    expiresInSeconds: number
    user: { id: string; phoneMasked: string }
  }>('/api/v1/auth/register', { phone, password })

  return {
    accessToken: data.accessToken,
    expiresInSeconds: data.expiresInSeconds,
    user: { id: data.user.id, phoneMasked: data.user.phoneMasked },
  }
}

export async function loginWithPhone(phone: string, password: string): Promise<AuthResult> {
  const data = await postJson<{
    accessToken: string
    expiresInSeconds: number
    user: { id: string; phoneMasked: string }
  }>('/api/v1/auth/login', { phone, password })

  return {
    accessToken: data.accessToken,
    expiresInSeconds: data.expiresInSeconds,
    user: { id: data.user.id, phoneMasked: data.user.phoneMasked },
  }
}