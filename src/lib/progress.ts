// Daily activity, XP, streaks and goal. Everything lives in this browser (no account).
//
// Storage (all backward compatible; older data is read as-is):
//   nihongo-navi:activity   day → kind → count   (answers; drives the daily goal and the heatmap)
//   nihongo-navi:goal       the current daily goal (answers per day)
//   nihongo-navi:goal-days  day → goal in effect that day (so changing the goal never rewrites history)
//   nihongo-navi:xp         { days: day → XP, claimed: bonus id → day } (XP paid by outcome + one-off bonuses).
//                           Days with activity but no entry here (data from before this ledger existed)
//                           are valued with the old fixed table, so nobody loses XP.
//   nihongo-navi:streak     { freezes, frozen: days covered by a freeze, longest, earned: day a freeze was last earned }
//
// XP table (from 2026-12): due review 3, new card 2, correct practice/quiz answer 1, wrong/revealed 0.
// Only correct or graded (Again/Hard/Good/Easy) answers count toward the daily goal and streak.
// XP already stored in the ledger is never recalculated.

import { getJSON, getRaw, isObject, onChange, setJSON, setRaw } from './storage'

const KEY = 'nihongo-navi:activity'
const GOAL_KEY = 'nihongo-navi:goal'
const GOAL_DAYS_KEY = 'nihongo-navi:goal-days'
const XP_KEY = 'nihongo-navi:xp'
const STREAK_KEY = 'nihongo-navi:streak'

/** yyyy-mm-dd in local time */
export function today(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const dayBefore = (day: string, n = 1) => { const d = new Date(day + 'T12:00:00'); d.setDate(d.getDate() - n); return today(d) }

type Activity = Record<string, Record<string, number>> // day -> kind -> count
type Ledger = { days: Record<string, number>; claimed: Record<string, string> }
type Streak = { freezes: number; frozen: string[]; longest: number; earned?: string }

function read<T>(key: string, fallback: T): T {
  return { ...fallback, ...getJSON<Partial<T>>(key, {}, isObject) }
}
const write = (key: string, v: unknown) => setJSON(key, v)

function load(): Activity { return read<Activity>(KEY, {}) }
const ledger = () => read<Ledger>(XP_KEY, { days: {}, claimed: {} })
const goalDays = () => read<Record<string, number>>(GOAL_DAYS_KEY, {})
const streakState = () => read<Streak>(STREAK_KEY, { freezes: 0, frozen: [], longest: 0 })

const listeners = new Set<() => void>()
export function onProgress(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn) } }
const notify = () => listeners.forEach((f) => f())
// Answers in another tab update this one's header, goal ring and badges.
onChange((k) => k === KEY || k === XP_KEY || k === GOAL_KEY || k === STREAK_KEY, notify)

/** The old fixed XP per answer, used to value days recorded before XP was paid by outcome. */
const LEGACY_XP: Record<string, number> = { review: 1, quiz: 1, practice: 2, listen: 2, write: 2 }
const legacyXp = (day: Record<string, number> = {}) => Object.entries(day).reduce((x, [k, n]) => x + n * (LEGACY_XP[k] ?? 1), 0)

/** XP for one answer: right = full, wrong = 0, "Show answer" = 0, repeat of a card already seen today = 0. */
export type Outcome = 'right' | 'wrong' | 'reveal' | 'repeat'
/** Full XP for a correct answer. Flashcards: a due review pays XP.due, a brand-new card XP.newCard. */
export const XP = { due: 3, newCard: 2, practice: 1 } as const
const FULL: Record<string, number> = { review: XP.newCard, quiz: XP.practice, practice: XP.practice, listen: XP.practice, write: XP.practice }
export function xpFor(kind: string, outcome: Outcome): number {
  return outcome === 'right' ? FULL[kind] ?? XP.practice : 0
}
/** Whether an answer counts toward the daily goal / streak: correct ones and graded repeats, not misses. */
export const countsTowardGoal = (outcome: Outcome) => outcome === 'right' || outcome === 'repeat'

/** Round and daily bonuses. */
export const BONUS = { finish: 5, perfect: 10, daily: 10 } as const

const dayTotal = (a: Activity, day: string) => Object.values(a[day] ?? {}).reduce((x, y) => x + y, 0)

/** Adds XP to a day, first valuing any older un-ledgered activity on that day. */
function addXp(l: Ledger, a: Activity, day: string, xp: number) {
  l.days[day] = (l.days[day] ?? legacyXp(a[day])) + xp
}

/**
 * Low-level: count `n` answers of `kind` today and pay `xp` (defaults to the full rate).
 * Prefer award() for single answers so the XP depends on the outcome.
 */
export function recordActivity(kind: string, n = 1, xp = n * (FULL[kind] ?? XP.practice)) {
  if (n <= 0 && xp <= 0) return
  const a = load()
  const d = today()
  const l = ledger()
  addXp(l, a, d, xp) // before the count changes, so legacy valuation sees only older answers
  a[d] = a[d] ?? {}
  a[d][kind] = (a[d][kind] ?? 0) + n
  write(KEY, a)
  write(XP_KEY, l)
  stampGoal(d)
  syncStreak()
  notify()
}

/** Record one answer and return the XP it earned (shown as "+N XP"). Wrong or revealed answers record nothing. */
export function award(kind: string, outcome: Outcome): number {
  const xp = xpFor(kind, outcome)
  if (countsTowardGoal(outcome)) recordActivity(kind, 1, xp)
  return xp
}

/**
 * Pay a bonus (round finished, perfect round, daily challenge…). Bonuses don't count as answers.
 * With `once`, the bonus is paid only the first time that id is claimed (e.g. 'daily:2026-12-11'). Returns the XP paid.
 */
export function bonus(xp: number, once?: string): number {
  const l = ledger()
  if (once && l.claimed[once]) return 0
  const d = today()
  addXp(l, load(), d, xp)
  if (once) l.claimed[once] = d
  write(XP_KEY, l)
  notify()
  return xp
}
export type RoundBonus = { finish: number; perfect: number }

/** End-of-round bonuses: +5 for finishing (with at least one right answer), +10 more for a perfect round. */
export function payRoundBonus(right: number, total: number): RoundBonus {
  const finish = right > 0 ? bonus(BONUS.finish) : 0
  const perfect = total > 0 && right === total ? bonus(BONUS.perfect) : 0
  return { finish, perfect }
}

export function claimed(once: string): boolean { return !!ledger().claimed[once] }

export function xpOn(day: string): number {
  const v = ledger().days[day]
  return v ?? legacyXp(load()[day])
}

// ---- Daily goal --------------------------------------------------------------

export function getGoal(): number { return Number(getRaw(GOAL_KEY)) || 20 }
export function setGoal(n: number) {
  setRaw(GOAL_KEY, String(n))
  const g = goalDays(); g[today()] = n; write(GOAL_DAYS_KEY, g)
  notify()
}
function stampGoal(day: string) {
  const g = goalDays()
  if (g[day] === undefined) { g[day] = getGoal(); write(GOAL_DAYS_KEY, g) }
}
/** The goal that was in effect on a day (today: the current goal). */
export function goalFor(day: string, g = goalDays()): number {
  if (day === today()) return getGoal()
  if (g[day] !== undefined) return g[day]
  // Nearest earlier stamp, else the current goal.
  const earlier = Object.keys(g).filter((d) => d < day).sort().pop()
  return earlier ? g[earlier] : getGoal()
}

// One-time: stamp every day recorded before goal history existed with the goal of the time.
if (typeof localStorage !== 'undefined' && getRaw(GOAL_DAYS_KEY) === null) {
  const g: Record<string, number> = {}
  for (const d of Object.keys(load())) g[d] = getGoal()
  write(GOAL_DAYS_KEY, g)
}

// ---- Streaks & freezes ----------------------------------------------------------

/** Days that keep a streak alive: any answer, or a streak freeze. */
function aliveDays(a = load(), s = streakState()) {
  const set = new Set(s.frozen)
  for (const d of Object.keys(a)) if (dayTotal(a, d) > 0) set.add(d)
  return set
}

function streakEnding(day: string, alive: Set<string>) {
  let n = 0
  while (alive.has(day)) { n++; day = dayBefore(day) }
  return n
}

/** Longest run of alive days in the history (for older data without a stored record). */
function longestRun(alive: Set<string>) {
  let best = 0
  for (const d of alive) if (!alive.has(dayBefore(d))) best = Math.max(best, streakEnding(lastOfRun(d, alive), alive))
  return best
}
function lastOfRun(d: string, alive: Set<string>) {
  let x = d
  for (;;) { const nd = new Date(x + 'T12:00:00'); nd.setDate(nd.getDate() + 1); const n = today(nd); if (!alive.has(n)) return x; x = n }
}

export const MAX_FREEZES = 2
const FREEZE_EVERY = 7

/**
 * Auto-applies streak freezes to missed days (up to yesterday) if there are enough to bridge the gap,
 * earns a freeze every 7 streak days (max 2) and keeps the longest-streak record. Idempotent.
 */
export function syncStreak() {
  const a = load()
  const s = streakState()
  let alive = aliveDays(a, s)
  let changed = false
  const t = today()
  const yesterday = dayBefore(t)
  if (!alive.has(yesterday) && alive.size) {
    // How many missed days since the last alive day (look back at most a few weeks)?
    const missed: string[] = []
    let d = yesterday
    while (!alive.has(d) && missed.length <= MAX_FREEZES) { missed.push(d); d = dayBefore(d) }
    if (alive.has(d) && missed.length > 0 && missed.length <= s.freezes) {
      s.frozen = [...s.frozen, ...missed].slice(-60)
      s.freezes -= missed.length
      alive = aliveDays(a, s)
      changed = true
    }
  }
  const current = alive.has(t) ? streakEnding(t, alive) : streakEnding(yesterday, alive)
  if (alive.has(t) && dayTotal(a, t) > 0 && current > 0 && current % FREEZE_EVERY === 0 && s.earned !== t && s.freezes < MAX_FREEZES) {
    s.freezes += 1; s.earned = t; changed = true
  }
  const longest = Math.max(s.longest || 0, current, s.longest ? 0 : longestRun(alive))
  if (longest !== s.longest) { s.longest = longest; changed = true }
  if (changed) write(STREAK_KEY, s)
  return { current, ...s }
}

if (typeof localStorage !== 'undefined') syncStreak()

// ---- Totals and summary ------------------------------------------------------------

export function totals() {
  const a = load()
  const l = ledger()
  const g = goalDays()
  const byKind: Record<string, number> = {}
  for (const day of Object.values(a)) for (const [k, n] of Object.entries(day)) byKind[k] = (byKind[k] ?? 0) + n
  let xp = 0
  for (const d of new Set([...Object.keys(a), ...Object.keys(l.days)])) xp += l.days[d] ?? legacyXp(a[d])
  const daysMet = Object.keys(a).filter((d) => dayTotal(a, d) >= goalFor(d, g)).length
  return { xp, byKind, daysMet }
}

/** Level L starts at 25·L·(L−1) XP: 0, 50, 150, 300, 500… */
export function levelFor(xp: number) {
  let level = 1
  while (25 * (level + 1) * level <= xp) level++
  const from = 25 * level * (level - 1)
  const to = 25 * (level + 1) * level
  return { level, from, to, into: xp - from, need: to - from }
}

/** 'none' = no streak and nothing today; 'risk' = streak alive but today not done yet; 'done' = practised today. */
export type StreakMood = 'none' | 'risk' | 'done'

/** True once the learner has done anything at all (answers, XP or a finished quest). */
export function hasActivity(): boolean {
  return Object.keys(load()).length > 0 || Object.keys(ledger().days).length > 0
}

export function stats() {
  const a = load()
  const g = goalDays()
  const goal = getGoal()
  const t = today()
  const done = dayTotal(a, t)
  const st = syncStreak()
  const frozen = new Set(st.frozen)
  const last7 = [...Array(7)].map((_, i) => { const x = new Date(); x.setDate(x.getDate() - (6 - i)); const day = today(x); return { day, n: dayTotal(a, day), goal: goalFor(day, g), frozen: frozen.has(day) } })
  const tot = totals()
  const mood: StreakMood = done > 0 ? 'done' : st.current > 0 ? 'risk' : 'none'
  return {
    goal, done, streak: st.current, longest: st.longest, freezes: st.freezes, mood, last7,
    xpToday: xpOn(t), xp: tot.xp, ...levelFor(tot.xp),
  }
}
