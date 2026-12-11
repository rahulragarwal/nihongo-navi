// "My words": words the learner saved from look-ups. Kept in this browser only.
import { useSyncExternalStore } from 'react'

export type MyWord = { jp: string; reading: string; en: string; added: string; note?: string; tags?: string[] }

const KEY = 'nihongo-navi:mywords'
const listeners = new Set<() => void>()

function load(): MyWord[] {
  try {
    const x = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(x) ? x : []
  } catch { return [] }
}
let cache = load()

function save(next: MyWord[]) {
  cache = next
  localStorage.setItem(KEY, JSON.stringify(next))
  listeners.forEach((f) => f())
}

/** Words are keyed by their written form (kanji or kana). */
const keyOf = (jp: string) => jp.trim()

/** SRS card id for a saved word. */
export const cardId = (jp: string) => 'my:' + keyOf(jp)

export function list(): MyWord[] { return cache }
export function has(jp: string): boolean { return cache.some((w) => w.jp === keyOf(jp)) }
export function get(jp: string): MyWord | undefined { return cache.find((w) => w.jp === keyOf(jp)) }

/** Save a word (newest first). Saving again keeps the existing note and date. */
export function add(w: { jp: string; reading: string; en: string; note?: string; tags?: string[] }) {
  const jp = keyOf(w.jp)
  if (!jp || has(jp)) return
  save([{ ...w, jp, added: new Date().toISOString() }, ...cache])
}

export function remove(jp: string) { save(cache.filter((w) => w.jp !== keyOf(jp))) }

export function update(jp: string, patch: Partial<Omit<MyWord, 'jp' | 'added'>>) {
  save(cache.map((w) => (w.jp === keyOf(jp) ? { ...w, ...patch } : w)))
}

export function toggle(w: { jp: string; reading: string; en: string }) {
  if (has(w.jp)) remove(w.jp)
  else add(w)
}

export function subscribe(fn: () => void) {
  listeners.add(fn)
  return () => { listeners.delete(fn) }
}

// Other tabs saving words keep this one in sync.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) { cache = load(); listeners.forEach((f) => f()) }
  })
}

/** React hook: the saved list, re-rendering on change. */
export function useMyWords(): MyWord[] {
  return useSyncExternalStore(subscribe, list, list)
}
