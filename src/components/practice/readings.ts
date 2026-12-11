// Readings for practice sentences: furigana for a whole sentence and readings for the parts around a blank.
import { furigana, type Piece } from '../../lib/furigana'

const NON_KANJI = /[^一-龯㐀-䶿々]/

/** Furigana pieces for a sentence and its full kana reading (spaces ignored), or null if they don't line up. */
export function align(jp: string, reading: string): Piece[] | null {
  const r = reading.replace(/[\s　]/g, '')
  const p = furigana(jp, r)
  // furigana() falls back to one ruby over the whole text when the reading can't be matched.
  if (p.length === 1 && p[0].rt !== undefined && NON_KANJI.test(jp)) return null
  return p
}

/**
 * Readings of the text before and after a blank, from the reading of the whole sentence:
 * ('私', 'は', '学生です。', 'わたしは がくせいです。') → { before: 'わたし', after: 'がくせいです。' }.
 */
export function partReadings(before: string, answer: string, after: string, reading: string): { before: string; after: string } | null {
  const pieces = align(before + answer + after, reading)
  if (!pieces) return null
  const cutA = before.length, cutB = before.length + answer.length
  let pos = 0, b = '', a = ''
  for (const p of pieces) {
    const start = pos, end = pos + p.text.length
    pos = end
    if (end <= cutA) { b += p.rt ?? p.text; continue }
    if (start >= cutB) { a += p.rt ?? p.text; continue }
    if (p.rt !== undefined) return null // a kanji run across the blank: can't split its reading
    // Plain kana piece overlapping the blank: keep only the parts outside it.
    b += p.text.slice(0, Math.max(0, cutA - start))
    a += p.text.slice(Math.max(0, cutB - start))
  }
  return { before: b, after: a }
}
