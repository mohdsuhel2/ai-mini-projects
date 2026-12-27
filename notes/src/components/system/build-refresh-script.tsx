import { BUILD_STORAGE_KEY } from '@/lib/pwa/build-id'

/**
 * Runs before React hydrates. When the server ships a newer build id than this
 * device last saw, tear down the service worker and caches, then reload once.
 * That breaks the mobile PWA loop where cache-first chunks keep an old UI.
 */
const buildId = process.env.NEXT_PUBLIC_APP_BUILD_ID ?? 'development'

const SCRIPT = `
(function () {
  var build = ${JSON.stringify(buildId)};
  var key = ${JSON.stringify(BUILD_STORAGE_KEY)};
  try {
    var prev = localStorage.getItem(key);
    if (prev && prev !== build) {
      localStorage.setItem(key, build);
      var clearAndReload = function () { location.reload(); };
      var clearCaches = function () {
        if (!('caches' in window)) return Promise.resolve();
        return caches.keys().then(function (names) {
          return Promise.all(names.map(function (n) { return caches.delete(n); }));
        });
      };
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.getRegistrations().then(function (regs) {
          return Promise.all(regs.map(function (r) { return r.unregister(); }));
        }).then(clearCaches).then(clearAndReload);
        return;
      }
      clearCaches().then(clearAndReload);
      return;
    }
    if (!prev) localStorage.setItem(key, build);
    else if (prev !== build) localStorage.setItem(key, build);
  } catch (e) {}
})();
`.trim()

export function BuildRefreshScript() {
  if (process.env.NODE_ENV !== 'production') return null
  return <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />
}