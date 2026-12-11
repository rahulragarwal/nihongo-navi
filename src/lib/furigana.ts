const KANJI = /[一-龯㐀-䶿々]/

export type Piece = { text: string; rt?: string }

/**
 * Put the reading only over the kanji: 食べます + たべます → 食(た)べます.
 * Kana parts of the word are matched literally against the reading.
 */
export function furigana(jp: string, reading: string): Piece[] {
  const runs = jp.match(/[一-龯㐀-䶿々]+|[^一-龯㐀-䶿々]+/g) ?? [jp]
  if (!runs.some((r) => KANJI.test(r))) return [{ text: jp }]
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const pattern = new RegExp('^' + runs.map((r) => (KANJI.test(r) ? '(.+?)' : esc(r))).join('') + '$')
  const m = reading.match(pattern)
  if (!m) return [{ text: jp, rt: reading }]
  let g = 1
  return runs.map((r) => (KANJI.test(r) ? { text: r, rt: m[g++] } : { text: r }))
}
