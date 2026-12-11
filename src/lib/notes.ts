// Personal notes: custom kanji memory stories and bookmarked Learn topics.
// (Per-word notes live on the saved word itself, see mywords.ts.)
import { useSyncExternalStore } from 'react'
import { getJSON, isObject, onChange, setJSON } from './storage'

type Notes = {
  /** kanji → the learner's own memory story */
  stories: Record<string, string>
  /** learn topic id → { title, added } */
  bookmarks: Record<string, { title: string; added: string }>
}

const KEY = 'nihongo-navi:notes'
const listeners = new Set<() => void>()

function load(): Notes {
  const x = getJSON<Partial<Notes>>(KEY, {}, isObject)
  return { stories: isObject(x.stories) ? x.stories : {}, bookmarks: isObject(x.bookmarks) ? x.bookmarks : {} }
}
let cache = load()

function save(next: Notes) {
  cache = next
  setJSON(KEY, next)
  listeners.forEach((f) => f())
}
onChange(KEY, () => { cache = load(); listeners.forEach((f) => f()) })

export function subscribe(fn: () => void) {
  listeners.add(fn)
  return () => { listeners.delete(fn) }
}

/** The learner's own story for a kanji, if they wrote one. */
export function getStory(k: string): string | undefined { return cache.stories[k] || undefined }

/** Save a story; an empty text removes it (the built-in story shows again). */
export function setStory(k: string, text: string) {
  cache = load() // freshest copy, in case another tab changed it
  const stories = { ...cache.stories }
  if (text.trim()) stories[k] = text.trim()
  else delete stories[k]
  save({ ...cache, stories })
}

export function isBookmarked(id: string): boolean { return id in cache.bookmarks }

export function toggleBookmark(id: string, title: string) {
  cache = load()
  const bookmarks = { ...cache.bookmarks }
  if (id in bookmarks) delete bookmarks[id]
  else bookmarks[id] = { title, added: new Date().toISOString() }
  save({ ...cache, bookmarks })
}

/** Bookmarks, newest first. */
export function bookmarks(): { id: string; title: string; added: string }[] {
  return Object.entries(cache.bookmarks).map(([id, b]) => ({ id, ...b })).sort((a, b) => b.added.localeCompare(a.added))
}

const snapshot = () => cache
/** React hook: re-renders when stories or bookmarks change. */
export function useNotes(): Notes {
  return useSyncExternalStore(subscribe, snapshot, snapshot)
}
