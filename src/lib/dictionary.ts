// Offline dictionary: static JSON built by `npm run build:data` (scripts/build-data.mjs)
// and served from public/data/. Everything is fetched lazily and cached in memory.
import type { Sentence } from '../data/samples'

export type DictSense = { gloss: string[]; pos: string[]; misc: string[]; xref?: string[] }

export type DictEntry = {
  id: string
  /** Writings, most common first (may be empty). */
  kanji: string[]
  /** Readings, hiragana or katakana as in JMdict. */
  kana: string[]
  /** JMdict 'uk' tag on the first sense. */
  usuallyKana: boolean
  /** Short label for the first sense, e.g. 'verb (ichidan)', 'noun', 'い-adjective', 'expression'. */
  pos: string
  /** Up to 5 senses, up to 6 glosses each; pos/misc as readable English labels. */
  senses: DictSense[]
  /** 1–5, 5 = very common. */
  common: number
  /** 0 = everyday talk … 100 = official / written. */
  register: number
  /** Pitch accent number(s) for the first reading (kanjium). */
  accent?: number[]
  /** Tatoeba sentence ids (see getSentences). */
  sentences: string[]
}

/** A Tatoeba example. `id` is the Tatoeba sentence id (https://tatoeba.org/en/sentences/show/<id>). */
export type DictSentence = Sentence & {
  id: string
  enText: string
  /** 'tatoeba' for sentences from Tatoeba (CC BY 2.0 FR: show a credit link). */
  src?: 'tatoeba'
  /** Tatoeba username of the Japanese sentence's author. */
  by?: string
  /** Tatoeba id and author of the English translation. */
  enId?: string
  enBy?: string
}

/** Link to a sentence on Tatoeba, for the CC BY credit. */
export const tatoebaUrl = (id: string) => `https://tatoeba.org/en/sentences/show/${encodeURIComponent(id)}`

export type KanjiData = {
  k: string
  meaning: string[]
  /** On readings in katakana, as given by KANJIDIC. */
  on: string[]
  /** Kun readings, '.' marks okurigana (た.べる). */
  kun: string[]
  strokes: number
  jlpt: 5 | 4
  grade?: number
  /** Newspaper frequency rank (1 = most frequent). */
  freq?: number
  /** KanjiVG stroke path `d` values in stroke order (109×109 viewBox). */
  paths: string[]
  /** Up to 3 very common words that use this kanji. */
  words: { w: string; r: string; en: string }[]
}

const BASE = `${import.meta.env.BASE_URL}data/`

/** words/index.json: how the data is split (see scripts/build-data.mjs). */
type DataLayout = {
  v: number
  sentenceShards: number
  /** forms/<first char % formShards>.json; 0 = one forms.json (older data). */
  formShards: number
  /** First-kana hex → for parts 1, 2… of words/<hex>-<n>.json, the first key in it minus its first kana. */
  split: Record<string, string[]>
}
/** Data built before index.json existed: one file per first kana, forms.json, 64 sentence shards. */
const OLD_LAYOUT: DataLayout = { v: 1, sentenceShards: 64, formShards: 0, split: {} }

const cache = new Map<string, Promise<unknown>>()

/** Fetch a JSON file once; a missing or broken file resolves to `fallback`. */
function getJson<T>(path: string, fallback: T): Promise<T> {
  let p = cache.get(path) as Promise<T> | undefined
  if (!p) {
    p = fetch(BASE + path)
      .then((r) => (r.ok ? (r.json() as Promise<T>) : fallback))
      .catch(() => fallback)
    cache.set(path, p)
  }
  return p
}

const layout = (): Promise<DataLayout> =>
  getJson<DataLayout | null>('words/index.json', null).then((l) => (l && l.v >= 2 ? l : OLD_LAYOUT))

/** The words files that can hold readings starting with `prefix` (hiragana); exact keys live in one file. */
async function wordFiles(prefix: string): Promise<string[]> {
  const hex = prefix.codePointAt(0)!.toString(16)
  const starts = (await layout()).split[hex]
  if (!starts) return [`words/${hex}.json`]
  const rest = prefix.slice(1)
  // part n holds keys whose rest is in [starts[n-1], starts[n]); plain string comparison, as in the build
  let first = 0
  while (first < starts.length && starts[first] <= rest) first++
  let last = first
  while (last < starts.length && starts[last].startsWith(rest)) last++
  return Array.from({ length: last - first + 1 }, (_, i) => `words/${hex}-${first + i}.json`)
}

/** Kanji writing → hiragana key (only the shard for the writing's first character is fetched). */
async function formKey(text: string): Promise<string | undefined> {
  const l = await layout()
  const file = l.formShards ? `forms/${text.codePointAt(0)! % l.formShards}.json` : 'forms.json'
  return (await getJson<Record<string, string>>(file, {}))[text]
}

/** Katakana → hiragana (ー and other characters unchanged). Keys of the word index use this. */
export function toEntryKey(kana: string): string {
  let out = ''
  for (const ch of kana.trim()) {
    const c = ch.codePointAt(0)!
    out += c >= 0x30a1 && c <= 0x30f6 ? String.fromCodePoint(c - 0x60) : ch
  }
  return out
}

const KANJI = /[㐀-鿿豈-﫿々〆]/

/** Every key of the word index starts with a hiragana; anything else (ー, 「, a, 1) has no file to fetch. */
function hasShard(key: string): boolean {
  const c = key.codePointAt(0) ?? 0
  return c >= 0x3041 && c <= 0x3096
}

/** Entries whose reading is exactly `hiragana` (katakana is accepted too), most common first. */
export async function lookup(hiragana: string): Promise<DictEntry[]> {
  const key = toEntryKey(hiragana)
  if (!hasShard(key)) return []
  const shard = await getJson<Record<string, DictEntry[]>>((await wordFiles(key))[0], {})
  return shard[key] ?? []
}

/** Look up a written form: kanji writings go through forms.json, kana goes straight to lookup. */
export async function lookupForm(text: string): Promise<DictEntry[]> {
  const t = text.trim()
  if (!t) return []
  if (!KANJI.test(t)) return lookup(t)
  const key = await formKey(t)
  if (!key) return []
  const all = await lookup(key)
  const exact = all.filter((e) => e.kanji.includes(t))
  return exact.length ? exact : all
}

/** Words written with kanji that start with `prefix` (食 → 食べる, 食事…), most common first. */
export async function formsStartingWith(prefix: string, max = 6): Promise<DictEntry[]> {
  const t = prefix.trim()
  if (!t || !KANJI.test(t)) return []
  const l = await layout()
  const forms = await getJson<Record<string, string>>(l.formShards ? `forms/${t.codePointAt(0)! % l.formShards}.json` : 'forms.json', {})
  const keys = Object.keys(forms).filter((k) => k.startsWith(t)).sort((a, b) => a.length - b.length).slice(0, 40)
  const found = new Map<string, DictEntry>()
  for (const k of keys) {
    for (const e of await lookupForm(k)) if (e.kanji.includes(k)) found.set(e.id, e)
  }
  return [...found.values()].sort((a, b) => b.common - a.common || a.kanji[0].length - b.kanji[0].length).slice(0, max)
}

/** Sentences by Tatoeba id, in the order asked for; unknown ids are skipped. */
export async function getSentences(ids: string[]): Promise<DictSentence[]> {
  const n = (await layout()).sentenceShards
  const shards = await Promise.all(
    ids.map((id) => getJson<Record<string, DictSentence>>(`sentences/${Number(id) % n}.json`, {})),
  )
  const out: DictSentence[] = []
  ids.forEach((id, i) => {
    const s = shards[i][id]
    if (s) out.push(s)
  })
  return out
}

/** JLPT N5 + N4 kanji, N5 first, then by frequency. */
export async function loadKanji(): Promise<KanjiData[]> {
  return getJson<KanjiData[]>('kanji.json', [])
}

/** Entries whose reading starts with `prefix` (hiragana), as [reading, entries] pairs. */
export async function entriesStartingWith(prefix: string): Promise<[string, DictEntry[]][]> {
  const key = toEntryKey(prefix)
  if (!hasShard(key)) return []
  const files = await wordFiles(key)
  const shards = await Promise.all(files.map((f) => getJson<Record<string, DictEntry[]>>(f, {})))
  return shards.flatMap((shard) => Object.entries(shard).filter(([k]) => k.startsWith(key)))
}
