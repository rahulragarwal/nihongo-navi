// What beginners type versus what the dictionary spells: konnichiwa (こんにちわ → こんにちは),
// arigato (ありがと → ありがとう), tokyo (ときょ → とうきょう), kohi (こひ → コーヒー).
import { toHiragana, toKatakana } from 'wanakana'
import { findWord } from './sentence'
import { splitMora } from './romaji'
import { lookup } from './dictionary'

// Spellings that sound right but are written differently.
const ALIAS: Record<string, string> = {
  こんにちわ: 'こんにちは', こんばんわ: 'こんばんは', ありがと: 'ありがとう', おはよ: 'おはよう',
  ありがとございます: 'ありがとうございます', おはよございます: 'おはようございます', どぞ: 'どうぞ',
  ども: 'どうも', すいません: 'すみません', しつれします: 'しつれいします', おやすみなさい: 'おやすみなさい',
}

const MAX_UNITS = 7
const toRomajiVowel = (v: string) => ({ ア: 'a', イ: 'i', ウ: 'u', エ: 'e', オ: 'o' })[v] ?? ''

/** Long-vowel spellings of a word, fewest changes first: o → ou, u → uu, e → ei (and ー in katakana). */
function variants(kana: string): string[] {
  const units = splitMora(kana).map((m) => m.kana)
  if (units.length < 2 || units.length > MAX_UNITS + 2) return []
  const spots: { i: number; add: string }[] = []
  units.forEach((u, i) => {
    const next = units[i + 1]
    const v = splitMora(u)[0]?.romaji.slice(-1)
    if (v === 'o' && next !== 'う') spots.push({ i, add: 'う' })
    else if (v === 'u' && next !== 'う') spots.push({ i, add: 'う' })
    else if (v === 'e' && next !== 'い') spots.push({ i, add: 'い' })
  })
  const make = (picks: typeof spots, katakana: boolean) =>
    units.map((u, i) => (picks.some((p) => p.i === i) ? u + (katakana ? 'ー' : picks.find((p) => p.i === i)!.add) : u)).join('')
  const out: string[] = []
  for (const s of spots) out.push(make([s], false))
  for (let a = 0; a < spots.length; a++) for (let b = a + 1; b < spots.length; b++) out.push(make([spots[a], spots[b]], false))
  // Loanwords: a long vowel after any syllable is ー (kohi → コーヒー)
  const all = units.map((_, i) => i)
  for (const i of all) out.push(toKatakana(units.map((u, j) => (j === i ? u + 'ー' : u)).join('')))
  for (const a of all) for (const b of all) if (b > a) out.push(toKatakana(units.map((u, j) => (j === a || j === b ? u + 'ー' : u)).join('')))
  // Romaji doubles the vowel where katakana writes ー: biiru → ビール, koohii → コーヒー
  const dbl = toKatakana(kana).replace(/([ァ-ヶー])([アイウエオ])/g, (m, a: string, v: string) => (splitMora(toHiragana(a))[0]?.romaji.slice(-1) === toRomajiVowel(v) ? a + 'ー' : m))
  if (dbl !== toKatakana(kana)) out.unshift(dbl)
  // …and kana spells an o-row long vowel with う, an e-row one with い: こうひい → コーヒー, けいき → ケーキ
  const dbl2 = toKatakana(kana).replace(/([ァ-ヶー])([アイウエオ])/g, (m, a: string, v: string) => {
    const pv = splitMora(toHiragana(a))[0]?.romaji.slice(-1), tv = toRomajiVowel(v)
    return pv === tv || (pv === 'o' && tv === 'u') || (pv === 'e' && tv === 'i') ? a + 'ー' : m
  })
  if (dbl2 !== dbl && dbl2 !== toKatakana(kana)) out.splice(1, 0, dbl2)
  return [...new Set(out)]
}

/**
 * The word the learner most likely meant, when what they typed is not a word itself.
 * Returns null when the input is fine as typed (or nothing better was found).
 */
export async function correctWord(kana: string): Promise<string | null> {
  if (!kana || /[a-z]/.test(kana)) return null
  if (ALIAS[kana]) return ALIAS[kana]
  if ((await findWord(kana)).entries.length) return null
  // Prefer a common word (kohi → コーヒー, not 公費 "public expense")
  let best: { v: string; score: number } | null = null
  for (const v of variants(kana)) {
    // Straight dictionary lookup: it keeps ー (findWord's toHiragana would turn コーヒー into こうひい)
    const entries = await lookup(v)
    if (!entries.length) continue
    const score = Math.max(...entries.map((e) => Number(e.common) || 0))
    if (!best || score > best.score) best = { v, score }
  }
  return best?.v ?? null
}

/** True when the fix only adds long vowels (arigato → ありがとう), not a different spelling. */
export const longVowelFix = (typed: string, fixed: string) => fixed.length > typed.length

/**
 * A typo'd romaji word with a missing vowel (tabemsu → tabemasu): the kana for the closest real word.
 */
export async function fixRomaji(input: string): Promise<string | null> {
  const w = input.toLowerCase().trim()
  if (!/^[a-z]{3,14}$/.test(w)) return null
  for (let i = 1; i < w.length; i++) {
    if (/[aeiou]/.test(w[i - 1]) || w[i - 1] === 'n') continue
    for (const v of 'aiueo') {
      const t = w.slice(0, i) + v + w.slice(i)
      const kana = toHiragana(t)
      if (/[a-z]/.test(kana)) continue
      if ((await findWord(kana)).entries.length) return kana
    }
  }
  return null
}
