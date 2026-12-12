// nihongo-navi service worker: the app works offline after the first visit, on every route.
// - App shell (index.html, manifest, icons): per-build SHELL cache, precached on install.
// - Built assets (hashed, immutable names): ALL same-origin JS/CSS chunks except the huge, optional
//   ones (web-llm, tesseract) are precached on install into one ASSET cache that is shared across
//   versions. Files from the last KEEP_BUILDS builds are kept, so a tab still running an older build
//   can lazy-load its old chunks after a deploy. Anything else fetched from /assets/ is cached on use.
//   ASSETS and BUILD are filled in by scripts/build-sw.mjs after `vite build` (npm postbuild).
// - Pages: network first, fall back to the cached shell (hash routes all share one document).
// - Dictionary data (public/data, ~27 MB): NOT precached, except a few small core files (CORE_DATA)
//   the flashcards need. Each file is cached the first time it is used and refreshed in the
//   background (stale-while-revalidate). Settings → "Save for offline" (src/lib/offline.ts) fills
//   the same DATA cache up front.
// - Fonts: self-hosted slices (/fonts/*.woff2) cache-first on demand, fonts.css in the shell;
//   Google theme fonts stale-while-revalidate. Other hosts (tesseract / web-llm CDNs) are not touched.
// The page (src/lib/offline.ts) reloads itself gracefully when a new version takes over.
const BUILD = '805229d44a'
const ASSETS = ["./assets/index-DKPR772n.js","./assets/index-N6KMlVUO.css","./assets/anki-DA8ny4fG.js","./assets/Book-DatRoGaL.js","./assets/browser-Cwz991vb.js","./assets/contentIndex-aBX9mVIf.js","./assets/DrawPad-WQuve_tV.js","./assets/DrawSearch-Dx-ftSWf.js","./assets/kanjiDeck-DhI4_JqO.js","./assets/KanjiPage-BtSWGCJ4.js","./assets/kuro-C-JAlYS7.js","./assets/Learn-DTF19_VY.js","./assets/Manual-C3GMk6TU.js","./assets/modelEngine-C6bp6tug.js","./assets/MyWords-C-uRyxG7.js","./assets/notes-DQTaMtAC.js","./assets/ocr-C8DPRSoT.js","./assets/Practice-BEaXkzgJ.js","./assets/practice-DyUEFng1.js","./assets/Print-T-a8o6m0.js","./assets/Quest-Cv-RMlyB.js","./assets/Reader-BEkWTxU7.js","./assets/Revise-DuVPADSf.js","./assets/Scene-BR2yY30d.js","./assets/Scene-CMKz6Qgl.css","./assets/Share-DoKhdPts.js","./assets/Stats-Dbk_iEIj.js","./assets/StrokeOrder-C3dcVvlY.js","./assets/travel-ChghthGp.js","./assets/tutor-BNGGTc4P.js","./assets/Tutor-DC0wsw2k.js","./assets/ui-dB8TdCY4.js","./assets/Write-bpozX6Yg.js"]
const CORE_DATA = ["./data/meta.json","./data/kanji.json","./data/strokes-kana.json","./data/vocab-n5.json","./data/words/index.json"]

const SHELL_CACHE = `nn-shell-${BUILD}`
const ASSET_CACHE = 'nn-assets-v1'
const KEEP_BUILDS = 3
const BUILDS_URL = './__nn-asset-builds' // bookkeeping entry inside ASSET_CACHE: [{ build, urls }]
// Bump DATA_CACHE when the data format changes; keep in sync with DATA_CACHE in src/lib/offline.ts.
const DATA_CACHE = 'nn-data-v2'
const FONT_CACHE = 'nn-fonts-v1'
// fonts/fonts.css is tiny; its ~600 woff2 slices (11 MB) are cached only when the browser asks for them.
const SHELL = ['./', './manifest.webmanifest', './favicon.svg', './icons/icon-192.png', './fonts/fonts.css']

const scope = new URL(self.registration.scope).pathname // e.g. /nihongo-navi/
const abs = (u) => new URL(u, self.registration.scope).href

async function readBuilds(c) {
  const r = await c.match(BUILDS_URL)
  try { return r ? await r.json() : [] } catch { return [] }
}
// Serialise bookkeeping writes (install, runtime caching) so they don't overwrite each other.
let booking = Promise.resolve()
function noteAssets(urls) {
  booking = booking.then(async () => {
    const c = await caches.open(ASSET_CACHE)
    const builds = await readBuilds(c)
    let mine = builds.find((b) => b.build === BUILD)
    if (!mine) { mine = { build: BUILD, urls: [] }; builds.push(mine) }
    mine.urls = [...new Set([...mine.urls, ...urls.map(abs)])]
    await c.put(BUILDS_URL, new Response(JSON.stringify(builds.slice(-KEEP_BUILDS)), { headers: { 'content-type': 'application/json' } }))
  }).catch(() => {})
  return booking
}

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const shell = await caches.open(SHELL_CACHE)
    await shell.addAll(SHELL)
    // Hashed assets never change: only fetch the ones this browser doesn't have yet.
    const assets = await caches.open(ASSET_CACHE)
    const missing = []
    for (const a of ASSETS) if (!(await assets.match(abs(a)))) missing.push(a)
    await assets.addAll(missing)
    await noteAssets(ASSETS)
    // Core data for flashcards offline; optional, so failures don't block the install.
    const data = await caches.open(DATA_CACHE)
    await Promise.all(CORE_DATA.map(async (f) => { if (!(await data.match(abs(f)))) await data.add(f).catch(() => {}) }))
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    // Old shell caches (previous builds) and the old single 'nn-v1' cache go; the asset cache stays.
    const keep = [SHELL_CACHE, ASSET_CACHE, DATA_CACHE, FONT_CACHE]
    // Older service workers kept built assets in their shell cache: move them over first, so tabs
    // still running that build can load their lazy chunks.
    const assetCache = await caches.open(ASSET_CACHE)
    for (const k of (await caches.keys()).filter((x) => x.startsWith('nn-shell-') && x !== SHELL_CACHE)) {
      const old = await caches.open(k)
      const moved = []
      for (const r of await old.keys()) {
        if (!new URL(r.url).pathname.startsWith(`${scope}assets/`) || (await assetCache.match(r))) continue
        const res = await old.match(r)
        if (res) { await assetCache.put(r, res); moved.push(r.url) }
      }
      if (moved.length) await noteAssets(moved)
    }
    await Promise.all((await caches.keys()).filter((k) => !keep.includes(k)).map((k) => caches.delete(k)))
    // Prune assets that belong to none of the last KEEP_BUILDS builds.
    await booking
    const c = await caches.open(ASSET_CACHE)
    const live = new Set((await readBuilds(c)).flatMap((b) => b.urls))
    live.add(abs(BUILDS_URL))
    await Promise.all((await c.keys()).filter((r) => !live.has(r.url)).map((r) => c.delete(r)))
    await self.clients.claim()
  })())
})

const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com']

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
          if (isApp && res.ok) { const copy = res.clone(); e.waitUntil(caches.open(SHELL_CACHE).then((c) => c.put('./', copy))) }
          return res
        })
        .catch(async () => {
          const shell = await caches.open(SHELL_CACHE)
          // ?text=… (share target) and every #/route use the same document.
          return (await caches.match(req, { ignoreSearch: true })) || (await shell.match('./')) || (await caches.match('./')) || Response.error()
        }),
    )
    return
  }

  if (url.pathname.startsWith(`${scope}assets/`)) {
    e.respondWith(caches.open(ASSET_CACHE).then(async (c) => {
      // Hashed files are the same for every request, so a host's "Vary: Origin" must not cause a miss
      const hit = await c.match(req, { ignoreVary: true })
      if (hit) return hit
      const res = await fetch(req)
      if (res.ok) { e.waitUntil(c.put(req, res.clone()).then(() => noteAssets([req.url]))) }
      return res
    }))
    return
  }

  // Self-hosted fonts: the CSS lives in the shell; font slices are immutable, cache-first on demand.
  if (url.pathname.startsWith(`${scope}fonts/`) && !url.pathname.endsWith('.css')) {
    e.respondWith(caches.open(FONT_CACHE).then(async (c) => {
      const hit = await c.match(req)
      if (hit) return hit
      const res = await fetch(req)
      if (res.ok) e.waitUntil(c.put(req, res.clone()))
      return res
    }))
    return
  }

  if (url.pathname.startsWith(`${scope}data/`) || url.pathname.startsWith(`${scope}bank/`)) {
    staleWhileRevalidate(e, DATA_CACHE)
    return
  }

  // The dictionary analyser (18 MB) never changes between app versions: fetch it once, then always from the cache.
  if (url.pathname.startsWith(`${scope}kuromoji/`)) {
    e.respondWith(caches.open(DATA_CACHE).then(async (c) => {
      const hit = await c.match(req)
      if (hit) return hit
      const res = await fetch(req)
      if (res.ok) e.waitUntil(c.put(req, res.clone()))
      return res
    }))
    return
  }

  // icons, manifest, favicon, og image …
  staleWhileRevalidate(e, SHELL_CACHE)
})
