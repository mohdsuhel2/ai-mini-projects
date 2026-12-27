'use client'

import { useEffect } from 'react'
import { CLIENT_BUILD_ID } from '@/lib/pwa/build-id'
import { refreshInstalledApp } from '@/lib/pwa/refresh-app'

const POLL_MS = 5 * 60 * 1000

/**
 * Compares the build id baked into this bundle with a tiny file on the server.
 * After every deploy the server file changes; online clients reload automatically.
 * IndexedDB data is untouched.
 */
export function useDeployPoll(enabled: boolean): void {
  useEffect(() => {
    if (!enabled || process.env.NODE_ENV !== 'production') return

    let checking = false

    const check = async () => {
      if (checking || document.visibilityState === 'hidden') return
      checking = true
      try {
        const response = await fetch(`/build-id.txt?${Date.now()}`, {
          cache: 'no-store',
          headers: { Accept: 'text/plain' },
        })
        if (!response.ok) return
        const remote = (await response.text()).trim()
        if (remote && remote !== CLIENT_BUILD_ID) {
          await refreshInstalledApp()
        }
      } catch {
        // Offline — keep the last good bundle.
      } finally {
        checking = false
      }
    }

    void check()
    const interval = window.setInterval(() => void check(), POLL_MS)
    const onVisible = () => void check()
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', onVisible)

    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', onVisible)
    }
  }, [enabled])
}