// nihongo-navi service worker: the app works offline after the first visit.
// - App shell (index.html, entry JS/CSS, icons): precached on install. The asset list and
//   BUILD id are filled in by scripts/build-sw.mjs after `vite build` (npm postbuild).
// - Pages: network first, fall back to the cache (the app shell for the app itself).
// - Built assets (hashed names, incl. lazy route chunks): cache first, cached on first use.
// - Dictionary data (public/data, ~27 MB): NOT precached. Each file is cached the first
//   time it is used and refreshed in the background (stale-while-revalidate).
//   Settings → "Save for offline" (src/lib/offline.ts) fills the same DATA cache up front.
// - Fonts: stale-while-revalidate. Other hosts (tesseract / web-llm CDNs) are not touched:
//   those libraries manage their own caches.
const BUILD = 'dev'
const ASSETS = []

const SHELL_CACHE = `nn-shell-${BUILD}`
// Bump DATA_CACHE when the data format changes; keep in sync with DATA_CACHE in src/lib/offline.ts.
const DATA_CACHE = 'nn-data-v2'
const FONT_CACHE = 'nn-fonts-v1'
const KEEP = [SHELL_CACHE, DATA_CACHE, FONT_CACHE]
const SHELL = ['./', './manifest.webmanifest', './favicon.svg', './icons/icon-192.png', ...ASSETS]

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL_CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (e) => {
  // Drops old shell caches (previous builds) and the old single 'nn-v1' cache.
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => !KEEP.includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com']
const scope = new URL(self.registration.scope).pathname // e.g. /nihongo-navi/

/** Serve from cache, refresh in the background. */
function staleWhileRevalidate(e, cacheName) {
  e.respondWith(caches.open(cacheName).then(async (c) => {
    const hit = await c.match(e.request)
    const net = fetch(e.request)
      .then((res) => { if (res.ok || res.type === 'opaque') c.put(e.request, res.clone()); return res })
      .catch(() => hit || Response.error())
    if (hit) { e.waitUntil(net.catch(() => {})); return hit }
    return net
  }))
}

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  const sameOrigin = url.origin === self.location.origin

  if (!sameOrigin) {
    if (FONT_HOSTS.includes(url.hostname)) staleWhileRevalidate(e, FONT_CACHE)
    return
  }

  if (req.mode === 'navigate') {
    // Only the app itself refreshes the cached shell; static word pages (/w/…) are not cached.
    const isApp = url.pathname === scope || url.pathname === `${scope}index.html`
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (isApp && res.ok) { const copy = res.clone(); caches.open(SHELL_CACHE).then((c) => c.put('./', copy)) }
          return res
        })
        .catch(async () => (await caches.match(req)) || (await caches.match('./')) || Response.error()),
    )
    return
  }

  if (url.pathname.startsWith(`${scope}assets/`)) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(SHELL_CACHE).then((c) => c.put(req, copy)) }
      return res
    })))
    return
  }

  if (url.pathname.startsWith(`${scope}data/`)) {
    staleWhileRevalidate(e, DATA_CACHE)
    return
  }

  // icons, manifest, favicon, og image …
  staleWhileRevalidate(e, SHELL_CACHE)
})
