// "My words": words the learner saved from look-ups. Kept in this browser only.
import { useSyncExternalStore } from 'react'
import { getJSON, onChange, setJSON } from './storage'

export type MyWord = { jp: string; reading: string; en: string; added: string; note?: string; tags?: string[] }

const KEY = 'nihongo-navi:mywords'
const listeners = new Set<() => void>()

const isWord = (w: unknown): w is MyWord => typeof w === 'object' && w !== null && typeof (w as MyWord).jp === 'string'

function load(): MyWord[] {
  const x = getJSON<unknown[]>(KEY, [], Array.isArray)
  return x.filter(isWord).map((w) => ({ ...w, reading: w.reading ?? '', en: w.en ?? '' }))
}
let cache = load()

function save(next: MyWord[]) {
  cache = next
  setJSON(KEY, next)
  listeners.forEach((f) => f())
}

/** Apply a change on top of the freshest stored list, so a stale tab can't drop words saved elsewhere. */
function change(fn: (words: MyWord[]) => MyWord[]) {
  cache = load()
  save(fn(cache))
}

/** Words are keyed by their written form (kanji or kana). */
const keyOf = (jp: string) => jp.trim()

/** SRS card id for a saved word: 'recognise' = Japanese → meaning, 'produce' = meaning → Japanese. */
export const cardId = (jp: string, dir: 'recognise' | 'produce' = 'recognise') => (dir === 'produce' ? 'myp:' : 'my:') + keyOf(jp)

export function list(): MyWord[] { return cache }
export function has(jp: string): boolean { return cache.some((w) => w.jp === keyOf(jp)) }
export function get(jp: string): MyWord | undefined { return cache.find((w) => w.jp === keyOf(jp)) }

/** Save a word (newest first). Saving again keeps the existing note and date. */
export function add(w: { jp: string; reading: string; en: string; note?: string; tags?: string[] }) {
  const jp = keyOf(w.jp)
  if (!jp) return
  change((ws) => (ws.some((x) => x.jp === jp) ? ws : [{ ...w, jp, added: new Date().toISOString() }, ...ws]))
}

export function remove(jp: string) { change((ws) => ws.filter((w) => w.jp !== keyOf(jp))) }

export function update(jp: string, patch: Partial<Omit<MyWord, 'jp' | 'added'>>) {
  change((ws) => ws.map((w) => (w.jp === keyOf(jp) ? { ...w, ...patch } : w)))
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
onChange(KEY, () => { cache = load(); listeners.forEach((f) => f()) })

/** React hook: the saved list, re-rendering on change. */
export function useMyWords(): MyWord[] {
  return useSyncExternalStore(subscribe, list, list)
}
