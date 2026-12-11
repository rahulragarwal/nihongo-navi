// Character sets for writing practice, and a short description of each character.
import { toRomaji } from 'wanakana'
import { loadKanji, type KanjiData } from '../../lib/dictionary'

/** sessionStorage key: the set the picker shows. */
export const LAST_SET = 'nihongo-navi:write-set'

export type SetKey = 'hiragana' | 'katakana' | 'n5' | 'n4'

export const SETS: { key: SetKey; title: string; jp: string }[] = [
  { key: 'hiragana', title: 'Hiragana', jp: 'ひらがな' },
  { key: 'katakana', title: 'Katakana', jp: 'カタカナ' },
  { key: 'n5', title: 'N5 kanji', jp: '漢字 N5' },
  { key: 'n4', title: 'N4 kanji', jp: '漢字 N4' },
]

// Gojūon order, then voiced sounds, then small kana.
const BASIC = 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん'
const VOICED = 'がぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽ'
const SMALL = 'ぁぃぅぇぉっゃゅょゎ'
export const HIRAGANA = [...BASIC + VOICED + SMALL]
export const KATAKANA = HIRAGANA.map((c) => String.fromCodePoint(c.codePointAt(0)! + 0x60))

/** A headed block of the kana chart; each row has 5 cells, null = no character there. */
export type KanaSection = { title: string; rows: (string | null)[][] }

// Gojūon chart rows, with gaps where a sound doesn't exist (や _ ゆ _ よ, わ _ _ _ を, ん).
const CHART: { title: string; rows: string[] }[] = [
  { title: 'Basic sounds', rows: ['あいうえお', 'かきくけこ', 'さしすせそ', 'たちつてと', 'なにぬねの', 'はひふへほ', 'まみむめも', 'や_ゆ_よ', 'らりるれろ', 'わ___を', 'ん____'] },
  { title: 'Dakuten & handakuten (゛ ゜)', rows: ['がぎぐげご', 'ざじずぜぞ', 'だぢづでど', 'ばびぶべぼ', 'ぱぴぷぺぽ'] },
  { title: 'Small kana', rows: ['ぁぃぅぇぉ', 'ゃ_ゅ_ょ', 'ゎ_っ__'] },
]

/** Kana laid out as a proper chart, for hiragana or katakana. */
export function kanaSections(key: 'hiragana' | 'katakana'): KanaSection[] {
  const conv = (c: string) => (c === '_' ? null : key === 'katakana' ? String.fromCodePoint(c.codePointAt(0)! + 0x60) : c)
  return CHART.map((sec) => ({ title: sec.title, rows: sec.rows.map((r) => [...r].map(conv)) }))
}

/** The characters of a set (kanji are loaded from kanji.json). */
export async function setChars(key: SetKey): Promise<string[]> {
  if (key === 'hiragana') return HIRAGANA
  if (key === 'katakana') return KATAKANA
  const level = key === 'n5' ? 5 : 4
  return (await loadKanji()).filter((k) => k.jlpt === level).map((k) => k.k)
}

/** Which set a character belongs to, if any. */
export async function setOf(char: string): Promise<SetKey | null> {
  if (HIRAGANA.includes(char)) return 'hiragana'
  if (KATAKANA.includes(char)) return 'katakana'
  const k = (await loadKanji()).find((x) => x.k === char)
  return k ? (k.jlpt === 5 ? 'n5' : 'n4') : null
}

export type CharInfo = {
  char: string
  kind: 'hiragana' | 'katakana' | 'kanji'
  /** Romaji for kana, English meanings for kanji. */
  meaning: string
  /** Readings to show (kanji only). */
  kun: string[]
  on: string[]
  /** What to say aloud. */
  say: string
  kanji?: KanjiData
}

const isKana = (c: string) => /^[ぁ-ゟ゠-ヿ]$/.test(c)

export async function charInfo(char: string): Promise<CharInfo> {
  if (isKana(char)) {
    const hira = /[ぁ-ゟ]/.test(char)
    const small = SMALL.includes(char) || SMALL.includes(String.fromCodePoint(char.codePointAt(0)! - 0x60))
    const romaji = toRomaji(char)
    return {
      char, kind: hira ? 'hiragana' : 'katakana', kun: [], on: [], say: char,
      meaning: small ? `small ${romaji || char}` : romaji,
    }
  }
  const k = (await loadKanji()).find((x) => x.k === char)
  const clean = (r: string) => r.replace(/[.-]/g, '')
  return {
    char, kind: 'kanji', kanji: k,
    meaning: k?.meaning.slice(0, 3).join(', ') ?? '',
    kun: k?.kun.slice(0, 3) ?? [],
    on: k?.on.slice(0, 3) ?? [],
    say: k ? clean(k.kun[0] ?? k.on[0] ?? char) : char,
  }
}

// Best score per character (0–100), kept in this browser.
const KEY = 'nihongo-navi:write'
export function bestScores(): Record<string, number> {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') } catch { return {} }
}
export function saveScore(char: string, pct: number) {
  const s = bestScores()
  if ((s[char] ?? -1) < pct) { s[char] = pct; localStorage.setItem(KEY, JSON.stringify(s)) }
}
