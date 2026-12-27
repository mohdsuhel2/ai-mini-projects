import { isCloudSyncEnabled, notesApiBaseUrl } from '@/lib/api/config'
import { exportBackup, importBackup } from '@/lib/db/backup'
import { getAccessToken } from '@/features/auth/session'
import {
  clearPendingCloudSync,
  markPendingCloudSync,
} from '@/features/sync/sync-state'
import type { BackupFile } from '@/types'

function isBrowserOnline(): boolean {
  if (typeof navigator === 'undefined') return true
  return navigator.onLine !== false
}

export async function pullWorkspaceIntoLocalDb(): Promise<void> {
  const base = notesApiBaseUrl()
  const token = getAccessToken()
  if (!base || !token) return

  const response = await fetch(`${base}/api/v1/workspace`, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
  })
  if (!response.ok) {
    throw new Error('Could not load your data from the server')
  }

  const body = (await response.json()) as { data: BackupFile['data']; updatedAt: number }
  const backup: BackupFile = {
    format: 'simply-notes-backup',
    version: 3,
    exportedAt: new Date(body.updatedAt).toISOString(),
    counts: {},
    data: {
      todos: body.data.todos ?? [],
      activities: body.data.activities ?? [],
      categories: body.data.categories ?? [],
      settings: body.data.settings ?? [],
      notes: body.data.notes ?? [],
      folders: body.data.folders ?? [],
      trips: body.data.trips ?? [],
      tripMembers: body.data.tripMembers ?? [],
      tripExpenses: body.data.tripExpenses ?? [],
    },
  }

  await importBackup(backup, 'merge')
}

export async function pushLocalWorkspaceToCloud(): Promise<void> {
  const base = notesApiBaseUrl()
  const token = getAccessToken()
  if (!base || !token) return
  if (!isBrowserOnline()) {
    markPendingCloudSync()
    return
  }

  const backup = await exportBackup()
  const response = await fetch(`${base}/api/v1/workspace`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ data: backup.data }),
  })
  if (!response.ok) {
    markPendingCloudSync()
    throw new Error('Could not save to the server')
  }
  clearPendingCloudSync()
}

/** After sign-in: merge server into IndexedDB, then upload the merged workspace (includes existing local data). */
export async function reconcileWorkspaceAfterAuth(): Promise<void> {
  if (!isCloudSyncEnabled() || !getAccessToken()) return
  if (!isBrowserOnline()) {
    markPendingCloudSync()
    return
  }
  await pullWorkspaceIntoLocalDb()
  await pushLocalWorkspaceToCloud()
}

/** Flush when connectivity returns — safe to call repeatedly. */
export async function flushCloudSyncIfNeeded(): Promise<void> {
  if (!isCloudSyncEnabled() || !getAccessToken() || !isBrowserOnline()) return
  try {
    await pushLocalWorkspaceToCloud()
  } catch {
    /* push already marked pending */
  }
}