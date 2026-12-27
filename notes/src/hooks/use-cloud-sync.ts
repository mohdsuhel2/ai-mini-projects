'use client'

import { useEffect } from 'react'
import { isCloudSyncEnabled } from '@/lib/api/config'
import { getAccessToken } from '@/features/auth/session'
import {
  flushCloudSyncIfNeeded,
  pushLocalWorkspaceToCloud,
} from '@/features/sync/cloud-workspace'
import { hasPendingCloudSync } from '@/features/sync/sync-state'

const INTERVAL_MS = 20_000

/** Periodically uploads the local workspace while cloud auth is active. */
export function useCloudSync(enabled: boolean): void {
  useEffect(() => {
    if (!enabled || !isCloudSyncEnabled() || !getAccessToken()) return

    const push = () => {
      void pushLocalWorkspaceToCloud().catch(() => {})
    }

    const onOnline = () => {
      if (hasPendingCloudSync() || navigator.onLine) {
        void flushCloudSyncIfNeeded()
      }
    }

    push()
    if (hasPendingCloudSync() && navigator.onLine) {
      void flushCloudSyncIfNeeded()
    }
    const interval = window.setInterval(push, INTERVAL_MS)
    const onVisible = () => {
      if (document.visibilityState === 'visible') push()
    }
    window.addEventListener('online', onOnline)
    document.addEventListener('visibilitychange', onVisible)

    return () => {
      window.clearInterval(interval)
      window.removeEventListener('online', onOnline)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [enabled])
}