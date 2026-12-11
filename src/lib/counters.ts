// Numbers with counters, read the way Japanese says them: 三冊 (さんさつ), 三本 (さんぼん),
// 一人 (ひとり), 二日 (ふつか), 八百 (はっぴゃく), 10分 (じゅっぷん). Works from kanji, digits,
// kana or romaji, and gives a short English gloss ("3 (books)").
import type { DictEntry } from './dictionary'
import { numberToJapanese } from './numbers'

/** How the sound of the number's last part changes before the counter. */
type Sound =
  | 'none' // 枚, 台, 円: no change
  | 'h-b' // 本, 杯, 匹: いっぽん, さんぼん, ろっぽん
  | 'h-p' // 分: いっぷん, さんぷん, よんぷん
  | 'k' // 個, 回, か月: いっこ, ろっこ, はっこ, じゅっこ
  | 'k-g' // 階: いっかい, さんがい
  | 's' // 冊, 歳: いっさつ, はっさつ, じゅっさつ

type Counter = {
  k: string
  r: string
  sound: Sound
  /** Readings of 4, 7, 9 when they differ from よん, なな, きゅう. */
  four?: string
  seven?: string
  nine?: string
  /** Whole readings for particular numbers (一人 ひとり, 二日 ふつか). */
  special?: Record<number, string>
  /** Other accepted spellings of the same thing (じっぷん). */
  alt?: Record<number, string[]>
  max?: number
  en: (n: number) => string
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const ord = (n: number) => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')
const pl = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

const DAYS: Record<number, string> = {
  1: 'ついたち', 2: 'ふつか', 3: 'みっか', 4: 'よっか', 5: 'いつか', 6: 'むいか', 7: 'なのか', 8: 'ようか', 9: 'ここのか', 10: 'とおか',
  14: 'じゅうよっか', 20: 'はつか', 24: 'にじゅうよっか',
}
const NATIVE: Record<number, string> = { 1: 'ひとつ', 2: 'ふたつ', 3: 'みっつ', 4: 'よっつ', 5: 'いつつ', 6: 'むっつ', 7: 'ななつ', 8: 'やっつ', 9: 'ここのつ', 10: 'とお' }

export const COUNTERS: Counter[] = [
  { k: '人', r: 'にん', sound: 'none', four: 'よ', special: { 1: 'ひとり', 2: 'ふたり' }, alt: { 7: ['しちにん'] }, en: (n) => pl(n, 'person', 'people') },
  { k: '本', r: 'ほん', sound: 'h-b', en: (n) => `${n} (long thin things: bottles, pens)` },
  { k: '枚', r: 'まい', sound: 'none', en: (n) => `${n} (flat things: paper, tickets, shirts)` },
  { k: '冊', r: 'さつ', sound: 's', en: (n) => `${n} (books)` },
  { k: '個', r: 'こ', sound: 'k', en: (n) => `${n} (small things)` },
  { k: 'つ', r: '', sound: 'none', special: NATIVE, max: 10, en: (n) => `${n} (things)` },
  { k: '匹', r: 'ひき', sound: 'h-b', en: (n) => `${n} (small animals)` },
  { k: '台', r: 'だい', sound: 'none', en: (n) => `${n} (machines, cars)` },
  { k: '回', r: 'かい', sound: 'k', en: (n) => pl(n, 'time', 'times') },
  { k: '階', r: 'かい', sound: 'k-g', en: (n) => `${ord(n)} floor` },
  { k: '歳', r: 'さい', sound: 's', special: { 20: 'はたち' }, alt: { 20: ['にじゅっさい', 'にじゅうさい'] }, en: (n) => `${n} years old` },
  { k: '才', r: 'さい', sound: 's', special: { 20: 'はたち' }, en: (n) => `${n} years old` },
  { k: '時間', r: 'じかん', sound: 'none', four: 'よ', nine: 'く', alt: { 7: ['しちじかん'] }, en: (n) => pl(n, 'hour', 'hours') },
  { k: '時', r: 'じ', sound: 'none', four: 'よ', seven: 'しち', nine: 'く', max: 24, en: (n) => `${n} o'clock` },
  { k: '分', r: 'ふん', sound: 'h-p', alt: { 10: ['じっぷん'] }, en: (n) => pl(n, 'minute', 'minutes') },
  { k: '日', r: 'にち', sound: 'none', seven: 'しち', nine: 'く', special: DAYS, max: 31, en: (n) => `${pl(n, 'day', 'days')} / the ${ord(n)}` },
  { k: '月', r: 'がつ', sound: 'none', four: 'し', seven: 'しち', nine: 'く', max: 12, en: (n) => MONTHS[n - 1] ?? `month ${n}` },
  { k: 'か月', r: 'かげつ', sound: 'k', en: (n) => pl(n, 'month', 'months') },
  { k: 'ヶ月', r: 'かげつ', sound: 'k', en: (n) => pl(n, 'month', 'months') },
  { k: '週間', r: 'しゅうかん', sound: 's', en: (n) => pl(n, 'week', 'weeks') },
  { k: '年', r: 'ねん', sound: 'none', four: 'よ', alt: { 7: ['しちねん'] }, en: (n) => `the year ${n} / ${pl(n, 'year', 'years')}` },
  { k: '円', r: 'えん', sound: 'none', four: 'よ', en: (n) => `${n.toLocaleString('en')} yen` },
  { k: '杯', r: 'はい', sound: 'h-b', en: (n) => `${n} (cups, glasses, bowls)` },
  { k: '番', r: 'ばん', sound: 'none', en: (n) => `number ${n}` },
]
// Longest first, so 時間 wins over 時.
const BY_KANJI = [...COUNTERS].sort((a, b) => b.k.length - a.k.length)

const H_P: Record<string, string> = { は: 'ぱ', ひ: 'ぴ', ふ: 'ぷ', へ: 'ぺ', ほ: 'ぽ' }
const H_B: Record<string, string> = { は: 'ば', ひ: 'び', ふ: 'ぶ', へ: 'べ', ほ: 'ぼ' }
const K_G: Record<string, string> = { か: 'が', き: 'ぎ', く: 'ぐ', け: 'げ', こ: 'ご' }

/** Join the number's reading and the counter with the usual sound changes. */
function join(num: string, c: Counter): string {
  const r = c.r
  const geminate = (): string | null => {
    for (const end of ['いち', 'はち', 'じゅう', 'ろく', 'ひゃく', 'びゃく', 'ぴゃく']) {
      if (!num.endsWith(end)) continue
      // ろく and ひゃく only double before k- and h- sounds (ろっぽん, but ろくさつ)
      if (/く$/.test(end) && c.sound === 's') return null
      return num.slice(0, -end.length) + end.replace(/(ち|じゅう|く)$/, (m) => (m === 'じゅう' ? 'じゅっ' : 'っ'))
    }
    return null
  }
  const g = c.sound === 'none' ? null : geminate()
  const first = r[0]
  if (c.sound === 'h-b' || c.sound === 'h-p') {
    if (g) return g + H_P[first] + r.slice(1)
    if (/(さん|なん|せん|まん)$/.test(num) && c.sound === 'h-b') return num + H_B[first] + r.slice(1)
    if (/ん$/.test(num) && c.sound === 'h-p') return num + H_P[first] + r.slice(1)
    return num + r
  }
  if (c.sound === 'k' || c.sound === 'k-g') {
    if (g) return g + r
    if (c.sound === 'k-g' && /(さん|なん)$/.test(num)) return num + K_G[first] + r.slice(1)
    return num + r
  }
  if (c.sound === 's') return (g ?? num) + r
  return num + r
}

const DIGIT = ['', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう']

/** Reading of n with counter c, e.g. (3, 本) → さんぼん. */
export function countReading(n: number | '?', c: Counter): string | null {
  if (n === '?') {
    if (c.k === 'つ') return 'いくつ'
    return join('なん', c)
  }
  if (c.max && n > c.max) return null
  if (c.special?.[n]) return c.special[n]
  if (c.k === 'つ') return null
  const base = numberToJapanese(n)?.reading
  if (!base) return null
  // 4, 7, 9 in the last place can change (よじ, しちじ, くじ)
  const d = n % 10
  let num = base
  if (d && n % 100 !== 0) {
    const swap = d === 4 ? c.four : d === 7 ? c.seven : d === 9 ? c.nine : undefined
    if (swap) num = base.slice(0, -DIGIT[d].length) + swap
  }
  // 14日 じゅうよっか, 24日 にじゅうよっか are in DAYS; other days use にち
  return join(num, c)
}

const KANJI_DIGIT: Record<string, number> = { 〇: 0, 零: 0, 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 }
const KANJI_UNIT: Record<string, number> = { 十: 10, 百: 100, 千: 1000 }

/** 三百五十 → 350, ２０２４ → 2024, 二〇二四 → 2024. */
export function parseKanjiNumber(s: string): number | null {
  const t = s.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
  if (/^[0-9]+$/.test(t)) return Number(t)
  if (!/^[〇零一二三四五六七八九十百千万]+$/.test(t)) return null
  if (/^[〇零一二三四五六七八九]{2,}$/.test(t)) return Number([...t].map((c) => KANJI_DIGIT[c]).join(''))
  let total = 0, section = 0, digit = -1
  for (const ch of t) {
    if (ch in KANJI_DIGIT) digit = KANJI_DIGIT[ch]
    else if (ch in KANJI_UNIT) { section += (digit < 0 ? 1 : digit) * KANJI_UNIT[ch]; digit = -1 }
    else if (ch === '万') { total += (section + (digit < 0 ? 0 : digit) || 1) * 10000; section = 0; digit = -1 }
  }
  return total + section + (digit < 0 ? 0 : digit)
}

/** Kanji numerals for n (under 10,000), digits above that. */
function kanjiOf(n: number): string {
  return n < 100000 ? numberToJapanese(n)?.kanji ?? String(n) : String(n)
}

export type Counted = { value: number | '?'; counter?: Counter; jp: string; reading: string; en: string }

function make(value: number | '?', c: Counter | undefined, jp: string, reading: string): Counted {
  const en = value === '?'
    ? c ? (c.k === '時' ? 'what time' : c.k === '月' ? 'which month' : c.k === '日' ? 'which day / how many days' : `how many (${c.en(2).replace(/^2 ?/, '').replace(/^\(|\)$/g, '')})`) : 'how many'
    : c ? c.en(value) : value.toLocaleString('en')
  return { value, counter: c, jp, reading, en }
}

let kanaIndex: Map<string, Counted> | null = null
/** Every reading we know → its number (built once, about 15,000 entries). */
function index(): Map<string, Counted> {
  if (kanaIndex) return kanaIndex
  const m = new Map<string, Counted>()
  const put = (r: string | null, v: number | '?', c?: Counter) => {
    if (!r || m.has(r)) return
    const jp = v === '?' ? (c?.k === 'つ' ? 'いくつ' : '何' + (c?.k ?? '')) : kanjiOf(v) + (c?.k === 'つ' ? 'つ' : c?.k ?? '')
    m.set(r, make(v, c, c?.k === 'ヶ月' ? jp.replace('ヶ月', 'か月') : jp, r))
  }
  const nums: number[] = []
  for (let n = 1; n <= 100; n++) nums.push(n)
  for (let n = 110; n <= 1000; n += 10) nums.push(n)
  for (let n = 1500; n <= 10000; n += 500) nums.push(n)
  for (let n = 20000; n <= 100000; n += 10000) nums.push(n)
  for (const c of COUNTERS) {
    if (c.k === 'ヶ月' || c.k === '才') continue
    for (const n of nums) {
      put(countReading(n, c), n, c)
      for (const a of c.alt?.[n] ?? []) put(a, n, c)
    }
    put(countReading('?', c), '?', c)
  }
  // 一日 is also いちにち ("one day"); ついたち is the 1st
  put('いちにち', 1, COUNTERS.find((c) => c.k === '日'))
  // Bare numbers from 11 up (small ones are ordinary dictionary words)
  for (let n = 11; n <= 9999; n++) put(numberToJapanese(n)!.reading, n)
  for (let n = 10000; n <= 100000; n += 1000) put(numberToJapanese(n)!.reading, n)
  put('ひゃく', 100)
  put('せん', 1000)
  put('いちまん', 10000)
  kanaIndex = m
  return m
}

/**
 * Read a number, with or without a counter: 三冊, 3冊, さんさつ, ３００, はっぴゃく, 何人.
 * Returns null for anything else (and for bare kana 1–10, which are ordinary words: に, さん…).
 */
export function parseCounted(text: string): Counted | null {
  const t = text.trim()
  if (!t) return null
  // Kanji or digits, then an optional counter
  const m = t.match(/^([0-9０-９]+|[〇零一二三四五六七八九十百千万]+|何)(.*)$/)
  if (m) {
    const c = m[2] ? BY_KANJI.find((x) => x.k === m[2] || (x.k === 'か月' && /^[かカヵヶ]月$/.test(m[2]))) : undefined
    if (m[2] && !c) return null
    if (m[1] === '何') {
      if (!c) return null
      const r = countReading('?', c)
      return r ? make('?', c, t, r) : null
    }
    const n = parseKanjiNumber(m[1])
    if (n === null || n === 0) return null
    // A bare kanji 一…九 is a normal dictionary word; digits alone are fine
    if (!c && /^[一二三四五六七八九十]$/.test(m[1])) return null
    let r = c ? countReading(n, c) : numberToJapanese(n)?.reading ?? null
    // 一日 reads いちにち ("one day") more often than ついたち (the 1st)
    if (c?.k === '日' && n === 1) r = 'いちにち'
    return r ? make(n, c, t, r) : null
  }
  if (!/^[ぁ-ゖー]+$/.test(t)) return null
  return index().get(t) ?? null
}

/** A dictionary-style entry for a counted number, so it can be shown and analysed like any word. */
export function countedEntry(text: string): DictEntry | null {
  const c = parseCounted(text)
  if (!c) return null
  const notes: string[] = []
  if (c.counter?.k === '日' && c.value === 1) notes.push('the 1st of the month is ついたち')
  if (c.counter?.k === '日' && typeof c.value === 'number' && c.value <= 10) notes.push('1–10 and 14, 20, 24 use old Japanese readings')
  if (c.counter?.k === '人' && (c.value === 1 || c.value === 2)) notes.push('ひとり / ふたり are special readings')
  return {
    id: `num:${c.jp}`,
    kanji: [c.jp],
    kana: [c.reading],
    usuallyKana: false,
    pos: c.counter ? 'number + counter' : 'number',
    senses: [{ gloss: [c.en, ...notes], pos: [c.counter ? `counter ${c.counter.k} (${c.counter.r || 'native numbers'})` : 'number'], misc: [] }],
    common: 5,
    register: 0,
    sentences: [],
  }
}
