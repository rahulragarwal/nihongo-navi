// Split Japanese written without spaces (名前は何ですか, なまえはなんですか, namaewanandesuka)
// into words, using the offline dictionary. Fewest pieces wins; lone kana that aren't
// particles cost extra, so 何|です|か beats 何で|す|か.
import { isJapanese, toHiragana } from 'wanakana'
import { findWord } from './sentence'

const PARTICLES = new Set(['は', 'が', 'を', 'に', 'で', 'と', 'も', 'の', 'へ', 'か', 'ね', 'よ', 'や', 'わ', 'ぞ', 'さ', 'な',
  'から', 'まで', 'より', 'けど', 'だけ', 'しか', 'って', 'には', 'では', 'とは', 'へは', 'でも', 'にも'])
const COPULA = new Set(['です', 'でした', 'だ', 'だった', 'でしょう', 'だろう', 'ではありません', 'じゃない', 'じゃありません', 'である', 'ます', 'ません', 'ました'])
const MAX = 10

const known = new Map<string, Promise<boolean>>()
function isWord(piece: string): Promise<boolean> {
  let p = known.get(piece)
  if (!p) {
    p = findWord(piece).then((r) => r.entries.length > 0).catch(() => false)
    known.set(piece, p)
  }
  return p
}

/** Does this token need splitting? Only Japanese (or romaji) with no spaces that isn't already one word. */
export async function needsSplit(token: string): Promise<boolean> {
  if (token.length < 3) return false
  const t = /[a-z]/i.test(token) ? toHiragana(token.toLowerCase()) : token
  if (!isJapanese(t.replace(/[ー〜]/g, ''))) return false
  return !(await isWord(token))
}

/**
 * Split one run of text into words. Romaji is converted to hiragana first, and a lone わ
 * between words is read as the particle は (people type "wa").
 */
export async function segment(token: string): Promise<string[]> {
  const romaji = /[a-z]/i.test(token)
  const s = romaji ? toHiragana(token.toLowerCase()) : token
  const n = s.length

  // Every candidate piece, checked in parallel.
  const cands: { i: number; j: number; ok: Promise<boolean> }[] = []
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j <= Math.min(n, i + MAX); j++) {
      const piece = s.slice(i, j)
      const cheap = PARTICLES.has(piece) || COPULA.has(piece)
      cands.push({ i, j, ok: cheap ? Promise.resolve(true) : isWord(piece) })
    }
  }
  const okAt = new Map<string, boolean>()
  await Promise.all(cands.map(async (c) => okAt.set(`${c.i}:${c.j}`, await c.ok)))

  // Cheapest split by dynamic programming.
  const best: { cost: number; from: number }[] = Array.from({ length: n + 1 }, () => ({ cost: Infinity, from: -1 }))
  best[0] = { cost: 0, from: -1 }
  for (let i = 0; i < n; i++) {
    if (best[i].cost === Infinity) continue
    for (let j = i + 1; j <= Math.min(n, i + MAX); j++) {
      const piece = s.slice(i, j)
      const grammar = PARTICLES.has(piece) || COPULA.has(piece) || (romaji && piece === 'わ' && i > 0)
      let cost: number
      // Keep です/ます and a sentence-end particle apart: です|か, not ですか.
      if (/^(です|でした|ます|ました|ません|だ)(か|ね|よ|よね)$/.test(piece)) continue
      if (grammar) cost = 1
      else if (okAt.get(`${i}:${j}`)) cost = piece.length === 1 && !/[㐀-鿿々]/.test(piece) ? 2.5 : 1
      else if (j === i + 1) cost = 6 // an unknown character stands alone
      else continue
      if (best[i].cost + cost < best[j].cost) best[j] = { cost: best[i].cost + cost, from: i }
    }
  }

  const pieces: string[] = []
  for (let j = n; j > 0; j = best[j].from) pieces.unshift(s.slice(best[j].from, j))
  // Join runs of unknown single characters back together.
  const merged: string[] = []
  for (const p of pieces) {
    const prev = merged[merged.length - 1]
    if (prev !== undefined && p.length === 1 && !(await isWord(p)) && !PARTICLES.has(p) && prev.length >= 1 && !(await isWord(prev)) && !PARTICLES.has(prev)) merged[merged.length - 1] = prev + p
    else merged.push(p)
  }
  return romaji ? merged.map((p, k) => (p === 'わ' && k > 0 && k < merged.length - 1 ? 'は' : p)) : merged
}

/** Every piece is a dictionary word, particle or copula (so half-typed romaji isn't split into nonsense). */
async function allKnown(pieces: string[]): Promise<boolean> {
  for (const p of pieces) if (!PARTICLES.has(p) && !COPULA.has(p) && !(await isWord(p))) return false
  return true
}

/** Split one token only if it cleanly becomes several known words; otherwise null. */
export async function trySplit(token: string): Promise<string[] | null> {
  if (!(await needsSplit(token))) return null
  const pieces = await segment(token)
  return pieces.length > 1 && (await allKnown(pieces)) ? pieces : null
}

/** Words of a whole input: spaces split first, then any unspaced Japanese run is segmented. */
export async function splitInput(parts: string[]): Promise<string[]> {
  const out = await Promise.all(parts.map(async (t) => (await trySplit(t)) ?? [t]))
  return out.flat()
}
