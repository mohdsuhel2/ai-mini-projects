'use client'

import { useEffect } from 'react'

export function ServiceWorker() {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return

    if (process.env.NODE_ENV !== 'production') {
      void (async () => {
        const registrations = await navigator.serviceWorker.getRegistrations()
        if (registrations.length === 0) return
        await Promise.all(registrations.map((registration) => registration.unregister()))
        const names = await caches.keys()
        await Promise.all(names.map((name) => caches.delete(name)))
        window.location.reload()
      })()
      return
    }

    let refreshing = false

    const onControllerChange = () => {
      if (refreshing) return
      refreshing = true
      window.location.reload()
    }

    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange)

    const register = async () => {
      try {
        const registration = await navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' })

        const bump = () => {
          void registration.update()
        }
        bump()
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') bump()
        })

        registration.addEventListener('updatefound', () => {
          const worker = registration.installing
          if (!worker) return
          worker.addEventListener('statechange', () => {
            if (worker.state === 'installed' && navigator.serviceWorker.controller) {
              worker.postMessage({ type: 'SKIP_WAITING' })
            }
          })
        })
      } catch {
        // Offline install is optional.
      }
    }

    if (document.readyState === 'complete') void register()
    else window.addEventListener('load', () => void register(), { once: true })

    return () => {
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange)
    }
  }, [])

  return null
}