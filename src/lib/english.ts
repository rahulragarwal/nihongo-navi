// Search in English: "station" → 駅, "where is the rail station" → 駅はどこですか.
// Uses public/data/en/<letter>.json (scripts/build-english.mjs), fully offline.
import { toHiragana } from 'wanakana'
import { conjugate } from './conjugate'
import { lookupForm } from './dictionary'
import { NOUNS, STATES, TIMES, VERBS, verbFor, type CoreVerb } from './enCore'

export type EnMatch = { jp: string; reading: string; score: number }
export type EnWord = { en: string; matches: EnMatch[] }
/** One piece of a built sentence, with its reading for furigana. */
export type EnPiece = { jp: string; kana: string }
export type EnSentence = {
  jp: string
  /** The whole sentence in kana. */
  reading: string
  pieces: EnPiece[]
  en: string
  parts: string[]
  /** Set when the Japanese is the closest natural phrase rather than word for word. */
  note?: string
}
export type EnResult = { sentence?: EnSentence; words: EnWord[] }

const cache = new Map<string, Promise<Record<string, [string, string, number][]>>>()
function shard(c: string) {
  const key = /^[a-z]$/.test(c) ? c : '_'
  let p = cache.get(key)
  if (!p) {
    p = fetch(`${import.meta.env.BASE_URL}data/en/${key}.json`).then((r) => (r.ok ? r.json() : {})).catch(() => ({}))
    cache.set(key, p)
  }
  return p
}

/** "dog (Canis (lupus) familiaris)" → "dog"; "to eat" → "eat". */
function norm(g: string): string {
  let t = g.toLowerCase()
  while (/\([^()]*\)/.test(t)) t = t.replace(/\([^()]*\)/g, ' ')
  return t.replace(/[“”"!?.]/g, '').replace(/^(to|a|an|the) /, '').replace(/\s+/g, ' ').trim()
}

/**
 * Re-rank index matches with the dictionary: the word whose first meaning is exactly this
 * English word, and common words, come first; "power station" for "station" drops back.
 */
async function rerank(p: string, list: EnMatch[]): Promise<EnMatch[]> {
  const scored = await Promise.all(list.map(async (m, i) => {
    const es = (await lookupForm(m.jp)).filter((e) => e.kana.includes(m.reading) || e.kana[0] === m.reading)
    const e = es[0]
    if (!e) return { m, s: m.score - i }
    const senses = e.senses.filter((x) => !x.misc.some((k) => /archaic|obsolete|rare|vulgar/.test(k)))
    const first = senses[0]?.gloss.slice(0, 2).some((g) => norm(g) === p)
    const exact = senses.slice(0, 2).some((x) => x.gloss.some((g) => norm(g) === p))
    return { m, s: m.score + (first ? 20 : exact ? 8 : -10) + (Number(e.common) || 0) * 3 - m.jp.length - i * 0.1 }
  }))
  return scored.sort((a, b) => b.s - a.s).map((x) => x.m)
}

/** Japanese for one English word or short phrase, best first. */
export async function enLookup(phrase: string): Promise<EnMatch[]> {
  const p = phrase.toLowerCase().trim().replace(/^(to|a|an|the|my|your|some) /, '')
  if (!p) return []
  const raw = ((await shard(p[0]))[p] ?? []).map(([jp, reading, score]) => ({ jp, reading, score }))
  const list = await rerank(p, raw)
  // The textbook word first (dog → 犬, teacher → 先生)
  const core = NOUNS[p] ?? VERBS[p]
  if (core) return [{ jp: core.jp, reading: core.kana, score: 99 }, ...list.filter((m) => m.jp !== core.jp)]
  return list
}

// Everyday words people type that the dictionary glosses differently.
const SAME: Record<string, string> = {
  rail: 'railway', train: 'train', loo: 'toilet', restroom: 'toilet', bathroom: 'toilet', washroom: 'toilet',
  metro: 'subway', underground: 'subway', cash: 'money', atm: 'atm', wifi: 'wi-fi', hi: 'hello', thanks: 'thank you',
}

/** Japanese for a noun phrase: the whole phrase, then its last two words, then its last word. */
async function nounFor(phrase: string): Promise<EnMatch | undefined> {
  const bare = phrase.toLowerCase().trim().replace(/^(the|a|an|my|your|some) /, '')
  const core = NOUNS[bare] ?? NOUNS[bare.replace(/s$/, '')] ?? NOUNS[bare.replace(/es$/, '')]
  if (core && !/^(this|that|it)$/.test(phrase.trim())) return { jp: core.jp, reading: core.kana, score: 99 }
  // Pronouns: これ / それ / あれ, not the この / その that come before a noun
  const pron: Record<string, string> = { this: 'これ', that: 'それ', it: 'それ', 'that over there': 'あれ' }
  const pw = phrase.toLowerCase().trim()
  if (pron[pw]) return { jp: pron[pw], reading: pron[pw], score: 1 }
  const words = phrase.toLowerCase().replace(/^(the|a|an|my|your|some|this|that) /, '').split(/\s+/).filter(Boolean).map((w) => SAME[w] ?? w)
  for (let k = 0; k < words.length; k++) {
    const m = (await enLookup(words.slice(k).join(' ')))[0]
    if (m) return m
  }
  return undefined
}

// Simple sentence patterns travellers and beginners type. {X} is a noun phrase.
const PATTERNS: [RegExp, (x: string) => string, string][] = [
  [/^where(?: is| are|'s) (.+)$/, (x) => `${x}はどこですか`, 'Where is …?'],
  [/^how much(?: is| are|'s) (.+)$/, (x) => `${x}はいくらですか`, 'How much is …?'],
  [/^what(?: is|'s) (.+)$/, (x) => `${x}は何ですか`, 'What is …?'],
  [/^(?:do you have|is there|are there) (.+)$/, (x) => `${x}はありますか`, 'Do you have …?'],
  [/^(?:i(?:'d| would) like|i want|can i have|could i have|may i have) (.+)$/, (x) => `${x}をください`, 'I would like …'],
  [/^(.+) please$/, (x) => `${x}をお願いします`, '… please'],
  [/^please (?:give me )?(.+)$/, (x) => `${x}をください`, 'Please give me …'],
  [/^i (?:like|love) (.+)$/, (x) => `${x}が好きです`, 'I like …'],
  [/^i(?: am|'m) (?:a |an )?(.+)$/, (x) => `私は${x}です`, 'I am …'],
  [/^this is (?:a |an |my )?(.+)$/, (x) => `これは${x}です`, 'This is …'],
  [/^i don't understand$/, () => 'わかりません', "I don't understand"],
]

// Set phrases that are not built from parts: the whole English phrase maps to one Japanese expression.
const PHRASES: Record<string, [jp: string, kana: string]> = {
  'thank you': ['ありがとうございます', 'ありがとうございます'], 'thank you very much': ['どうもありがとうございます', 'どうもありがとうございます'],
  thanks: ['ありがとう', 'ありがとう'], hello: ['こんにちは', 'こんにちは'], 'good morning': ['おはようございます', 'おはようございます'],
  'good afternoon': ['こんにちは', 'こんにちは'], 'good evening': ['こんばんは', 'こんばんは'], 'good night': ['おやすみなさい', 'おやすみなさい'],
  goodbye: ['さようなら', 'さようなら'], 'see you': ['またね', 'またね'], 'see you later': ['またあとで', 'またあとで'], 'see you tomorrow': ['また明日', 'またあした'],
  'excuse me': ['すみません', 'すみません'], sorry: ['ごめんなさい', 'ごめんなさい'], "i'm sorry": ['ごめんなさい', 'ごめんなさい'], 'i am sorry': ['ごめんなさい', 'ごめんなさい'],
  "you're welcome": ['どういたしまして', 'どういたしまして'], 'you are welcome': ['どういたしまして', 'どういたしまして'],
  'nice to meet you': ['はじめまして', 'はじめまして'], 'how are you': ['お元気ですか', 'おげんきですか'], "i'm fine": ['元気です', 'げんきです'],
  'i understand': ['わかりました', 'わかりました'], 'i see': ['なるほど', 'なるほど'], cheers: ['乾杯', 'かんぱい'], welcome: ['ようこそ', 'ようこそ'],
  'congratulations': ['おめでとうございます', 'おめでとうございます'], 'happy birthday': ['お誕生日おめでとうございます', 'おたんじょうびおめでとうございます'],
  'help': ['助けて', 'たすけて'], 'help me': ['助けてください', 'たすけてください'], 'wait': ['待って', 'まって'], 'please wait': ['ちょっと待ってください', 'ちょっとまってください'],
  'what time is it': ['今何時ですか', 'いまなんじですか'], 'what is your name': ['お名前は何ですか', 'おなまえはなんですか'], "what's your name": ['お名前は何ですか', 'おなまえはなんですか'],
  'i love you': ['愛しています', 'あいしています'], 'let\'s go': ['行きましょう', 'いきましょう'], 'i don\'t know': ['わかりません', 'わかりません'],
}

const piece = (jp: string, kana = jp): EnPiece => ({ jp, kana })
function built(pieces: EnPiece[], en: string, parts: string[], note?: string): EnSentence {
  const nice = en.replace(/\bi\b/g, 'I').replace(/^./, (c) => c.toUpperCase())
  return { jp: pieces.map((p) => p.jp).join(''), reading: pieces.map((p) => p.kana).join(''), pieces, en: nice, parts, note }
}
const nounPiece = (m: EnMatch) => piece(m.jp, toHiragana(m.reading))

/** Pull time words ("yesterday", "every day") out of a phrase. */
function takeTime(rest: string): { time?: (typeof TIMES)[string]; rest: string } {
  for (const k of Object.keys(TIMES).sort((a, b) => b.length - a.length)) {
    const re = new RegExp(`(^|\\s)${k}(\\s|$)`)
    if (re.test(rest)) return { time: TIMES[k], rest: rest.replace(re, ' ').trim() }
  }
  return { rest }
}

/** A verb's polite form for a tense: 食べます, 食べました, 食べません, 食べませんでした. */
function politeVerb(v: CoreVerb, past: boolean, neg: boolean): EnPiece | null {
  const label = past ? (neg ? 'Past negative' : 'Past') : neg ? 'Negative' : 'Present'
  const jp = conjugate(v.jp, v.type)?.find((f) => f.label === label && f.polite)?.jp
  const kana = conjugate(v.kana, v.type)?.find((f) => f.label === label && f.polite)?.jp
  return jp && kana ? piece(jp, kana) : null
}

/** The verb at the start of a phrase ("go home to…", "eat sushi"). */
function leadingVerb(words: string[]): { verb: CoreVerb; past: boolean; used: number } | null {
  for (const n of [2, 1]) {
    if (words.length < n) continue
    const v = verbFor(words.slice(0, n).join(' '))
    if (v) return { ...v, used: n }
  }
  return null
}

/** The object or place after a verb: "to school" → 学校に, "sushi" → 寿司を, "at the park" → 公園で. */
async function complement(v: CoreVerb, rest: string): Promise<{ pieces: EnPiece[]; noun?: string } | null> {
  if (!rest) return { pieces: [] }
  const m = rest.match(/^(to|at|in|with|from) (.+)$/)
  const prep = m?.[1]
  const phrase = m ? m[2] : rest
  if (prep === 'with') {
    const n = await nounFor(phrase)
    return n ? { pieces: [nounPiece(n), piece('と')], noun: n.jp } : null
  }
  if (/^(home)$/.test(phrase) && v.place) return { pieces: [piece('家', 'うち'), piece('に')], noun: '家' }
  const n = await nounFor(phrase)
  if (!n) return null
  const particle = prep === 'to' && v.place ? 'に' : prep === 'at' || prep === 'in' ? (v.place === 'に' && v.jp === '住む' ? 'に' : 'で') : prep === 'from' ? 'から' : v.obj ?? (v.place && !prep ? 'に' : 'を')
  return { pieces: [nounPiece(n), piece(particle)], noun: n.jp }
}

const SUBJECTS: Record<string, EnPiece> = {
  i: piece('私', 'わたし'), we: piece('私たち', 'わたしたち'), you: piece('あなた'), he: piece('彼', 'かれ'), she: piece('彼女', 'かのじょ'), they: piece('彼ら', 'かれら'),
}

/** Sentences built from parts: states, "I want to …", "I eat …", "She is a …". */
async function buildSentence(text: string): Promise<EnSentence | null> {
  // I'm hungry / I am tired: set phrases, often not word for word
  let m = text.match(/^i(?: am|'m|m) (?:so |very |really |a bit |a little )?(\w+)$/)
  if (m && STATES[m[1]]) {
    const st = STATES[m[1]]
    return built([piece(st.jp, st.kana)], `I am ${m[1]}`, [], st.note)
  }
  // I don't like fish
  m = text.match(/^i (?:don't|do not|dont) (?:like|love) (.+)$/)
  if (m) {
    const n = await nounFor(m[1])
    if (n) return built([nounPiece(n), piece('が'), piece('好き', 'すき'), piece('ではありません')], `I don't like ${m[1]}`, [n.jp], 'Casual: 好きじゃない.')
  }
  // I want to eat sushi
  m = text.match(/^i (?:want|would like|'d like|wanna) to (.+)$/) ?? text.match(/^i wanna (.+)$/)
  if (m) {
    const { time, rest } = takeTime(m[1])
    const words = rest.split(' ')
    const lv = leadingVerb(words)
    if (lv) {
      const c = await complement(lv.verb, words.slice(lv.used).join(' '))
      const stem = conjugate(lv.verb.jp, lv.verb.type)?.find((f) => f.label === 'Want to')?.jp
      const stemKana = conjugate(lv.verb.kana, lv.verb.type)?.find((f) => f.label === 'Want to')?.jp
      if (c && stem && stemKana) {
        const ps = [...(time ? [piece(time.jp, time.kana)] : []), ...c.pieces, piece(stem + 'です', stemKana + 'です')]
        return built(ps, `I want to ${m[1]}`, c.noun ? [c.noun] : [])
      }
    }
  }
  // She is a teacher / My father is a doctor
  m = text.match(/^(she|he|it|they|my \w+|your \w+) (?:is|are|was) (?:a |an |the )?(.+)$/)
  if (m) {
    const subj = SUBJECTS[m[1]] ?? (m[1] === 'it' ? piece('それ') : undefined)
    const sn = subj ? undefined : await nounFor(m[1].replace(/^(my|your) /, ''))
    const n = await nounFor(m[2])
    const past = / was /.test(text)
    if (n && (subj || sn)) {
      const head = subj ?? nounPiece(sn!)
      return built([head, piece('は'), nounPiece(n), piece(past ? 'でした' : 'です')], text, [n.jp])
    }
  }
  // I eat sushi / I went to school yesterday / She doesn't drink coffee
  m = text.match(/^(i|we|you|he|she|they) (.+)$/)
  if (m) {
    const { time, rest } = takeTime(m[2])
    let words = rest.split(' ')
    let neg = false, past = false
    if (/^(don't|do not|doesn't|does not|dont)$/.test(words[0]) || (words[0] === 'do' && words[1] === 'not')) { neg = true; words = words.slice(words[1] === 'not' ? 2 : 1) }
    else if (/^(didn't|did not)$/.test(words[0]) || (words[0] === 'did' && words[1] === 'not')) { neg = true; past = true; words = words.slice(words[1] === 'not' ? 2 : 1) }
    else if (words[0] === 'will') words = words.slice(1)
    const lv = leadingVerb(words)
    if (lv) {
      past = past || lv.past || !!(time?.past)
      const c = await complement(lv.verb, words.slice(lv.used).join(' '))
      const v = politeVerb(lv.verb, past, neg)
      if (c && v) {
        // With a time word, "I" is left out and the time comes first: 昨日学校に行きました
        const subj = m[1] === 'i' && time ? [] : [SUBJECTS[m[1]], piece('は')]
        const ps = [...subj, ...(time ? [piece(time.jp, time.kana)] : []), ...c.pieces, v]
        return built(ps, text, c.noun ? [c.noun] : [], m[1] === 'i' && !time ? 'Japanese usually leaves out 私は when it is clear who is talking.' : undefined)
      }
    }
  }
  return null
}

const STOP = new Set(['is', 'are', 'am', 'the', 'a', 'an', 'to', 'of', 'please', 'i', 'my', 'you', 'your', 'it', 'and', 'do', 'does', 'be', 'in', 'on', 'at', 'for', "i'm", "it's", 'there'])

/** Translate a short English request with a pattern, and look up each content word. */
export async function searchEnglish(input: string): Promise<EnResult> {
  const text = input.toLowerCase().replace(/[?.!,]/g, ' ').replace(/\s+/g, ' ').trim()
  const res: EnResult = { words: [] }
  // Words to look up one by one: only the noun phrase when a pattern matched ("i would like water" → water)
  let content = text

  const phrase = PHRASES[text]
  const b = phrase ? built([piece(phrase[0], phrase[1])], text, []) : await buildSentence(text)
  if (b) res.sentence = b
  else for (const [re, make, en] of PATTERNS) {
    const m = text.match(re)
    if (!m) continue
    if (!m[1]) { const jp = make(''); res.sentence = built([piece(jp, readingOf(jp))], en, []); break }
    content = m[1]
    const noun = await nounFor(m[1])
    if (noun) {
      // Split the pattern around the noun so each part keeps its reading
      const [before, after] = make('\u0000').split('\u0000')
      res.sentence = built([...(before ? [piece(before, readingOf(before))] : []), nounPiece(noun), piece(after, readingOf(after))], en.replace('…', m[1]), [noun.jp])
    }
    break
  }

  // Whole input first (e.g. "thank you"), then each content word.
  const whole = await enLookup(text)
  if (whole.length) res.words.push({ en: text, matches: whole.slice(0, 4) })
  if (text.includes(' ')) {
    const seen = new Set<string>()
    for (const w of content.split(' ')) {
      if (STOP.has(w) || seen.has(w)) continue
      seen.add(w)
      const matches = await enLookup(SAME[w] ?? w)
      if (matches.length) res.words.push({ en: w, matches: matches.slice(0, 4) })
    }
  }
  return res
}

/** Readings of the fixed pattern text (私は, は何ですか…). */
function readingOf(jp: string): string {
  return jp.replace(/私/g, 'わたし').replace(/何/g, 'なに').replace(/好き/g, 'すき').replace(/お願い/g, 'おねがい').replace(/なにです/g, 'なんです')
}

/**
 * Looks like English rather than romaji: some word has letters romaji can't turn into kana
 * ("is", "where", "station"), apart from a final n.
 */
export function looksEnglish(input: string): boolean {
  const words = input.toLowerCase().replace(/[^a-z' ]/g, ' ').split(/\s+/).filter(Boolean)
  if (!words.length) return false
  // A final consonant is allowed only on the last word (still being typed: tabek); earlier words
  // must be whole romaji, so "thank you" (てゃんk) counts as English.
  return words.some((w, i) => {
    const kana = toHiragana(w.replace(/n$/, ''), { IMEMode: false })
    return /[a-z]/.test(i === words.length - 1 ? kana.replace(/[a-z]$/, '') : kana) || /'|^(the|is|what|where|how|i|my|please)$/.test(w)
  })
}
