// Spaced repetition (SM-2 style, simplified). Each card gets a due date; answers move it.
// Stored per card id in localStorage. No account: everything stays in this browser.

import { recordActivity, today } from './progress'

export type Grade = 'again' | 'hard' | 'good' | 'easy'
export type CardState = { due: string; interval: number; ease: number; reps: number; lapses: number; last?: string; added?: string }

const KEY = 'nihongo-navi:srs'
const NEW_KEY = 'nihongo-navi:new-per-day'

function load(): Record<string, CardState> {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') } catch { return {} }
}
let cache = load()
function save() { localStorage.setItem(KEY, JSON.stringify(cache)) }

/** Re-read after an import/restore. */
export function reloadSrs() { cache = load() }

function addDays(n: number) {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return today(d)
}

export function getState(id: string): CardState | undefined { return cache[id] }

/** Days until the next review if the learner picks this grade now (for button labels). */
export function preview(id: string, g: Grade): number {
  return schedule(cache[id], g).interval
}

function schedule(s: CardState | undefined, g: Grade): CardState {
  const prev = s ?? { due: today(), interval: 0, ease: 2.5, reps: 0, lapses: 0 }
  let { interval, ease, reps, lapses } = prev
  if (g === 'again') {
    lapses += 1; reps = 0; interval = 0; ease = Math.max(1.3, ease - 0.2)
  } else {
    reps += 1
    if (g === 'hard') ease = Math.max(1.3, ease - 0.15)
    if (g === 'easy') ease += 0.15
    if (reps === 1) interval = g === 'easy' ? 3 : 1
    else if (reps === 2) interval = g === 'hard' ? 2 : g === 'easy' ? 7 : 4
    else interval = Math.max(interval + 1, Math.round(interval * (g === 'hard' ? 1.2 : g === 'easy' ? ease * 1.3 : ease)))
  }
  return { due: addDays(interval), interval, ease: Math.round(ease * 100) / 100, reps, lapses, last: today(), added: prev.added ?? today() }
}

export function answer(id: string, g: Grade) {
  cache[id] = schedule(cache[id], g)
  save()
  logGrade(g)
  recordActivity('review')
}

// Day-level answer log for accuracy stats: day → grade → count. Older data simply has no log.
const LOG_KEY = 'nihongo-navi:srs-log'
export type DayLog = Record<string, Partial<Record<Grade, number>>>

export function gradeLog(): DayLog {
  try { return JSON.parse(localStorage.getItem(LOG_KEY) ?? '{}') } catch { return {} }
}

function logGrade(g: Grade) {
  const log = gradeLog()
  const d = (log[today()] ??= {})
  d[g] = (d[g] ?? 0) + 1
  localStorage.setItem(LOG_KEY, JSON.stringify(log))
}

/** Every card the learner has reviewed at least once. */
export function allStates(): Record<string, CardState> { return cache }

/** Cards that keep being forgotten (lapses ≥ min), worst first. */
export function leeches(min = 4): string[] {
  return Object.keys(cache).filter((id) => cache[id].lapses >= min).sort((a, b) => cache[b].lapses - cache[a].lapses)
}

export type Status = 'new' | 'practise' | 'known'

/** new = never reviewed; practise = due/young/recently failed; known = interval of 3+ days and not due. */
export function statusOf(id: string): Status {
  const s = cache[id]
  if (!s) return 'new'
  if (s.due <= today() || s.interval < 3) return 'practise'
  return 'known'
}

export function getNewPerDay() { return Number(localStorage.getItem(NEW_KEY)) || 10 }
export function setNewPerDay(n: number) { localStorage.setItem(NEW_KEY, String(n)) }

/** Cards introduced today (first review happened today). */
function newToday(ids: string[]) {
  return ids.filter((id) => cache[id]?.added === today()).length
}

/** Today's queue for a deck: due reviews (most overdue first), then new cards up to the daily limit. */
export function queue(ids: string[]): { due: string[]; fresh: string[] } {
  const t = today()
  const due = ids.filter((id) => cache[id] && cache[id].due <= t).sort((a, b) => cache[a].due.localeCompare(cache[b].due))
  const room = Math.max(0, getNewPerDay() - newToday(ids))
  const fresh = ids.filter((id) => !cache[id]).slice(0, room)
  return { due, fresh }
}

export function counts(ids: string[]) {
  const c = { new: 0, practise: 0, known: 0 }
  ids.forEach((id) => c[statusOf(id)]++)
  return c
}
