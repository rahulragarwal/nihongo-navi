// "Today": what to do next, gathered from every part of the app (due cards, daily challenge,
// the Learn path). Small and dependency-free so the header and home screen can use it.

import { useEffect, useState, useSyncExternalStore } from 'react'
import { cardId, type MyWord } from './mywords'
import { onProgress, today } from './progress'
import { dueIds } from './srs'
import { getJSON, getRaw, isObject, onChange, setJSON, setRaw } from './storage'

// ---- Due cards ------------------------------------------------------------------

/** Card id prefixes of the built-in decks: kana (h:, k:), kanji meaning/reading (kj:, kjr:), N5 vocab both ways (v:, vp:). */
const BUILT_IN = ['h:', 'k:', 'kj:', 'kjr:', 'v:', 'vp:']

/** Due cards across every deck: built-in decks and saved words (both directions) that still exist. */
export function dueAll(words: MyWord[]): string[] {
  const mine = new Set(words.flatMap((w) => [cardId(w.jp), cardId(w.jp, 'produce')]))
  return dueIds().filter((id) => BUILT_IN.some((p) => id.startsWith(p)) || mine.has(id))
}

/** Re-renders whenever progress changes (answers, bonuses, goal). */
export function useProgressTick() {
  const [n, setN] = useState(0)
  useEffect(() => onProgress(() => setN((x) => x + 1)), [])
  return n
}

// ---- Daily challenge (written by practice/Daily.tsx) ------------------------------

export const DAILY_KEY = 'nihongo-navi:daily'
export const DAILY_LENGTH = 10
export type DailySaved = { date: string; picks: string[]; score?: number }

export function dailyState(): { done: boolean; started: boolean; answered: number; score?: number } {
  const s = getJSON<DailySaved | null>(DAILY_KEY, null, (v) => isObject(v) && Array.isArray(v.picks))
  if (!s || s.date !== today()) return { done: false, started: false, answered: 0 }
  return { done: s.picks.length >= DAILY_LENGTH, started: s.picks.length > 0, answered: s.picks.length, score: s.score }
}

// ---- Learn path -------------------------------------------------------------------

/** The numbered Learn path (keys match Learn.tsx topics). */
export const LEARN_PATH: { key: string; title: string }[] = [
  { key: 'hiragana', title: 'Hiragana & katakana' },
  { key: 'order', title: 'です & basic sentences' },
  { key: 'particles', title: 'Particles' },
  { key: 'masu', title: 'ます verbs' },
  { key: 'numbers', title: 'Numbers & counters' },
  { key: 'adjectives', title: 'Adjectives' },
  { key: 'conjugation', title: 'て-form & conjugation' },
  { key: 'questions', title: 'Questions' },
  { key: 'chunks', title: 'Set phrases' },
  { key: 'aizuchi', title: 'Aizuchi' },
  { key: 'keigo', title: 'Keigo' },
]
// Done marks are stored by topic key (nihongo-navi:learn-done), so reordering the path needs no migration.
// 'speak' moved to "Go further"; its old mark is simply ignored by the path.

const LEARN_KEY = 'nihongo-navi:learn-done' // topic key → day it was completed
const learnListeners = new Set<() => void>()

function loadLearn(): Record<string, string> {
  return getJSON<Record<string, string>>(LEARN_KEY, {}, isObject)
}
let learnCache = loadLearn()
// Another tab finishing a step updates this one.
onChange(LEARN_KEY, () => { learnCache = loadLearn(); learnListeners.forEach((f) => f()) })

export function learnDone(): Record<string, string> { return learnCache }
export function markLearned(key: string, done = true) {
  const next = { ...loadLearn(), ...learnCache } // keep marks another tab made meanwhile
  if (done) next[key] = next[key] ?? today()
  else delete next[key]
  learnCache = next
  setJSON(LEARN_KEY, next)
  learnListeners.forEach((f) => f())
}
export function useLearnDone(): Record<string, string> {
  return useSyncExternalStore((fn) => { learnListeners.add(fn); return () => { learnListeners.delete(fn) } }, learnDone, learnDone)
}

/** The first path step not yet completed (null when the whole path is done). */
export function nextStep(done = learnCache): { key: string; title: string; n: number } | null {
  const i = LEARN_PATH.findIndex((s) => !done[s.key])
  return i < 0 ? null : { ...LEARN_PATH[i], n: i + 1 }
}

// ---- Revise: last deck -------------------------------------------------------------

const LAST_DECK_KEY = 'nihongo-navi:revise-last'
/** e.g. 'hiragana', 'kanji-n5', 'words' */
export function lastDeck(): string { return getRaw(LAST_DECK_KEY) || 'hiragana' }
export function setLastDeck(d: string) { setRaw(LAST_DECK_KEY, d) }
