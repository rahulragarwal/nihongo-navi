// Split Japanese written without spaces (名前は何ですか, なまえはなんですか, namaewanandesuka)
// into words, using the offline dictionary. Fewest pieces wins; lone kana that aren't
// particles cost extra, so 何|です|か beats 何で|す|か.
import { isJapanese, toHiragana } from 'wanakana'
import { findWord } from './sentence'
import { correctWord } from './fixup'

const PARTICLES = new Set(['は', 'が', 'を', 'に', 'で', 'と', 'も', 'の', 'へ', 'か', 'ね', 'よ', 'や', 'わ', 'ぞ', 'さ', 'な',
  'から', 'まで', 'より', 'けど', 'だけ', 'しか', 'って', 'には', 'では', 'とは', 'へは', 'でも', 'にも'])
const COPULA = new Set(['です', 'でした', 'だ', 'だった', 'でしょう', 'だろう', 'ではありません', 'じゃない', 'じゃありません', 'じゃなかった', 'じゃないです', 'じゃありませんでした', 'ではない', 'ではなかった', 'ではありませんでした', 'である', 'ます', 'ません', 'ました', 'かもしれません', 'かもしれない'])
// Long enough for a verb with its helper ending: 行かなければなりません
const MAX = 16
const GREETINGS = new Set(['今日は', '今晩は', 'こんにちは', 'こんばんは'])

const known = new Map<string, Promise<boolean>>()
function isWord(piece: string): Promise<boolean> {
  let p = known.get(piece)
  if (!p) {
    p = findWord(piece, { stem: /[㐀-鿿々]/.test(piece) }).then((r) => r.entries.length > 0).catch(() => false)
    known.set(piece, p)
  }
  return p
}

const naAdj = new Map<string, Promise<boolean>>()
/** Is this piece a な-adjective (きれい, 静か)? Then a な right after it is its noun link, not part of another word. */
function isNaAdj(piece: string): Promise<boolean> {
  let p = naAdj.get(piece)
  if (!p) {
    p = findWord(piece).then((r) => !r.via && r.entries.some((e) => /な-adjective/.test(e.pos))).catch(() => false)
    naAdj.set(piece, p)
  }
  return p
}

/** Does this token need splitting? Only Japanese (or romaji) with no spaces that isn't already one word. */
export async function needsSplit(token: string): Promise<boolean> {
  if (token.length < 3) return false
  const t = /[a-z]/i.test(token) ? toHiragana(token.toLowerCase()) : token
  if (COPULA.has(t)) return false
  if (!isJapanese(t.replace(/[ー〜0-9０-９]/g, ''))) return false
  // Romaji with a long vowel left out (biiru → ビール) is one word, not 美 + いる
  if (/[a-z]/i.test(token) && !(await isWord(token)) && (await correctWord(t))) return false
  // A whole clause the dictionary happens to know (雨が降っている via 雨が降る) still reads better split
  if (/[㐀-鿿][がをはに][㐀-鿿]/.test(t)) return true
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
  // きれい|な|花, not きれ|いな|花: a な-adjective right before な is slightly cheaper
  const naAt = new Set<string>()
  await Promise.all(cands.filter((c) => s[c.j] === 'な' && c.j - c.i >= 2).map(async (c) => { if (okAt.get(`${c.i}:${c.j}`) && (await isNaAdj(s.slice(c.i, c.j)))) naAt.add(`${c.i}:${c.j}`) }))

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
      // 高い|です, not 高いです: keep です apart when what comes before it is a word itself
      if (piece.length > 2 && /(です|でした)$/.test(piece) && okAt.get(`${i}:${j - (piece.endsWith('です') ? 2 : 3)}`)) continue
      // Never swallow a particle between two kanji words (雨|が|降る, not 雨が降る)
      if (/[㐀-鿿][がをはに][㐀-鿿]/.test(piece)) continue
      // 今日は / 今晩は are greetings only on their own (今日は、… or the whole input); inside a
      // sentence they are 今日 + は (今日は雨です = "today it rains")
      if (GREETINGS.has(piece) && !(i === 0 && (j === n || /[、。！!,]/.test(s[j])))) continue
      // A particle is slightly cheaper than a word, so 日本|の|映画 beats 日|本の|映画 on a tie
      if (grammar) cost = COPULA.has(piece) ? 0.9 : 0.97
      // ん rarely starts a word (なん|です, not な|んです)
      else if (piece.startsWith('ん') && okAt.get(`${i}:${j}`)) cost = 2.5
      else if (okAt.get(`${i}:${j}`)) cost = piece.length === 1 && !/[㐀-鿿々]/.test(piece) ? 2.5 : naAt.has(`${i}:${j}`) ? 0.8 : 1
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
