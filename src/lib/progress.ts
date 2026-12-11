// Daily activity, streaks and goal. Everything lives in this browser (no account).

const KEY = 'nihongo-navi:activity'
const GOAL_KEY = 'nihongo-navi:goal'

/** yyyy-mm-dd in local time */
export function today(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

type Activity = Record<string, Record<string, number>> // day -> kind -> count

function load(): Activity {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') } catch { return {} }
}

const listeners = new Set<() => void>()
export function onProgress(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn) } }

/** Call whenever the learner answers or reviews something. kind: 'review', 'quiz', 'practice', 'listen'… */
export function recordActivity(kind: string, n = 1) {
  const a = load()
  const d = today()
  a[d] = a[d] ?? {}
  a[d][kind] = (a[d][kind] ?? 0) + n
  localStorage.setItem(KEY, JSON.stringify(a))
  listeners.forEach((f) => f())
}

export function getGoal(): number { return Number(localStorage.getItem(GOAL_KEY)) || 20 }
export function setGoal(n: number) { localStorage.setItem(GOAL_KEY, String(n)); listeners.forEach((f) => f()) }

/** XP per activity kind; practice exercises are worth more than flipping a card. */
const XP: Record<string, number> = { review: 1, quiz: 1, practice: 2, listen: 2, write: 2 }

export function totals() {
  const a = load()
  const byKind: Record<string, number> = {}
  let xp = 0
  for (const day of Object.values(a)) for (const [k, n] of Object.entries(day)) { byKind[k] = (byKind[k] ?? 0) + n; xp += n * (XP[k] ?? 1) }
  const daysMet = Object.keys(a).filter((d) => Object.values(a[d]).reduce((x, y) => x + y, 0) >= getGoal()).length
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

export function stats() {
  const a = load()
  const total = (day: string) => Object.values(a[day] ?? {}).reduce((x, y) => x + y, 0)
  const goal = getGoal()
  const done = total(today())
  // Streak: consecutive days (ending today or yesterday) with at least one activity
  let streak = 0
  const d = new Date()
  if (!total(today())) d.setDate(d.getDate() - 1)
  while (total(today(d)) > 0) { streak++; d.setDate(d.getDate() - 1) }
  const last7 = [...Array(7)].map((_, i) => { const x = new Date(); x.setDate(x.getDate() - (6 - i)); return { day: today(x), n: total(today(x)) } })
  const t = totals()
  return { goal, done, streak, last7, xp: t.xp, ...levelFor(t.xp) }
}
