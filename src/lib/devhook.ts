// Dev-only test hook: window.__nn lets scripts/test-parse.mjs check the analyser in a real browser.
// Imported from DictView only when import.meta.env.DEV, so it never ships.
import { toHiragana } from 'wanakana'
import { analyze, findWord, glossFor, literalGloss, tokens, written } from './sentence'
import { trySplit } from './segment'
import { looksEnglish, searchEnglish } from './english'
import { conjugate, guessType, type WordType } from './conjugate'
import { correctWord } from './fixup'
import { glossOf } from './gloss'
import { variantsOf } from './variants'
import { convert } from './romaji'

/** Which view DictView would show for this input. */
async function route(q: string): Promise<'english' | 'sentence' | 'word'> {
  const conv = convert(q)
  if (!conv) return 'word'
  if (!conv.hasKanji && looksEnglish(conv.input)) return 'english'
  if (tokens(conv.input).length > 1) return 'sentence'
  if (!conv.hasKanji && !conv.incomplete && (await correctWord(conv.hiragana))) return 'word'
  return (await trySplit(conv.input.trim())) ? 'sentence' : 'word'
}

async function run2english(q: string) {
  const e = await searchEnglish(q)
  return { route: 'english', sentence: e.sentence ?? null, words: e.words.map((w) => ({ en: w.en, jp: w.matches.map((m) => m.jp) })) }
}

async function run(q: string, engine?: 'rules' | 'dict' | 'model') {
  const r = await route(q)
  if (r === 'english') return run2english(q)
  if (r === 'sentence') {
    const a = await analyze(q, engine)
    const v = variantsOf(a)
    return {
      route: r, jp: a.jp, lit: literalGloss(a),
      words: a.words.map((w) => ({ jp: w.jp, reading: w.reading, role: w.role, kind: w.kind, gloss: w.gloss, base: w.via ? w.baseJp : undefined, label: w.via?.label, short: w.short?.full, forms: w.forms })),
      ways: v.ways.map((w) => ({ level: w.level, jp: w.jp, reading: w.reading })),
    }
  }
  const conv = convert(q)!
  const fixed = !conv.hasKanji && !conv.incomplete ? await correctWord(conv.hiragana) : null
  const key = fixed ?? (conv.hasKanji ? conv.input : conv.hiragana)
  const { entries, via } = await findWord(key)
  // DictView shows English results when a romaji-looking word is not Japanese (dog, coffee)
  if (!entries.length && !conv.hasKanji && (await searchEnglish(q)).words.length) return run2english(q)
  return {
    route: r, key,
    entries: entries.slice(0, 4).map((e) => ({ jp: written(e), kana: e.kana[0], gloss: e.senses[0]?.gloss[0] })),
    via: via ? { base: via.base, label: via.label, polite: via.polite } : null,
  }
}

const api = {
  run, route, analyze, glossFor, findWord, searchEnglish, glossOf,
  conj: (w: string, t?: WordType) => { const k = toHiragana(w, { passRomaji: false }); const type = t ?? guessType(k); return { type, forms: conjugate(k, type) } },
}
;(window as unknown as { __nn: typeof api }).__nn = api
