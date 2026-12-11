// Spaced repetition (SM-2 style, simplified). Each card gets a due date; answers move it.
// Stored in localStorage. No account: everything stays in this browser.
//
// Storage: nihongo-navi:srs = { v: 2, cards: { id → CardState } }.
//   v1 (before 2026-12) was the bare { id → CardState } map; it is migrated on first read
//   (entries that are null or malformed are dropped; the original text is kept as a :corrupt- copy).
// Several tabs: every write re-reads the stored cards and merges per card, keeping the newest answer
// (CardState.t, ms timestamp), and storage events from other tabs refresh this tab's cache.

import { recordActivity, today, XP } from './progress'
import { getJSON, getRaw, isObject, onChange, setJSON, setRaw } from './storage'

export type Grade = 'again' | 'hard' | 'good' | 'easy'
export type CardState = {
  due: string; interval: number; ease: number; reps: number; lapses: number
  last?: string; added?: string
  /** ms timestamp of the last answer (v2; used to merge tabs). */
  t?: number
  /** Ever answered Hard/Good/Easy (v2). Brand-new cards failing aren't lapses. */
  seen?: boolean
}

const KEY = 'nihongo-navi:srs'
const NEW_KEY = 'nihongo-navi:new-per-day'
export const SRS_VERSION = 2
/** A card counts as known ("mature") once its interval reaches this many days. */
export const MATURE_DAYS = 21
/** Below this interval a card is still being learned. */
const YOUNG_DAYS = 3

type Stored = { v: number; cards: Record<string, CardState> }

const validCard = (c: unknown): c is CardState => isObject(c) && typeof c.due === 'string' && typeof c.interval === 'number' && Number.isFinite(c.interval)

/** Read and migrate the stored cards. Malformed cards are skipped (never crash on `null`). */
function load(): Record<string, CardState> {
  const raw = getJSON<unknown>(KEY, {}, isObject) as Record<string, unknown>
  const isV2 = typeof raw.v === 'number' && isObject(raw.cards)
  const src = (isV2 ? raw.cards : raw) as Record<string, unknown>
  const out: Record<string, CardState> = {}
  let dropped = false
  for (const [id, c] of Object.entries(src)) {
    if (!validCard(c)) { dropped = true; continue }
    out[id] = {
      ...c,
      ease: typeof c.ease === 'number' ? c.ease : 2.5, reps: typeof c.reps === 'number' ? c.reps : 0, lapses: typeof c.lapses === 'number' ? c.lapses : 0,
      // v1 → v2: a card with any successful repetition (or a long interval) has been seen.
      seen: c.seen ?? (c.reps > 0 || c.interval > 0),
    }
  }
  if (dropped) {
    // Keep the original text before the next save cleans it up.
    const text = getRaw(KEY)
    if (text) setRaw(`${KEY}:corrupt-${Date.now()}`, text)
  }
  return out
}

let cache = load()
/** Card ids answered in this tab since the last save (merged by timestamp on write). */
const dirty = new Set<string>()
const listeners = new Set<() => void>()
export function onSrsChange(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn) } }

function save() {
  // Re-read first: another tab may have answered cards since this tab loaded.
  const disk = load()
  for (const id of dirty) {
    const mine = cache[id], theirs = disk[id]
    if (mine && (!theirs || (mine.t ?? 0) >= (theirs.t ?? 0))) disk[id] = mine
  }
  dirty.clear()
  cache = disk
  setJSON(KEY, { v: SRS_VERSION, cards: cache } satisfies Stored)
}

/** Re-read after an import/restore. */
export function reloadSrs() { cache = load(); listeners.forEach((f) => f()) }
onChange(KEY, reloadSrs)

function addDays(n: number) {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return today(d)
}

export function getState(id: string): CardState | undefined { return cache[id] ?? undefined }

/** Days until the next review if the learner picks this grade now (for button labels; no fuzz). */
export function preview(id: string, g: Grade): number {
  return schedule(cache[id], g, false).interval
}

/** ±7% random spread on longer intervals so cards learnt together don't stay bunched up. */
function fuzz(interval: number): number {
  if (interval < 3) return interval
  const spread = Math.max(1, Math.round(interval * 0.07))
  return interval + Math.round((Math.random() * 2 - 1) * spread)
}

function schedule(s: CardState | undefined, g: Grade, withFuzz = true): CardState {
  const prev = s ?? { due: today(), interval: 0, ease: 2.5, reps: 0, lapses: 0 }
  let { interval, ease, reps, lapses } = prev
  let seen = prev.seen ?? false
  if (g === 'again') {
    // Forgetting a card you had learnt is a lapse; failing a brand-new card is just learning.
    if (seen) { lapses += 1; ease = Math.max(1.3, ease - 0.2) }
    reps = 0; interval = 0
  } else {
    seen = true
    reps += 1
    if (g === 'hard') ease = Math.max(1.3, ease - 0.15)
    if (g === 'easy') ease += 0.15
    if (reps === 1) interval = g === 'easy' ? 3 : 1
    else if (reps === 2) interval = g === 'hard' ? 2 : g === 'easy' ? 7 : 4
    else interval = Math.max(interval + 1, Math.round(interval * (g === 'hard' ? 1.2 : g === 'easy' ? ease * 1.3 : ease)))
    if (withFuzz) interval = fuzz(interval)
  }
  return { due: addDays(interval), interval, ease: Math.round(ease * 100) / 100, reps, lapses, last: today(), added: prev.added ?? today(), t: Date.now(), seen }
}

/**
 * Grade a card and return the XP it earned: a due review pays 3, a brand-new card 2, Again 0.
 * Every graded answer counts toward the daily goal. A card already answered earlier today
 * (e.g. coming back after Again) counts but pays no XP, so Again loops can't be farmed.
 */
export function answer(id: string, g: Grade): number {
  const before = cache[id]
  const repeat = before?.last === today()
  cache[id] = schedule(before, g)
  dirty.add(id)
  save()
  logGrade(g)
  const xp = repeat || g === 'again' ? 0 : before ? XP.due : XP.newCard
  recordActivity('review', 1, xp)
  listeners.forEach((f) => f())
  return xp
}

/** Extra practice outside the schedule: 1 XP for a right answer (once per card per day), nothing for a miss. */
export function practise(id: string, right: boolean): number {
  if (!right) return 0
  const xp = cache[id]?.last === today() ? 0 : XP.practice
  recordActivity('review', 1, xp)
  return xp
}

/** Every card id that is due today or overdue, most overdue first. */
export function dueIds(): string[] {
  const t = today()
  return Object.keys(cache).filter((id) => cache[id].due <= t).sort((a, b) => cache[a].due.localeCompare(cache[b].due))
}

// Day-level answer log for accuracy stats: day → grade → count. Older data simply has no log.
const LOG_KEY = 'nihongo-navi:srs-log'
export type DayLog = Record<string, Partial<Record<Grade, number>>>

export function gradeLog(): DayLog {
  return getJSON<DayLog>(LOG_KEY, {}, isObject)
}

function logGrade(g: Grade) {
  const log = gradeLog()
  const d = (log[today()] ??= {})
  d[g] = (d[g] ?? 0) + 1
  setJSON(LOG_KEY, log)
}

/** Every card the learner has reviewed at least once. */
export function allStates(): Record<string, CardState> { return cache }

/** Cards that keep being forgotten (lapses ≥ min), worst first. */
export function leeches(min = 4): string[] {
  return Object.keys(cache).filter((id) => cache[id].lapses >= min).sort((a, b) => cache[b].lapses - cache[a].lapses)
}

/**
 * new = never reviewed; practise = learning (due, or interval under 3 days);
 * young = remembered for 3–20 days; known = mature (interval of 21+ days and not due).
 */
export type Status = 'new' | 'practise' | 'young' | 'known'

export function statusOf(id: string): Status {
  const s = cache[id]
  if (!s) return 'new'
  if (s.due <= today() || s.interval < YOUNG_DAYS) return 'practise'
  return s.interval >= MATURE_DAYS ? 'known' : 'young'
}

export const STATUS_LABEL: Record<Status, string> = { new: 'New', practise: 'Learning', young: 'Young', known: 'Known' }

export function getNewPerDay() { return Number(getRaw(NEW_KEY)) || 10 }
export function setNewPerDay(n: number) { setRaw(NEW_KEY, String(n)) }

/** New cards introduced today across every deck (first review happened today). */
export function newToday(): number {
  const t = today()
  let n = 0
  for (const id in cache) if (cache[id].added === t) n++
  return n
}

/** Today's queue for a deck: due reviews (most overdue first), then new cards within the global daily budget. */
export function queue(ids: string[]): { due: string[]; fresh: string[] } {
  const t = today()
  const due = ids.filter((id) => cache[id] && cache[id].due <= t).sort((a, b) => cache[a].due.localeCompare(cache[b].due))
  const room = Math.max(0, getNewPerDay() - newToday())
  const fresh = ids.filter((id) => !cache[id]).slice(0, room)
  return { due, fresh }
}

export function counts(ids: string[]) {
  const c: Record<Status, number> = { new: 0, practise: 0, young: 0, known: 0 }
  ids.forEach((id) => c[statusOf(id)]++)
  return c
}
