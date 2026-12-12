// The sentence bank: a large set of checked example sentences built by `npm run build:bank`
// (scripts/build-bank.mjs) and served from public/bank/. Only the small files for the word
// being viewed are fetched. Sources and licences: src/data/credits.ts.
import type { Seg } from '../data/samples'
import type { DictSentence } from './dictionary'

export type BankSource = 'tatoeba' | 'kftt' | 'aozora' | 'commonvoice'

/** A bank sentence: a DictSentence (so SentenceCard can show it) plus where it came from. */
export type BankSentence = Omit<DictSentence, 'src'> & {
  src?: 'tatoeba'
  /** Number of the sentence in the bank. */
  n: number
  source: BankSource
  /** Estimated JLPT level, 5 (N5, easiest) to 1 (N1). */
  lv: number
  /** True when the source has no English translation. */
  noEn: boolean
  /** Tatoeba sentence id, KFTT line number or Aozora work id. */
  ref?: string
  /** Aozora: title and author of the work. */
  work?: { title: string; author: string }
}

export type BankMeta = {
  v: number
  built: string
  layout: { s: number; per: number; w: number; x: number; perLevel: number }
  sentences: number
  accepted: number
  bySource: Record<string, number>
  byLevel: Record<string, number>
  noEnglish: number
  coverage: Record<string, { entries: number; with1: number; with5: number; with20: number }>
}

/** Stored record (short keys keep the files small). */
type Rec = { g: Seg[]; c: 't' | 'k' | 'a' | 'c'; l: number; e?: string; p?: 1; r?: string; by?: string; ei?: string; eb?: string }
/** Per entry: how many bank sentences use it, then the stored ones by level (N5 first). */
type WordIndex = [number, number[], number[], number[], number[], number[]]

const BASE = `${import.meta.env.BASE_URL}bank/`
const SOURCE: Record<Rec['c'], BankSource> = { t: 'tatoeba', k: 'kftt', a: 'aozora', c: 'commonvoice' }

const cache = new Map<string, Promise<unknown>>()
function getJson<T>(path: string, fallback: T): Promise<T> {
  let p = cache.get(path) as Promise<T> | undefined
  if (!p) {
    p = fetch(BASE + path).then((r) => (r.ok ? (r.json() as Promise<T>) : fallback)).catch(() => fallback)
    cache.set(path, p)
  }
  return p
}

/** Counts and layout of the bank; null when the bank has not been built. */
export const bankMeta = (): Promise<BankMeta | null> => getJson<BankMeta | null>('meta.json', null)

const works = () => getJson<Record<string, [string, string]>>('works.json', {})

async function load(nums: number[]): Promise<BankSentence[]> {
  const meta = await bankMeta()
  if (!meta || !nums.length) return []
  const shards = await Promise.all(nums.map((n) => getJson<Record<string, Rec>>(`s/${Math.floor(n / meta.layout.per)}.json`, {})))
  const needWorks = nums.some((n, i) => shards[i][n]?.c === 'a')
  const w = needWorks ? await works() : {}
  const out: BankSentence[] = []
  nums.forEach((n, i) => {
    const r = shards[i][n]
    if (!r) return
    const en = r.e ?? ''
    const s: BankSentence = {
      n, id: r.c === 't' && r.r ? r.r : `b${n}`, segs: r.g, en: en ? [en] : [], enText: en,
      scenes: r.p ? ['office', 'school'] : ['friends', 'family'], spokenScenes: ['friends', 'family'], shuffle: false,
      source: SOURCE[r.c], lv: r.l, noEn: !en, ref: r.r,
    }
    if (r.c === 't') s.src = 'tatoeba'
    if (r.by) s.by = r.by
    if (r.ei) s.enId = r.ei
    if (r.eb) s.enBy = r.eb
    if (r.c === 'a' && r.r && w[r.r]) s.work = { title: w[r.r][0], author: w[r.r][1] }
    out.push(s)
  })
  return out
}

async function indexOf(entryId: string): Promise<WordIndex | null> {
  const meta = await bankMeta()
  if (!meta || !/^\d+$/.test(entryId)) return null
  const shard = await getJson<Record<string, WordIndex>>(`w/${Number(entryId) % meta.layout.w}.json`, {})
  return shard[entryId] ?? null
}

/** Stored sentence numbers for an entry, easiest first; `level` (5..1) keeps one level only. */
async function numsFor(entryId: string, level?: number): Promise<number[]> {
  const idx = await indexOf(entryId)
  if (!idx) return []
  const byLevel = [idx[1], idx[2], idx[3], idx[4], idx[5]]
  return level ? byLevel[5 - level] ?? [] : byLevel.flat()
}

/** A page of bank sentences that use this dictionary entry, easiest and shortest first. */
export async function bankFor(entryId: string, offset: number, n: number, level?: number): Promise<BankSentence[]> {
  return load((await numsFor(entryId, level)).slice(offset, offset + n))
}

/** How many bank sentences can be shown for this entry (optionally at one level). */
export async function bankCount(entryId: string, level?: number): Promise<number> {
  return (await numsFor(entryId, level)).length
}

/** Stored sentences per level for an entry: index 0 = N5 … 4 = N1. */
export async function bankLevels(entryId: string): Promise<number[]> {
  const idx = await indexOf(entryId)
  return idx ? [idx[1].length, idx[2].length, idx[3].length, idx[4].length, idx[5].length] : [0, 0, 0, 0, 0]
}

/** A common way the word is used (学校に行く), how many bank sentences use it that way, and one of them. */
export type BankUsage = { pattern: string; count: number; example: BankSentence | null }

/** How this entry is usually used: its commonest word + particle + word patterns, most frequent first. */
export async function bankUsage(entryId: string): Promise<BankUsage[]> {
  const meta = await bankMeta()
  if (!meta || !/^\d+$/.test(entryId)) return []
  const rows = (await getJson<Record<string, [string, number, number][]>>(`u/${Number(entryId) % meta.layout.w}.json`, {}))[entryId] ?? []
  const examples = await load(rows.map((r) => r[2]))
  return rows.map(([pattern, count, n]) => ({ pattern, count, example: examples.find((e) => e.n === n) ?? null }))
}

/** The sentence without spaces and punctuation, as the bank compares it. */
const norm = (s: string) => s.normalize('NFKC').replace(/[\s、。！？!?「」『』…（）().,・〜~]/g, '')
function hash(s: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) }
  return h >>> 0
}

/** The bank's own record of exactly this sentence (punctuation aside), or null. */
export async function bankExact(text: string): Promise<BankSentence | null> {
  const meta = await bankMeta()
  const key = norm(text)
  if (!meta || key.length < 3) return null
  const h = hash(key)
  const hit = (await getJson<Record<string, number | number[]>>(`x/${h % meta.layout.x}.json`, {}))[h.toString(36)]
  if (hit === undefined) return null
  // two sentences can share a hash: the text decides
  for (const s of await load(([] as number[]).concat(hit))) if (norm(s.segs.map((g) => g.jp).join('')) === key) return s
  return null
}
