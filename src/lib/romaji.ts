import { toHiragana, toKatakana, toRomaji } from 'wanakana'

export type Conversion = {
  input: string
  hiragana: string
  katakana: string
  romaji: string
  /** true when some letters could not become kana yet (e.g. "tabek") */
  incomplete: boolean
  /** true when the input already contains kanji */
  hasKanji: boolean
}

const KANJI = /[一-龯㐀-䶿々]/

export function convert(raw: string): Conversion | null {
  const input = raw.trim().toLowerCase()
  if (!input) return null

  const hasKanji = KANJI.test(input)
  if (hasKanji) {
    return { input, hiragana: '', katakana: '', romaji: '', incomplete: false, hasKanji }
  }

  // Works for romaji and for kana typed directly.
  const hiragana = toHiragana(input)
  const katakana = toKatakana(input)
  const incomplete = /[a-z]/.test(hiragana)
  return { input, hiragana, katakana, romaji: toRomaji(hiragana), incomplete, hasKanji }
}

const SMALL = 'ゃゅょぁぃぅぇぉゎャュョァィゥェォヮ'

export type Mora = { kana: string; romaji: string; note?: string }

/** Split kana into syllable-like units so a learner can see how it is built. */
export function splitMora(kana: string): Mora[] {
  const units: string[] = []
  for (const ch of kana) {
    if (SMALL.includes(ch) && units.length) units[units.length - 1] += ch
    else units.push(ch)
  }
  return units.map((k) => {
    if (k === 'っ' || k === 'ッ') return { kana: k, romaji: '·', note: 'small tsu: doubles the next consonant' }
    if (k === 'ー') return { kana: k, romaji: '—', note: 'long vowel: stretch the sound before it' }
    if (k === 'ん' || k === 'ン') return { kana: k, romaji: 'n', note: 'n: a syllable of its own' }
    if (k.length > 1) return { kana: k, romaji: toRomaji(k), note: 'combined sound (small ya/yu/yo)' }
    return { kana: k, romaji: toRomaji(k) }
  })
}

const PARTICLE_SOUND: Record<string, string> = { は: 'wa', へ: 'e', を: 'o' }

/** How a sentence part sounds in romaji. Particles use their spoken sound (は → wa). '' when it can't be read. */
export function soundOf(jp: string, reading?: string, role?: string): string {
  if (role === 'mark') return ''
  if (role === 'particle' && PARTICLE_SOUND[jp]) return PARTICLE_SOUND[jp]
  let r = toRomaji(reading || jp)
  // では, には, とは, へは: the final は/へ is said wa/e.
  if (role === 'particle' && /[はへ]$/.test(jp)) r = r.replace(/ha$/, 'wa').replace(/he$/, 'e')
  return KANJI.test(r) || /[^a-z'\-\s]/i.test(r) ? '' : r
}
