import { conjugate, type WordType } from './conjugate'

export type Deinflection = {
  /** Dictionary form in kana, e.g. たべる. */
  base: string
  type: WordType
  /** e.g. 'Past', 'Negative' and whether it is the polite version. */
  label: string
  polite: boolean
  en: string
}

const ENDINGS = ['る', 'う', 'く', 'ぐ', 'す', 'つ', 'ぬ', 'ぶ', 'む', 'い']
const TYPES: WordType[] = ['ichidan', 'godan', 'adj-i']

/**
 * Guess which dictionary forms a conjugated word could come from (たべました → たべる, Past, polite).
 * Candidates are checked by conjugating them forward, so only real matches come back.
 */
export function deinflect(kana: string): Deinflection[] {
  const out: Deinflection[] = []
  const seen = new Set<string>()
  const add = (base: string, type: WordType, f: { label: string; polite?: boolean; en: string }) => {
    const k = `${base}|${type}`
    if (seen.has(k) || base === kana) return
    seen.add(k)
    out.push({ base, type, label: f.label, polite: !!f.polite, en: f.en })
  }

  // する and くる, alone or after a noun (べんきょうします → べんきょう + する)
  for (const [verb, type] of [['する', 'suru'], ['くる', 'kuru']] as const) {
    for (const f of conjugate(verb, type) ?? []) {
      if (kana === f.jp) add(verb, type, f)
      else if (type === 'suru' && kana.endsWith(f.jp) && kana.length > f.jp.length) add(kana.slice(0, -f.jp.length), 'suru', f)
    }
  }

  for (let i = kana.length - 1; i >= 1; i--) {
    const stem = kana.slice(0, i)
    for (const end of ENDINGS) {
      const base = stem + end
      for (const type of TYPES) {
        if (type === 'ichidan' && end !== 'る') continue
        if (type === 'adj-i' && end !== 'い') continue
        const f = conjugate(base, type)?.find((x) => x.jp === kana)
        if (f) add(base, type, f)
      }
    }
  }
  return out
}

/** Does a dictionary part-of-speech label fit the guessed word type? */
export function posFits(pos: string, type: WordType): boolean {
  if (type === 'ichidan') return /ichidan/.test(pos)
  if (type === 'godan') return /godan/.test(pos)
  if (type === 'adj-i') return /い-adjective|adjective \(i\)/.test(pos)
  if (type === 'suru') return /する|suru/.test(pos)
  return /くる|kuru/.test(pos)
}
