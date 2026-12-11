// Safe localStorage access for learning progress.
//
// - Reads never throw: missing → fallback, stored `null` → fallback.
// - Corrupt JSON (or data that fails validation) is never silently discarded: the raw text is copied
//   to `<key>:corrupt-<timestamp>` once, and the app starts with the fallback. The original key is
//   left untouched until the app next writes it (which only happens after the learner does something).
// - Writes never throw (quota full, Safari private mode, storage disabled). A failed write first tries
//   to free space by dropping automatic backups, then reports through onStorageProblem().
// - Automatic backups: one key holds a rolling snapshot of every `nihongo-navi:*` key, one per day
//   for the last 3 days, plus the latest "before reset / before restore / before import" snapshots.

const PREFIX = 'nihongo-navi:'
/** Deliberately outside the `nihongo-navi:` prefix so it is never part of exports or of itself. */
const SNAP_KEY = 'nihongo-navi.snapshots'
const DAILY_KEEP = 3
const MANUAL_KEEP = 2

// ---------------------------------------------------------------- problems (shown by StorageNotice)

export type StorageProblem = { kind: 'write'; key: string } | { kind: 'corrupt'; key: string; copy: string }
const problemListeners = new Set<(p: StorageProblem) => void>()
const problems: StorageProblem[] = []
/** Problems so far (also those raised before a listener existed). */
export function storageProblems(): StorageProblem[] { return problems }
export function onStorageProblem(fn: (p: StorageProblem) => void) { problemListeners.add(fn); return () => { problemListeners.delete(fn) } }
function report(p: StorageProblem) {
  if (problems.some((x) => x.kind === p.kind && x.key === p.key)) return
  problems.push(p)
  problemListeners.forEach((f) => f(p))
}

// ---------------------------------------------------------------- raw access

export function getRaw(key: string): string | null {
  try { return localStorage.getItem(key) } catch { return null }
}

/** Write a string; returns false if the browser refused (quota, private mode). */
export function setRaw(key: string, value: string): boolean {
  try { localStorage.setItem(key, value); return true } catch { /* try to make room */ }
  if (key !== SNAP_KEY) {
    try {
      // Automatic backups are the only thing we can drop without losing anything the learner made.
      const snaps = listSnapshotsFull()
      if (snaps.length > 1) { localStorage.setItem(SNAP_KEY, JSON.stringify(snaps.slice(-1))) } else localStorage.removeItem(SNAP_KEY)
      localStorage.setItem(key, value)
      return true
    } catch { /* still no room */ }
  }
  report({ kind: 'write', key })
  console.warn(`nihongo-navi: could not save ${key}`)
  return false
}

export function removeKey(key: string) {
  try { localStorage.removeItem(key) } catch { /* ignore */ }
}

/** Every key in localStorage (empty if storage is unavailable). */
export function allKeys(): string[] {
  const out: string[] = []
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k !== null) out.push(k) } } catch { /* none */ }
  return out
}

// ---------------------------------------------------------------- JSON

/** Copy unreadable data aside once (same text is not copied twice). Returns the copy's key. */
function quarantine(key: string, raw: string): string {
  const existing = allKeys().find((k) => k.startsWith(`${key}:corrupt-`) && getRaw(k) === raw)
  if (existing) return existing
  const copy = `${key}:corrupt-${Date.now()}`
  try { localStorage.setItem(copy, raw) } catch { /* no room: the original is still untouched */ }
  report({ kind: 'corrupt', key, copy })
  return copy
}

/**
 * Read JSON. Missing or `null` → fallback. Unparseable or rejected by `validate` → a copy is kept under
 * `<key>:corrupt-<ts>` and the fallback is returned (the original stays until the next write).
 */
export function getJSON<T>(key: string, fallback: T, validate?: (v: unknown) => boolean): T {
  const raw = getRaw(key)
  if (raw === null) return fallback
  let v: unknown
  try { v = JSON.parse(raw) } catch { quarantine(key, raw); return fallback }
  if (v === null || v === undefined) return fallback
  if (validate && !validate(v)) { quarantine(key, raw); return fallback }
  return v as T
}

export function setJSON(key: string, value: unknown): boolean {
  let text: string
  try { text = JSON.stringify(value) } catch { return false }
  return setRaw(key, text)
}

/** A plain object (not an array). */
export const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

// ---------------------------------------------------------------- other tabs

/**
 * Called when another tab changes `key` (a string, a prefix test, or any key when omitted).
 * `localStorage.clear()` elsewhere (key null) calls every listener.
 */
export function onChange(key: string | ((k: string) => boolean) | undefined, cb: () => void): () => void {
  if (typeof window === 'undefined') return () => {}
  const on = (e: StorageEvent) => {
    if (e.storageArea && e.storageArea !== localStorage) return
    if (e.key === null || key === undefined || (typeof key === 'string' ? e.key === key : key(e.key))) cb()
  }
  window.addEventListener('storage', on)
  return () => window.removeEventListener('storage', on)
}

// ---------------------------------------------------------------- automatic backups

export type Snapshot = { id: string; date: string; at: string; reason: 'daily' | 'before reset' | 'before restore' | 'before import'; data: Record<string, string> }
export type SnapshotInfo = Omit<Snapshot, 'data'> & { keys: number; bytes: number }

const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** Progress keys worth backing up: every `nihongo-navi:*` key except quarantined copies. */
function progressKeys(): string[] {
  return allKeys().filter((k) => k.startsWith(PREFIX) && !k.includes(':corrupt-'))
}

function listSnapshotsFull(): Snapshot[] {
  const raw = getRaw(SNAP_KEY)
  if (!raw) return []
  try { const v = JSON.parse(raw); return Array.isArray(v) ? v.filter((s) => isObject(s) && isObject(s.data) && typeof s.id === 'string') : [] } catch { return [] }
}

function saveSnapshots(list: Snapshot[]) {
  // Oldest daily snapshots go first when space runs out.
  let l = list
  while (l.length) {
    try { localStorage.setItem(SNAP_KEY, JSON.stringify(l)); return true } catch { l = l.slice(1) }
  }
  removeKey(SNAP_KEY)
  return false
}

/** Take a snapshot now. Daily snapshots replace nothing (one per day); others keep the latest two. */
export function takeSnapshot(reason: Snapshot['reason'] = 'daily'): Snapshot | null {
  const data: Record<string, string> = {}
  for (const k of progressKeys()) { const v = getRaw(k); if (v !== null) data[k] = v }
  if (!Object.keys(data).length) return null
  const now = new Date()
  const snap: Snapshot = { id: `${reason === 'daily' ? 'd' : 'm'}-${now.getTime()}`, date: localDay(now), at: now.toISOString(), reason, data }
  const all = listSnapshotsFull()
  const daily = all.filter((s) => s.reason === 'daily')
  const manual = all.filter((s) => s.reason !== 'daily')
  const next = reason === 'daily'
    ? [...manual.slice(-MANUAL_KEEP), ...[...daily.filter((s) => s.date !== snap.date), snap].slice(-DAILY_KEEP)]
    : [...[...manual, snap].slice(-MANUAL_KEEP), ...daily.slice(-DAILY_KEEP)]
  next.sort((a, b) => a.at.localeCompare(b.at))
  saveSnapshots(next)
  return snap
}

/** Once a day (first open of the day), before anything is written. */
export function ensureDailySnapshot() {
  const t = localDay()
  if (listSnapshotsFull().some((s) => s.reason === 'daily' && s.date === t)) return
  takeSnapshot('daily')
}

/** Newest first, without the data. */
export function listSnapshots(): SnapshotInfo[] {
  return listSnapshotsFull().map(({ data, ...s }) => ({ ...s, keys: Object.keys(data).length, bytes: Object.values(data).reduce((n, v) => n + v.length, 0) })).reverse()
}

/**
 * Put the progress back as it was in a snapshot (by id, or the daily snapshot of a yyyy-mm-dd date).
 * The current state is snapshotted first, so a restore can itself be undone. Settings are kept.
 * Reload the page afterwards so every module re-reads its data.
 */
export function restoreSnapshot(idOrDate: string): boolean {
  const all = listSnapshotsFull()
  const snap = all.find((s) => s.id === idOrDate) ?? all.filter((s) => s.date === idOrDate).pop()
  if (!snap) return false
  takeSnapshot('before restore')
  for (const k of progressKeys()) if (k !== PREFIX + 'settings') removeKey(k)
  let ok = true
  for (const [k, v] of Object.entries(snap.data)) if (k !== PREFIX + 'settings' && !setRaw(k, v)) ok = false
  return ok
}

// First open of the day: back everything up before any module writes to it.
if (typeof window !== 'undefined') ensureDailySnapshot()
