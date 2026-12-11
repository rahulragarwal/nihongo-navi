// Offline helpers: service worker registration and "save everything" for the dictionary data.

export function registerServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => { /* offline support is optional */ })
  })
}

/** Download every data file into the cache so lookups work with no connection. */
export async function saveAllForOffline(onProgress: (done: number, total: number) => void): Promise<number> {
  const base = import.meta.env.BASE_URL
  const res = await fetch(`${base}data/files.json`)
  if (!res.ok) throw new Error('No data file list')
  const files: string[] = await res.json()
  const cache = await caches.open('nn-v1')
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

const PREFIX = 'nihongo-navi:'

/** Everything this app stores in the browser, as one JSON file. */
export function exportProgress(): string {
  const data: Record<string, string> = {}
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)!
    if (k.startsWith(PREFIX)) data[k] = localStorage.getItem(k)!
  }
  return JSON.stringify({ app: 'nihongo-navi', version: 1, exported: new Date().toISOString(), data }, null, 2)
}

export function importProgress(json: string): number {
  const parsed = JSON.parse(json)
  if (parsed?.app !== 'nihongo-navi' || typeof parsed.data !== 'object') throw new Error('Not a nihongo-navi backup')
  let n = 0
  for (const [k, v] of Object.entries(parsed.data)) {
    if (k.startsWith(PREFIX) && typeof v === 'string') { localStorage.setItem(k, v); n++ }
  }
  return n
}

export function resetProgress() {
  const keys: string[] = []
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i)!; if (k.startsWith(PREFIX) && k !== PREFIX + 'settings') keys.push(k) }
  keys.forEach((k) => localStorage.removeItem(k))
}
