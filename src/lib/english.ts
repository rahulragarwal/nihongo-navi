// Search in English: "station" → 駅, "where is the rail station" → 駅はどこですか.
// Uses public/data/en/<letter>.json (scripts/build-english.mjs), fully offline.
import { toHiragana } from 'wanakana'

export type EnMatch = { jp: string; reading: string; score: number }
export type EnWord = { en: string; matches: EnMatch[] }
export type EnResult = { sentence?: { jp: string; en: string; parts: string[] }; words: EnWord[] }

const cache = new Map<string, Promise<Record<string, [string, string, number][]>>>()
function shard(c: string) {
  const key = /^[a-z]$/.test(c) ? c : '_'
  let p = cache.get(key)
  if (!p) {
    p = fetch(`${import.meta.env.BASE_URL}data/en/${key}.json`).then((r) => (r.ok ? r.json() : {})).catch(() => ({}))
    cache.set(key, p)
  }
  return p
}

/** Japanese for one English word or short phrase, best first. */
export async function enLookup(phrase: string): Promise<EnMatch[]> {
  const p = phrase.toLowerCase().trim().replace(/^(to|a|an|the|my|your|some) /, '')
  if (!p) return []
  const list = (await shard(p[0]))[p] ?? []
  return list.map(([jp, reading, score]) => ({ jp, reading, score }))
}

// Everyday words people type that the dictionary glosses differently.
const SAME: Record<string, string> = {
  rail: 'railway', train: 'train', loo: 'toilet', restroom: 'toilet', bathroom: 'toilet', washroom: 'toilet',
  metro: 'subway', underground: 'subway', cash: 'money', atm: 'atm', wifi: 'wi-fi', hi: 'hello', thanks: 'thank you',
}

/** Japanese for a noun phrase: the whole phrase, then its last two words, then its last word. */
async function nounFor(phrase: string): Promise<EnMatch | undefined> {
  const words = phrase.toLowerCase().replace(/^(the|a|an|my|your|some|this|that) /, '').split(/\s+/).filter(Boolean).map((w) => SAME[w] ?? w)
  for (let k = 0; k < words.length; k++) {
    const m = (await enLookup(words.slice(k).join(' ')))[0]
    if (m) return m
  }
  return undefined
}

// Simple sentence patterns travellers and beginners type. {X} is a noun phrase.
const PATTERNS: [RegExp, (x: string) => string, string][] = [
  [/^where(?: is| are|'s) (.+)$/, (x) => `${x}はどこですか`, 'Where is …?'],
  [/^how much(?: is| are|'s) (.+)$/, (x) => `${x}はいくらですか`, 'How much is …?'],
  [/^what(?: is|'s) (.+)$/, (x) => `${x}は何ですか`, 'What is …?'],
  [/^(?:do you have|is there|are there) (.+)$/, (x) => `${x}はありますか`, 'Do you have …?'],
  [/^(?:i(?:'d| would) like|i want|can i have|could i have|may i have) (.+)$/, (x) => `${x}をください`, 'I would like …'],
  [/^(.+) please$/, (x) => `${x}をお願いします`, '… please'],
  [/^please (?:give me )?(.+)$/, (x) => `${x}をください`, 'Please give me …'],
  [/^i (?:like|love) (.+)$/, (x) => `${x}が好きです`, 'I like …'],
  [/^i(?: am|'m) (?:a |an )?(.+)$/, (x) => `私は${x}です`, 'I am …'],
  [/^this is (?:a |an |my )?(.+)$/, (x) => `これは${x}です`, 'This is …'],
  [/^i don't understand$/, () => 'わかりません', "I don't understand"],
]

const STOP = new Set(['is', 'are', 'am', 'the', 'a', 'an', 'to', 'of', 'please', 'i', 'my', 'you', 'your', 'it', 'and', 'do', 'does', 'be', 'in', 'on', 'at', 'for', "i'm", "it's", 'there'])

/** Translate a short English request with a pattern, and look up each content word. */
export async function searchEnglish(input: string): Promise<EnResult> {
  const text = input.toLowerCase().replace(/[?.!,]/g, ' ').replace(/\s+/g, ' ').trim()
  const res: EnResult = { words: [] }

  for (const [re, make, en] of PATTERNS) {
    const m = text.match(re)
    if (!m) continue
    if (!m[1]) { res.sentence = { jp: make(''), en, parts: [] }; break }
    const noun = await nounFor(m[1])
    if (noun) res.sentence = { jp: make(noun.jp), en: en.replace('…', m[1]), parts: [noun.jp] }
    break
  }

  // Whole input first (e.g. "thank you"), then each content word.
  const whole = await enLookup(text)
  if (whole.length) res.words.push({ en: text, matches: whole.slice(0, 4) })
  if (text.includes(' ')) {
    const seen = new Set<string>()
    for (const w of text.split(' ')) {
      if (STOP.has(w) || seen.has(w)) continue
      seen.add(w)
      const matches = await enLookup(SAME[w] ?? w)
      if (matches.length) res.words.push({ en: w, matches: matches.slice(0, 4) })
    }
  }
  return res
}

/**
 * Looks like English rather than romaji: some word has letters romaji can't turn into kana
 * ("is", "where", "station"), apart from a final n.
 */
export function looksEnglish(input: string): boolean {
  const words = input.toLowerCase().replace(/[^a-z' ]/g, ' ').split(/\s+/).filter(Boolean)
  if (!words.length) return false
  return words.some((w) => /[a-z]/.test(toHiragana(w.replace(/n$/, ''), { IMEMode: false }).replace(/[a-z]$/, '')) || /'|^(the|is|what|where|how|i|my|please)$/.test(w))
}
