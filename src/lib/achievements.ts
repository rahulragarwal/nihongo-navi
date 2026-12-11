// Badges. Checked after every activity; newly unlocked ones raise a toast.
import { KANA_BASIC } from '../data/learn'
import { onProgress, stats, totals } from './progress'
import { statusOf } from './srs'

export type Badge = { id: string; icon: string; title: string; desc: string; check: () => boolean }

const basic = KANA_BASIC.flat().filter(Boolean)
const knownAll = (prefix: string) => basic.every((r) => statusOf(prefix + r) === 'known')
const knownKanji = () => {
  let n = 0
  try { const s = JSON.parse(localStorage.getItem('nihongo-navi:srs') ?? '{}'); for (const id of Object.keys(s)) if (id.startsWith('kj:') && statusOf(id) === 'known') n++ } catch { /* none */ }
  return n
}

export const BADGES: Badge[] = [
  { id: 'tour', icon: '🧭', title: 'Navigator', desc: "Finish Navi's Quest, the tour game", check: () => localStorage.getItem('nihongo-navi:tour') === 'done' },
  { id: 'first', icon: '🌱', title: 'First step', desc: 'Answer your first card or exercise', check: () => totals().xp >= 1 },
  { id: 'goal', icon: '🎯', title: 'On target', desc: 'Reach your daily goal', check: () => totals().daysMet >= 1 },
  { id: 'streak3', icon: '🔥', title: 'Warming up', desc: '3-day streak', check: () => stats().streak >= 3 },
  { id: 'streak7', icon: '🏮', title: 'One whole week', desc: '7-day streak', check: () => stats().streak >= 7 },
  { id: 'streak30', icon: '🗻', title: 'Fuji climber', desc: '30-day streak', check: () => stats().streak >= 30 },
  { id: 'xp100', icon: '⭐', title: '100 XP', desc: 'Earn 100 XP', check: () => totals().xp >= 100 },
  { id: 'xp1000', icon: '🌟', title: '1,000 XP', desc: 'Earn 1,000 XP', check: () => totals().xp >= 1000 },
  { id: 'practice50', icon: '🥋', title: 'Dojo regular', desc: '50 practice exercises', check: () => (totals().byKind.practice ?? 0) >= 50 },
  { id: 'listen25', icon: '🎧', title: 'Good ears', desc: '25 listening answers', check: () => (totals().byKind.listen ?? 0) >= 25 },
  { id: 'hira', icon: 'あ', title: 'Hiragana master', desc: 'All basic hiragana known', check: () => knownAll('h:') },
  { id: 'kata', icon: 'ア', title: 'Katakana master', desc: 'All basic katakana known', check: () => knownAll('k:') },
  { id: 'kanji10', icon: '字', title: 'First kanji', desc: '10 kanji known', check: () => knownKanji() >= 10 },
  { id: 'kanji100', icon: '漢', title: 'Kanji collector', desc: '100 kanji known', check: () => knownKanji() >= 100 },
]

const KEY = 'nihongo-navi:badges'
export function unlocked(): Record<string, string> {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') } catch { return {} }
}

type Listener = (b: Badge | { id: 'level'; icon: string; title: string; desc: string }) => void
const listeners = new Set<Listener>()
export function onUnlock(fn: Listener) { listeners.add(fn); return () => { listeners.delete(fn) } }

let lastLevel = stats().level
let lastGoalMet = stats().done >= stats().goal

export function checkAchievements() {
  const have = unlocked()
  let changed = false
  for (const b of BADGES) {
    if (!have[b.id] && b.check()) { have[b.id] = new Date().toISOString(); changed = true; listeners.forEach((f) => f(b)) }
  }
  if (changed) localStorage.setItem(KEY, JSON.stringify(have))
  const s = stats()
  if (s.level > lastLevel) listeners.forEach((f) => f({ id: 'level', icon: '⬆️', title: `Level ${s.level}!`, desc: `${s.xp} XP` }))
  if (!lastGoalMet && s.done >= s.goal) listeners.forEach((f) => f({ id: 'level', icon: '🎯', title: 'Daily goal reached', desc: `${s.done} today` }))
  lastLevel = s.level
  lastGoalMet = s.done >= s.goal
}

onProgress(checkAchievements)
