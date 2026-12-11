// Offline helpers: service worker registration, "save everything" for the dictionary data,
// export / import / reset of progress, and the automatic local backups (see storage.ts).
import { allKeys, getRaw, listSnapshots, removeKey, restoreSnapshot, setRaw, takeSnapshot, type SnapshotInfo } from './storage'

export { listSnapshots, restoreSnapshot, type SnapshotInfo }

/** True while the learner is typing (a reload then would lose what they typed). */
function busy(): boolean {
  const el = document.activeElement as HTMLElement | null
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)
}

export function registerServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  // A new version took over (after a deploy). Reload into it, but never while the learner is typing:
  // then wait for the next route change instead. Progress is in localStorage, so nothing is lost.
  const hadController = !!navigator.serviceWorker.controller
  let reloading = false
  const reload = () => { if (!reloading) { reloading = true; location.reload() } }
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController) return // first install: this page is already the current version
    if (!busy() && document.visibilityState === 'visible' && !document.querySelector('[data-session-active]')) reload()
    else {
      window.addEventListener('hashchange', reload, { once: true })
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') reload() }, { once: true })
    }
  })
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => { /* offline support is optional */ })
  })
}

/** Cache that holds public/data files. Keep in sync with DATA_CACHE in public/sw.js. */
const DATA_CACHE = 'nn-data-v2'

/** A group of data files that can be saved for offline use (dist/data/offline.json, scripts/build-sw.mjs). */
export type OfflinePack = {
  id: 'dictionary' | 'kanji' | 'kanji-extra' | string
  label: string
  /** What works offline once this pack is saved. */
  note: string
  /** Not needed for everyday use (big, rarely opened). */
  optional: boolean
  /** Total download size in bytes (0 if unknown). */
  bytes: number
  /** Paths relative to data/. */
  files: string[]
}

/** "12.3 MB", "850 KB". */
export function formatBytes(n: number): string {
  if (n >= 1024 * 1024) return `${(n / 1024 / 1024).toFixed(1)} MB`
  return `${Math.max(1, Math.round(n / 1024))} KB`
}

/** The packs "Save for offline" can download, with sizes. Throws in dev (the list is made at build time). */
export async function offlinePacks(): Promise<OfflinePack[]> {
  const base = import.meta.env.BASE_URL
  const res = await fetch(`${base}data/offline.json`).catch(() => null)
  if (res?.ok) return ((await res.json()) as { packs: OfflinePack[] }).packs
  // Older build without offline.json: one pack from the plain file list, size unknown.
  const list = await fetch(`${base}data/files.json`)
  if (!list.ok) throw new Error('No data file list')
  const files = (await list.json()) as string[]
  return [{ id: 'dictionary', label: 'All dictionary and kanji data', note: 'Everything', optional: false, bytes: 0, files }]
}

/** How many files of each pack are already in the offline cache. */
export async function offlineStatus(packs: OfflinePack[]): Promise<Record<string, { saved: number; total: number }>> {
  const base = import.meta.env.BASE_URL
  const cache = await caches.open(DATA_CACHE)
  const have = new Set((await cache.keys()).map((r) => new URL(r.url).pathname))
  const out: Record<string, { saved: number; total: number }> = {}
  for (const p of packs) out[p.id] = { saved: p.files.filter((f) => have.has(`${base}data/${f}`)).length, total: p.files.length }
  return out
}

/**
 * Download data files into the offline cache so look-ups work with no connection.
 * `packIds` picks packs (default: every non-optional pack). Returns the number of files.
 */
export async function saveAllForOffline(onProgress: (done: number, total: number) => void, packIds?: string[]): Promise<number> {
  const base = import.meta.env.BASE_URL
  const packs = await offlinePacks()
  const chosen = packs.filter((p) => (packIds ? packIds.includes(p.id) : !p.optional))
  const files = [...new Set(chosen.flatMap((p) => p.files))]
  // Ask the browser not to evict the saved data under storage pressure (may be ignored).
  await navigator.storage?.persist?.().catch(() => false)
  const cache = await caches.open(DATA_CACHE)
  let done = 0
  const queue = [...files]
  const worker = async () => {
    while (queue.length) {
      const f = queue.shift()!
      const url = `${base}data/${f}`
      if (!(await cache.match(url))) {
        try { const r = await fetch(url); if (r.ok) await cache.put(url, r) } catch { /* skip */ }
      }
      onProgress(++done, files.length)
    }
  }
  await Promise.all([worker(), worker(), worker(), worker()])
  return files.length
}

/** Remove saved data (it will be fetched again when needed). */
export async function clearOfflineData(): Promise<void> {
  await caches.delete(DATA_CACHE)
}

const PREFIX = 'nihongo-navi:'

/** Everything this app stores in the browser, as one JSON file. */
export function exportProgress(): string {
  const data: Record<string, string> = {}
  for (const k of allKeys()) {
    if (!k.startsWith(PREFIX)) continue
    const v = getRaw(k)
    if (v !== null) data[k] = v
  }
  return JSON.stringify({ app: 'nihongo-navi', version: 1, exported: new Date().toISOString(), data }, null, 2)
}

/** Restore a backup file / transfer link. The current progress is snapshotted first (undo from Stats). */
export function importProgress(json: string): number {
  const parsed = JSON.parse(json)
  if (parsed?.app !== 'nihongo-navi' || typeof parsed.data !== 'object' || parsed.data === null) throw new Error('Not a nihongo-navi backup')
  takeSnapshot('before import')
  let n = 0
  for (const [k, v] of Object.entries(parsed.data)) {
    if (k.startsWith(PREFIX) && typeof v === 'string' && setRaw(k, v)) n++
  }
  return n
}

/** Erase progress (settings stay). A snapshot is taken first, so "Restore from automatic backup" can undo it. */
export function resetProgress() {
  takeSnapshot('before reset')
  allKeys().filter((k) => k.startsWith(PREFIX) && k !== PREFIX + 'settings' && !k.includes(':corrupt-')).forEach(removeKey)
}
