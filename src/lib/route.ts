import { useEffect, useState } from 'react'

// Hash routing so refreshes work on GitHub Pages:
//   #/word/taberu   look up a word
//   #/learn/aizuchi a learning topic
//   #/revise        flashcards and quiz
//   #/practice/tab  exercises
//   #/credits       data sources and licences
//   #/words, #/kanji/日, #/stats, #/print, #/write/日, #/read, #/tutor, #/share, #/help (manual)  tools
// Unknown addresses fall back to the nearest real page and carry `missing` (the address asked
// for) so the app can say so instead of failing silently. Common guesses are aliases.
export type Route = (
  | { view: 'word'; word: string }
  | { view: 'learn'; topic: string }
  | { view: 'revise' }
  | { view: 'practice'; tab: string }
  | { view: 'credits' }
  | { view: Page; arg: string }
) & { missing?: string }

/** Pages addressed as #/<page>/<arg>. */
export const PAGES = ['words', 'kanji', 'stats', 'print', 'write', 'read', 'tutor', 'share', 'help', 'play', 'book'] as const
export type Page = (typeof PAGES)[number]

/** Learn topic keys (must match TOPICS in components/learn/Learn.tsx). */
export const LEARN_TOPICS = [
  'hiragana', 'order', 'particles', 'masu', 'numbers', 'adjectives', 'conjugation', 'questions', 'chunks', 'aizuchi', 'keigo', 'speak',
  'travel', 'grammar', 'time', 'katakana-extra', 'pitch', 'culture', 'typing',
]

/** Guesses people type for a learn topic → the real key. */
const LEARN_ALIASES: Record<string, string> = {
  kana: 'hiragana', katakana: 'hiragana', alphabet: 'hiragana', 'word-order': 'order', wordorder: 'order',
  particle: 'particles', polite: 'keigo', politeness: 'keigo', honorific: 'keigo', number: 'numbers',
  counters: 'numbers', counting: 'numbers', verbs: 'conjugation', verb: 'conjugation', conjugations: 'conjugation',
  forms: 'conjugation', phrases: 'chunks', 'set-phrases': 'chunks', question: 'questions', speaking: 'speak',
  listening: 'aizuchi', dates: 'time', date: 'time', days: 'time', clock: 'time', loanwords: 'katakana-extra',
  accent: 'pitch', manners: 'culture', keyboard: 'typing', ime: 'typing', phrasebook: 'travel',
}

/** Guesses for a whole page → the real address. */
const PAGE_ALIASES: Record<string, string> = {
  home: '', search: '', lookup: '', dictionary: '', dict: '', word: '',
  flashcards: 'revise', review: 'revise', srs: 'revise', quiz: 'practice', quizzes: 'practice', games: 'practice',
  manual: 'help', guide: 'help', faq: 'help', about: 'help', licences: 'credits', licenses: 'credits',
  mywords: 'words', saved: 'words', vocab: 'words', reader: 'read', reading: 'read', writing: 'write',
  progress: 'stats', worksheets: 'print', ai: 'tutor', chat: 'tutor', quest: 'play', game: 'play', textbook: 'book', minna: 'book', mnn: 'book', lessons: 'book', lesson: 'book', syllabus: 'book',
  travel: 'learn/travel', kana: 'learn/hiragana', hiragana: 'learn/hiragana', katakana: 'learn/hiragana',
  grammar: 'learn/grammar', particles: 'learn/particles', keigo: 'learn/keigo', numbers: 'learn/numbers',
}

function parse(h: string): Route {
  if (/^#?\/?$/.test(h)) return { view: 'word', word: '' }
  if (/^#\/revise(\/|$)/.test(h)) return { view: 'revise' }
  if (/^#\/credits\/?$/.test(h)) return { view: 'credits' }
  const page = h.match(/^#\/([a-z]+)\/?(.*)$/)
  if (page && (PAGES as readonly string[]).includes(page[1])) return { view: page[1] as Page, arg: decodeURIComponent(page[2]) }
  const practice = h.match(/^#\/practice\/?(.*)$/)
  if (practice) return { view: 'practice', tab: decodeURIComponent(practice[1]) }
  const learn = h.match(/^#\/learn\/?(.*)$/)
  if (learn) {
    const topic = decodeURIComponent(learn[1])
    const [key, ...rest] = topic.split('/')
    if (!key || LEARN_TOPICS.includes(key)) return { view: 'learn', topic }
    const alias = LEARN_ALIASES[key.toLowerCase()]
    if (alias) return { view: 'learn', topic: [alias, ...rest].join('/') }
    return { view: 'learn', topic: '', missing: h }
  }
  const word = h.match(/^#\/word\/(.*)$/)
  if (word) return { view: 'word', word: decodeURIComponent(word[1]) }
  const guess = h.match(/^#\/?([a-z-]+)\/?$/i)
  const alias = guess ? PAGE_ALIASES[guess[1].toLowerCase()] : undefined
  if (alias !== undefined) return parse(`#/${alias}`)
  return { view: 'word', word: '', missing: h }
}

function read(): Route {
  return parse(window.location.hash)
}

export function useRoute(): Route {
  const [route, setRoute] = useState(read)
  useEffect(() => {
    const onHash = () => setRoute(read())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  return route
}

export function goWord(w: string) {
  const next = w.trim() ? `#/word/${encodeURIComponent(w.trim())}` : '#/'
  if (window.location.hash !== next) window.location.hash = next
}

export function goLearn(topic = '') {
  window.location.hash = `#/learn/${topic}`
  window.scrollTo({ top: 0 })
}
