/*
 * Simply Notes service worker.
 *
 * Data stays in IndexedDB — this file only makes the shell work offline.
 * Build assets are network-first so phones pick up new releases while online.
 */

const VERSION = 'v3'
const SHELL_CACHE = `simply-notes-shell-${VERSION}`
const ASSET_CACHE = `simply-notes-assets-${VERSION}`
const OFFLINE_URL = '/'

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll([OFFLINE_URL, '/manifest.webmanifest']))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== SHELL_CACHE && key !== ASSET_CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting()
})

function isImmutableAsset(url) {
  return url.pathname.startsWith('/_next/static/')
}

function isStaticAsset(url) {
  return /\.(?:png|svg|ico|webp|woff2?|json|webmanifest)$/.test(url.pathname)
}

async function networkFirst(request, cacheName, { offlineFallback } = {}) {
  const cache = await caches.open(cacheName)
  try {
    const response = await fetch(request, { cache: 'no-store' })
    if (response && response.ok) cache.put(request, response.clone())
    return response
  } catch {
    const cached = (await cache.match(request)) || (offlineFallback ? await cache.match(offlineFallback) : null)
    if (cached) return cached
    return Response.error()
  }
}

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      const open = clients.find((client) => client.url.includes(self.location.origin))
      if (open && 'focus' in open) return open.focus()
      return self.clients.openWindow('/?tab=todos')
    }),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request, SHELL_CACHE, { offlineFallback: OFFLINE_URL }))
    return
  }

  if (isImmutableAsset(url) || isStaticAsset(url)) {
    event.respondWith(networkFirst(request, ASSET_CACHE))
  }
})