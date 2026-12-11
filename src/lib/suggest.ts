// Suggestions while typing: dictionary words that start with what's typed, and common phrases.
import { toHiragana, toRomaji } from 'wanakana'
import { PHRASES } from '../data/phrases'
import { entriesStartingWith, toEntryKey, type DictEntry, formsStartingWith } from './dictionary'
import { written } from './sentence'

export type Suggestion = {
  kind: 'word' | 'phrase'
  /** Japanese to show. */
  jp: string
  /** Reading in kana. */
  reading: string
  en: string
  /** What goes into the search box when picked. */
  value: string
  /** Picking finishes the search (word or whole phrase); otherwise the user keeps typing. */
  commit: boolean
}

const PARTICLES = new Set(['wa', 'ga', 'o', 'wo', 'ni', 'de', 'e', 'to', 'mo', 'no', 'ka', 'ne', 'yo'])
const norm = (s: string) => s.toLowerCase().replace(/[\s\-'’.,?!]/g, '')

function phraseMatches(input: string) {
  const q = norm(input)
  if (q.length < 2) return []
  const en = input.trim().toLowerCase()
  return PHRASES.filter((p) => norm(p.romaji).startsWith(q) || (en.length >= 3 && p.en.toLowerCase().includes(en))).slice(0, 3)
}

/** Kana typed so far plus any letters that aren't a full sound yet: "tab" → ["た", "b"]. */
function splitTyped(token: string): [string, string][] {
  const kana = toHiragana(token)
  const m = kana.match(/^([^a-z]*)([a-z']*)$/)
  if (!m || !m[1]) return []
  const out: [string, string][] = [[m[1], m[2]]]
  // A final ん may still become な / に / の…: "kan" can be かな too.
  if (m[1].endsWith('ん') && token.endsWith('n') && !token.endsWith('nn')) out.push([m[1].slice(0, -1), 'n'])
  return out
}

async function wordMatches(token: string, limit: number): Promise<DictEntry[]> {
  const found = new Map<string, { e: DictEntry; exact: boolean; len: number }>()
  for (const [kana, rest] of splitTyped(token)) {
    for (const [key, entries] of await entriesStartingWith(kana)) {
      if (rest && !toRomaji(key.slice(kana.length)).startsWith(rest)) continue
      for (const e of entries) {
        // Only the main reading, so the list shows the sound that was typed.
        if (toEntryKey(e.kana[0]) !== key) continue
        if (!found.has(e.id)) found.set(e.id, { e, exact: key === kana && !rest, len: key.length })
      }
    }
  }
  return [...found.values()]
    .sort((a, b) => b.e.common - a.e.common || Number(b.exact) - Number(a.exact) || a.len - b.len)
    .slice(0, limit)
    .map((x) => x.e)
}

export async function suggest(input: string): Promise<Suggestion[]> {
  const text = input.replace(/^\s+/, '')
  if (!text) return []
  // Kanji typed (or picked from a keyboard): words that start with it.
  if (/[一-龯々]/.test(text) && !/\s/.test(text.trim())) {
    return (await formsStartingWith(text.trim())).map((e) => ({
      kind: 'word' as const, jp: e.kanji[0], reading: e.kana[0], en: e.senses[0]?.gloss.slice(0, 2).join('; ') ?? '', value: e.kanji[0], commit: true,
    }))
  }
  if (/[一-龯]/.test(text)) return []
  const tokens = text.split(/\s+/)
  const typingNext = /\s$/.test(text)
  const last = typingNext ? '' : tokens.at(-1)!
  const before = typingNext ? text : text.slice(0, text.length - last.length)
  const sentence = before.trim().length > 0

  const phrases: Suggestion[] = phraseMatches(text).map((p) => ({
    kind: 'phrase', jp: p.jp, reading: '', en: p.en, value: p.romaji, commit: true,
  }))

  let words: Suggestion[] = []
  if (last.length >= 2 && !(sentence && PARTICLES.has(last)) && /^[a-z'\-ぁ-ゖァ-ヺー]+$/i.test(last)) {
    const entries = await wordMatches(last, phrases.length ? 5 : 7)
    words = entries.map((e) => {
      const w = written(e)
      return {
        kind: 'word', jp: w, reading: e.kana[0], en: e.senses[0]?.gloss.slice(0, 2).join('; ') ?? '',
        // In a sentence, swap the word being typed and carry on; alone, open the word.
        value: sentence ? `${before}${w} ` : w,
        commit: !sentence,
      }
    })
  }
  return [...phrases, ...words]
}
