/*
 * Simply Notes service worker — offline shell only.
 *
 * Hashed /_next/static/ assets are NOT intercepted. Next.js already fingerprints
 * them; letting the browser handle those requests avoids serving an old UI after
 * a deploy. Navigations go to the network when online; the cached page is only
 * used when the network is actually unreachable.
 */

const VERSION = 'v4'
const SHELL_CACHE = `simply-notes-shell-${VERSION}`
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
      .then((keys) => Promise.all(keys.filter((key) => key !== SHELL_CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting()
})

async function handleNavigation(request) {
  try {
    return await fetch(request, { cache: 'no-store' })
  } catch {
    const cache = await caches.open(SHELL_CACHE)
    return (await cache.match(OFFLINE_URL)) || Response.error()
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
    event.respondWith(handleNavigation(request))
  }
})