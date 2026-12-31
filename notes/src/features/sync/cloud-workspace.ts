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

async function fetchWorkspaceFromCloud(): Promise<BackupFile> {
  const base = notesApiBaseUrl()
  const token = getAccessToken()
  if (!base || !token) {
    throw new Error('Cloud sync is not configured')
  }

  const response = await fetch(`${base}/api/v1/workspace`, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
  })
  if (!response.ok) {
    throw new Error('Could not load your data from the server')
  }

  const body = (await response.json()) as { data: BackupFile['data']; updatedAt: number }
  return {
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
}

function notifyWorkspaceSynced(): void {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent('simply-notes:workspace-synced'))
}

/** Merge server data into IndexedDB (multi-device: prefer newest per record). */
export async function pullWorkspaceIntoLocalDb(): Promise<void> {
  if (!isCloudSyncEnabled() || !getAccessToken()) return
  await importBackup(await fetchWorkspaceFromCloud(), 'merge')
}

/**
 * Replace local workspace tables with the server copy.
 * Used after a successful upload so browser storage is not a second source of truth.
 */
export async function pullWorkspaceReplaceLocal(): Promise<void> {
  if (!isCloudSyncEnabled() || !getAccessToken()) return
  await importBackup(await fetchWorkspaceFromCloud(), 'replace')
  notifyWorkspaceSynced()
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
  await pullWorkspaceReplaceLocal()
}

/**
 * After sign-in: upload everything in IndexedDB, then drop the local copy in favour of the DB.
 */
export async function reconcileWorkspaceAfterAuth(): Promise<void> {
  if (!isCloudSyncEnabled() || !getAccessToken()) return
  if (!isBrowserOnline()) {
    markPendingCloudSync()
    return
  }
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