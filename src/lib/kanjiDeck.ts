import { KANJI, storyFor, type Kanji } from '../data/kanji'

export type KanjiLevel = 'starter' | 'n5' | 'n4' | 'n3' | 'n2' | 'n1'
export const KANJI_LEVELS: KanjiLevel[] = ['starter', 'n5', 'n4', 'n3', 'n2', 'n1']

type Raw = { k: string; meaning: string[]; on: string[]; kun: string[]; strokes: number; jlpt: number; words: Kanji['words']; paths?: string[] }

const BASE = `${import.meta.env.BASE_URL}data/`
const files = new Map<string, Promise<unknown>>()

/** Fetch a data file once; missing/broken files resolve to `fallback`. */
function getJson<T>(name: string, fallback: T): Promise<T> {
  let p = files.get(name) as Promise<T> | undefined
  if (!p) {
    p = fetch(BASE + name).then((r) => (r.ok ? (r.json() as Promise<T>) : fallback)).catch(() => fallback)
    files.set(name, p)
  }
  return p
}

const toKanji = (x: Raw): Kanji => {
  const s = storyFor(x.k)
  return {
    k: x.k, meaning: x.meaning.slice(0, 3).join(', '), on: x.on.join('・'), kun: x.kun.slice(0, 4).join('・'),
    strokes: x.strokes, jlpt: x.jlpt, paths: x.paths, words: x.words?.length ? x.words : s?.words ?? [],
    parts: s?.parts, kind: s?.kind, story: s?.story,
  }
}

/** kanji.json = N5 + N4; kanji-n3/n2/n1.json are separate files, loaded only when asked for. */
const fileFor = (n: number) => (n >= 4 ? 'kanji.json' : `kanji-n${n}.json`)
const parsed = new Map<string, Promise<Kanji[]>>()
function loadFile(name: string): Promise<Kanji[]> {
  let p = parsed.get(name)
  if (!p) { p = getJson<Raw[]>(name, []).then((raw) => raw.map(toKanji)); parsed.set(name, p) }
  return p
}

export async function loadKanjiLevel(level: KanjiLevel): Promise<Kanji[]> {
  if (level === 'starter') {
    // Starter set: our story kanji, with stroke paths added when the data file has them.
    const data = await loadFile('kanji.json')
    return KANJI.map((k) => ({ ...k, paths: data.find((d) => d.k === k.k)?.paths }))
  }
  const n = Number(level[1])
  return (await loadFile(fileFor(n))).filter((k) => k.jlpt === n)
}

export const levelLabel = (l: KanjiLevel) => (l === 'starter' ? 'Starter' : l.toUpperCase())

// ---------------------------------------------------------------- explorer data

/** [kanji, jlpt 5…1, meaning, on, kun, strokes] for every JLPT kanji. */
export type KanjiIndexRow = [string, number, string, string, string, number]

/** Light list of every JLPT kanji (N5 first). Falls back to kanji.json if the index is missing. */
export async function loadKanjiIndex(): Promise<KanjiIndexRow[]> {
  const rows = await getJson<KanjiIndexRow[]>('kanji-index.json', [])
  if (rows.length) return rows
  return (await loadFile('kanji.json')).map((k) => [k.k, k.jlpt ?? 5, k.meaning, k.on, k.kun, k.strokes])
}

/** Full data (paths, words, story) for one kanji, from whichever level file has it. */
export async function loadKanjiChar(ch: string): Promise<Kanji | undefined> {
  const row = (await loadKanjiIndex()).find((r) => r[0] === ch)
  const found = row ? (await loadFile(fileFor(row[1]))).find((k) => k.k === ch) : undefined
  return found ?? storyFor(ch)
}

/** Full data for many kanji at once (e.g. a leech deck), loading only the level files needed. */
export async function loadKanjiChars(chars: string[]): Promise<Kanji[]> {
  const index = new Map((await loadKanjiIndex()).map((r) => [r[0], r[1]]))
  const need = new Set(chars.map((c) => fileFor(index.get(c) ?? 5)))
  const all = (await Promise.all([...need].map(loadFile))).flat()
  const by = new Map(all.map((k) => [k.k, k]))
  return chars.map((c) => by.get(c) ?? storyFor(c)).filter((k): k is Kanji => !!k)
}

/** Radicals as [key, display form, strokes]; kanji → space-separated component keys (KRADFILE). */
export type KanjiParts = { radicals: [string, string, number][]; kanji: Record<string, string> }

export function loadKanjiParts(): Promise<KanjiParts> {
  return getJson<KanjiParts>('kanji-parts.json', { radicals: [], kanji: {} })
}

/** A word that uses a kanji: [writing, reading, gloss, commonness 1–5]. */
export type KanjiWord = [string, string, string, number]

const WORD_SHARDS = 32

/** Up to 30 dictionary words written with this kanji, most common first. */
export async function loadKanjiWords(ch: string): Promise<KanjiWord[]> {
  const shard = await getJson<Record<string, KanjiWord[]>>(`kanji-words/${ch.codePointAt(0)! % WORD_SHARDS}.json`, {})
  if (shard[ch]) return shard[ch]
  // Fallback for older data: scan forms.json (no glosses there), shortest words first.
  const forms = await getJson<Record<string, string>>('forms.json', {})
  return Object.entries(forms)
    .filter(([w]) => w.includes(ch))
    .sort((a, b) => a[0].length - b[0].length)
    .slice(0, 30)
    .map(([w, r]) => [w, r, '', 0])
}

// ---------------------------------------------------------------- N5 vocabulary deck

/** One vocabulary card: written form (kanji or kana), kana reading, English meaning. */
export type VocabWord = { jp: string; kana: string; en: string }

const str = (v: unknown): string => (typeof v === 'string' ? v : Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, 3).join(', ') : '')

/**
 * public/data/vocab-n5.json, loaded on first use. Accepts an array (or { words: [...] }) of objects
 * with kana/reading, kanji/jp/word and en/meaning (string or list). Missing file → empty deck.
 */
export async function loadVocab(level: 'n5' = 'n5'): Promise<VocabWord[]> {
  const raw = await getJson<unknown>(`vocab-${level}.json`, [])
  const list = Array.isArray(raw) ? raw : raw && typeof raw === 'object' && Array.isArray((raw as { words?: unknown }).words) ? (raw as { words: unknown[] }).words : []
  const seen = new Set<string>()
  const out: VocabWord[] = []
  for (const x of list) {
    if (!x || typeof x !== 'object') continue
    const o = x as Record<string, unknown>
    const kana = str(o.kana ?? o.reading ?? o.r)
    // uk = usually written in kana: show the kana form on the card.
    const jp = (o.uk === true ? kana : '') || str(o.kanji ?? o.jp ?? o.word ?? o.w) || kana
    const en = str(o.en ?? o.meaning ?? o.meanings ?? o.gloss)
    if (!jp || !en || seen.has(jp)) continue
    seen.add(jp)
    out.push({ jp, kana: kana || jp, en })
  }
  return out
}
