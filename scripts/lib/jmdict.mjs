// JMdict (jmdict-simplified JSON) → DictEntry (see src/lib/dictionary.ts).
import { toHira, hasKanji, isKatakana } from './kana.mjs'

const MISC = {
  col: 'colloquial', pol: 'polite', hon: 'honorific', hum: 'humble', abbr: 'abbreviation', sl: 'slang',
  form: 'formal', arch: 'archaic', uk: 'usually kana', fam: 'familiar', vulg: 'vulgar', male: 'male speech',
  fem: 'female speech', dated: 'dated', obs: 'obsolete', rare: 'rare', poet: 'poetic', litf: 'literary',
  'on-mim': 'onomatopoeia', id: 'idiom', yoji: 'four-character idiom', chn: "children's language",
  derog: 'derogatory', joc: 'jocular', euph: 'euphemism', sens: 'sensitive', hist: 'historical',
  proverb: 'proverb', 'net-sl': 'internet slang', ok: 'outdated kana', X: 'rude', 'm-sl': 'manga slang',
  'sl-y': 'youth slang', ateji: 'ateji', 'gikun': 'special reading', '4k': 'four-character idiom',
}

const POS = {
  v1: 'verb (ichidan)', 'v1-s': 'verb (ichidan)', 'vs-i': 'verb (する)', 'vs-s': 'verb (する)', vk: 'verb (くる)',
  vz: 'verb (ずる)', 'vs-c': 'verb (す)', vi: 'intransitive', vt: 'transitive', vs: 'takes する',
  'adj-i': 'い-adjective', 'adj-ix': 'い-adjective (いい)', 'adj-na': 'な-adjective', 'adj-no': 'の-adjective',
  'adj-pn': 'pre-noun adjective', 'adj-t': 'たる-adjective', 'adj-f': 'pre-noun', n: 'noun', 'n-pref': 'noun prefix',
  'n-suf': 'noun suffix', 'n-adv': 'adverbial noun', 'n-t': 'time noun', pn: 'pronoun', adv: 'adverb',
  'adv-to': 'adverb (と)', exp: 'expression', int: 'interjection', prt: 'particle', conj: 'conjunction',
  ctr: 'counter', 'aux-v': 'auxiliary verb', aux: 'auxiliary', 'aux-adj': 'auxiliary adjective', cop: 'copula',
  pref: 'prefix', suf: 'suffix', num: 'number', unc: 'unclassified',
}
const posLabel = (p) => POS[p] ?? (p.startsWith('v5') ? 'verb (godan)' : p.startsWith('v') ? 'verb' : p)

/** Short human label for the first sense. */
function mainPos(sense, katakanaOnly) {
  const p = sense.partOfSpeech
  const has = (x) => p.includes(x)
  if (p.some((x) => x.startsWith('v5'))) return 'verb (godan)'
  for (const x of ['v1', 'v1-s', 'vk', 'vs-i', 'vs-s', 'vz']) if (has(x)) return POS[x]
  if (has('adj-ix')) return POS['adj-ix']
  if (has('adj-i')) return POS['adj-i']
  if (has('adj-na')) return has('n') ? 'な-adjective · noun' : POS['adj-na']
  if (has('exp')) return 'expression'
  if (has('int')) return 'interjection'
  if (has('n')) {
    if (has('vs')) return 'noun (+する)'
    if (katakanaOnly && sense.languageSource?.length) return 'noun (loanword)'
    return 'noun'
  }
  return p.length ? posLabel(p[0]) : 'word'
}

const NF = /^nf(\d\d)$/
/** 1–5 commonness from JMdict priority tags plus Tatoeba usage count.
 *  nf01–06 (top ~3000 by newspaper freq) → 5, nf07–15 → 4, nf16–30 → 3, nf31+ → 2;
 *  news1/ichi1/spec1/gai1: two or more → 4, one → 3; *2 tags → 2; else 1.
 *  Tatoeba: headword used in ≥150 indexed sentences → 5, ≥40 → 4, ≥10 → 3.
 *  Result is the max of the two, and never below 2 for JMdict "common" entries. */
export function commonness(priTags, tatoebaCount, isCommon) {
  let p = 1
  const tags = priTags ?? []
  for (const t of tags) {
    const m = NF.exec(t)
    if (m) {
      const n = +m[1]
      p = Math.max(p, n <= 6 ? 5 : n <= 15 ? 4 : n <= 30 ? 3 : 2)
    }
  }
  const ones = new Set(tags.filter((t) => /^(news|ichi|spec|gai)1$/.test(t)).map((t) => t.slice(0, -1)))
  if (ones.size >= 2) p = Math.max(p, 4)
  else if (ones.size === 1) p = Math.max(p, 3)
  if (tags.some((t) => /^(news|ichi|spec|gai)2$/.test(t))) p = Math.max(p, 2)
  const t = tatoebaCount >= 150 ? 5 : tatoebaCount >= 40 ? 4 : tatoebaCount >= 10 ? 3 : 1
  return Math.max(p, t, isCommon ? 2 : 1)
}

/* Register heuristic (0 = everyday talk … 100 = official / written):
 *   start at 40;
 *   misc tags on any of the first 3 senses: slang/net-slang/vulgar −30, colloquial/familiar/children's −25,
 *   male/female speech −10, onomatopoeia −15, jocular −10; polite +10, honorific/humble +25, formal +30,
 *   literary/poetic +35, archaic/obsolete +40, dated +15, historical +15, four-character idiom +20, proverb +15;
 *   interjection or expression first-sense POS −10;
 *   katakana loanword −10;
 *   sino-Japanese compound (first writing is 2+ kanji with no kana) and not usually written in kana +10;
 *   very common (commonness 5) and no tags −5.
 *   Clamped to 0–100. Each tag counts once. */
const REG = {
  sl: -30, 'net-sl': -30, 'sl-y': -30, 'm-sl': -30, vulg: -30, X: -30, col: -25, fam: -25, chn: -25, male: -10, fem: -10,
  'on-mim': -15, joc: -10, pol: 10, hon: 25, hum: 25, form: 30, litf: 35, poet: 35, arch: 40, obs: 40, dated: 15,
  hist: 15, yoji: 20, proverb: 15,
}
function register(word, kanji, usuallyKana, common) {
  let r = 40
  const seen = new Set()
  for (const s of word.sense.slice(0, 3)) {
    for (const m of s.misc) {
      if (REG[m] && !seen.has(m)) {
        seen.add(m)
        r += REG[m]
      }
    }
  }
  const p0 = word.sense[0]?.partOfSpeech ?? []
  if (p0.includes('int') || p0.includes('exp')) r -= 10
  if (!kanji.length && isKatakana(word.kana[0]?.text ?? '')) r -= 10
  if (kanji[0] && /^[㐀-鿿々]{2,}$/.test(kanji[0]) && !usuallyKana) r += 10
  if (common === 5 && !seen.size) r -= 5
  return Math.max(0, Math.min(100, r))
}

export function convertWord(word, { pri, tatoebaCount, accent }) {
  const kanji = word.kanji
    .filter((k) => !k.tags.includes('sK') && !k.tags.includes('iK'))
    .sort((a, b) => Number(b.common) - Number(a.common))
    .map((k) => k.text)
  const kana = word.kana
    .filter((k) => !k.tags.includes('sk') && !k.tags.includes('ik'))
    .sort((a, b) => Number(b.common) - Number(a.common))
    .map((k) => k.text)
  if (!kana.length) kana.push(word.kana[0].text)
  const s0 = word.sense[0]
  const usuallyKana = s0.misc.includes('uk')
  const isCommon = word.kanji.some((k) => k.common) || word.kana.some((k) => k.common)
  const common = commonness(pri, tatoebaCount, isCommon)
  const senses = word.sense.slice(0, 5).map((s) => {
    const out = {
      gloss: s.gloss.slice(0, 6).map((g) => g.text),
      pos: s.partOfSpeech.map(posLabel),
      misc: s.misc.map((m) => MISC[m] ?? m),
    }
    if (s.related.length) out.xref = s.related.map((r) => r.filter((x) => typeof x === 'string').join('・'))
    return out
  })
  const e = {
    id: word.id,
    kanji,
    kana,
    usuallyKana,
    pos: mainPos(s0, !kanji.length && isKatakana(kana[0])),
    senses,
    common,
    register: register(word, kanji, usuallyKana, common),
  }
  if (accent) e.accent = accent
  e.sentences = []
  return e
}

export { hasKanji, toHira }
