// Read a typed sentence ("namae wa nan desu ka") word by word, using the offline dictionary.
import { toHiragana } from 'wanakana'
import { PARTICLES } from '../data/particles'
import type { Role } from '../data/roles'
import { conjugate, type WordType } from './conjugate'
import { deinflect, posFits, type Deinflection } from './deinflect'
import { lookup, lookupForm, type DictEntry } from './dictionary'
import { splitInput } from './segment'

export type Word = {
  /** What was typed for this word. */
  typed: string
  /** Written form to show (kanji where usual). */
  jp: string
  /** Reading in hiragana. */
  reading: string
  role: Role
  kind: 'word' | 'particle' | 'copula' | 'unknown'
  gloss: string
  entry?: DictEntry
  /** Set when the word was a conjugated form (たべました → たべる). */
  via?: Deinflection
  /** Written form of the dictionary form, for conjugated words. */
  baseJp?: string
  /** How this word relates to its other forms: 'polite past of 食べる · casual: 食べた'. */
  forms?: string
  /** What this word is a short form of, with a note. */
  short?: { full: string; note: string }
}

/** Everyday contractions: the short spoken form and the full form it comes from. */
const CONTRACTIONS: [RegExp, string, string][] = [
  [/^です$/, 'であります / でございます', 'です is usually explained as a worn-down であります: で (from に + て) + あります ("exists") = "is". The long forms live on as formal である (writing) and でございます (very polite speech).'],
  [/^なん$/, 'なに (何)', 'なに shortens to なん before d, t and n sounds: なんですか, なんで.'],
  [/^じゃ/, 'では', 'じゃ is the spoken form of では: じゃない = ではない.'],
  [/^って$/, 'と / という', 'って is casual for the quoting と or という.'],
  [/ちゃ(う|った)$/, '〜てしまう', 'ちゃう / ちゃった = てしまう / てしまった: "end up doing", "did it (oops)".'],
  [/じゃ(う|った)$/, '〜でしまう', 'じゃう / じゃった = でしまう / でしまった.'],
  [/て(る|た|ます)$/, '〜ている', 'Spoken Japanese drops the い: 食べてる = 食べている.'],
  [/なきゃ$/, '〜なければ', 'なきゃ = なければ ("have to", with いけない left unsaid).'],
  [/^すいません$/, 'すみません', 'すいません is a relaxed way to say すみません.'],
  [/^ありがと$/, 'ありがとう', 'Clipped casual ありがとう.'],
  [/^おはよう$/, 'おはようございます', 'With friends; add ございます for the polite full form.'],
  [/^よろしく$/, 'よろしくお願いします', 'Casual short form; the full form adds お願いします.'],
  [/^どうも$/, 'どうもありがとうございます', 'どうも alone is a short, all-purpose "thanks / hi".'],
  [/^ん(だ|です)/, 'の (のだ / のです)', 'ん is the spoken form of の: んです = のです.'],
]

function shortFor(jp: string, e?: DictEntry, via?: Deinflection): Word['short'] {
  const abbr = e?.senses.find((s) => s.misc.includes('abbreviation') && s.xref?.length)
  if (abbr) return { full: abbr.xref![0], note: 'Abbreviation: the casual everyday word is a clipped form of the full one.' }
  for (const [re, full, note] of CONTRACTIONS) {
    // Endings like てる only count for words not found as typed (捨てる is a real verb).
    if (!re.source.startsWith('^') && e && !via) continue
    if (re.test(jp)) return { full, note }
  }
  return undefined
}

export type Analysis = { words: Word[]; jp: string; notes: string[] }

/** Romaji particles whose spelling differs from their sound. */
const SPOKEN: Record<string, string> = { wa: 'は', o: 'を', wo: 'を', e: 'へ' }

const PARTICLE_GLOSS: Record<string, string> = {
  か: 'question marker (like "?")',
  ね: '"…, right?" / "isn\'t it?"',
  よ: '"I\'m telling you" (adds emphasis)',
  わ: 'soft emphasis at the end',
  な: '"huh" (casual, thinking aloud)',
  ぞ: 'strong emphasis (rough)',
  さ: 'casual filler / emphasis',
  けど: '"but", "although"',
  だけ: '"only"',
  しか: '"only" (with a negative verb)',
  って: '"(someone) said / called"',
  より: '"than"',
  や: '"and" (among others)',
}
const PARTICLE_SET = new Set(['が', 'の', 'に', 'で', 'と', 'も', 'か', 'ね', 'よ', 'から', 'まで', 'より', 'や', 'けど', 'だけ', 'しか', 'って', 'わ', 'ぞ', 'さ', 'な', 'は', 'を', 'へ'])
const ENDERS = new Set(['か', 'ね', 'よ', 'わ', 'な', 'ぞ', 'さ'])

/** です and its family: what each form is, and its partners. */
export const COPULA_FORMS: Record<string, string> = {
  です: 'polite form of だ ("to be") · past: でした · not: じゃありません / じゃないです · very formal: でございます',
  だ: 'casual form of です · past: だった · not: じゃない · written: である',
  でした: 'polite past of です ("was") · casual: だった · not: じゃありませんでした',
  だった: 'casual past of だ ("was") · polite: でした',
  でしょう: 'guessing form of です ("probably") · casual: だろう',
  だろう: 'casual guessing form of だ · polite: でしょう',
  じゃない: 'casual "is not" (negative of だ) · polite: じゃありません · full form: ではない',
  じゃないです: 'polite "is not" (casual じゃない + です) · more formal: じゃありません',
  じゃありません: 'polite "is not" (negative of です) · full form: ではありません · casual: じゃない',
  ではありません: 'formal "is not": the full form of じゃありません',
  じゃなかった: 'casual "was not" · polite: じゃありませんでした',
  である: 'written form of だ (essays, news) · spoken: だ / です',
  でございます: 'very formal form of です (shops, announcements)',
}

const COPULA: Record<string, string> = {
  である: 'is (written)',
  でございます: 'is (very formal)',
  です: 'is (polite)',
  だ: 'is (casual)',
  でした: 'was (polite)',
  だった: 'was (casual)',
  でしょう: 'probably / …, right?',
  だろう: 'probably (casual)',
  じゃない: 'is not (casual)',
  じゃないです: 'is not (polite)',
  じゃありません: 'is not (polite)',
  ではありません: 'is not (formal)',
  じゃなかった: 'was not (casual)',
}

/** Role of the word in front of each particle. */
const BEFORE: Record<string, Role> = {
  は: 'topic', も: 'topic', が: 'topic', を: 'object',
  に: 'detail', へ: 'detail', で: 'detail', から: 'detail', まで: 'detail', と: 'detail', より: 'detail',
  の: 'other', や: 'other',
}

const KANJI = /[㐀-鿿々]/

/** Time words and adverbs that work without a particle (昨日 = "yesterday"). */
const TIME = new Set(['昨日', '今日', '明日', '今', '毎日', '毎朝', '毎晩', '今朝', '今晩', '今夜', '今年', '去年', '来年', '先週', '来週', '今週', '先月', '来月', '今月', '朝', '昼', '夜', '週末', 'いつも', '時々', 'よく', 'また', 'もう', 'まだ', 'すぐ', 'ちょっと', 'たくさん', 'とても', 'あとで', '後で', '最近', '一緒に', '全然', '少し', '本当に'])

/** Find a word directly, or through its dictionary form when it is conjugated. */
export async function findWord(text: string): Promise<{ entries: DictEntry[]; via?: Deinflection }> {
  if (KANJI.test(text)) {
    const direct = await lookupForm(text)
    if (direct.length || !/[ぁ-ん]$/.test(text)) return { entries: direct }
    // Conjugated kanji verbs and adjectives: 食べました → 食べる, 高かった → 高い.
    for (const d of deinflect(text)) {
      const es = (await lookupForm(d.base)).filter((e) => posFits(e.pos, d.type))
      if (es.length) return { entries: es, via: d }
    }
    return { entries: [] }
  }
  const kana = toHiragana(text)
  const direct = await lookup(kana)
  if (direct.length) return { entries: direct }
  const steps = [...deinflect(kana), ...(/てる$|でる$/.test(kana) ? deinflect(kana.slice(0, -1) + 'いる') : [])]
  for (const d of steps) {
    const es = (await lookup(d.base)).filter((e) => posFits(e.pos, d.type))
    if (es.length) return { entries: es, via: d }
  }
  // Two steps, e.g. はずされた → はずされる (past) → はずす (passive).
  for (const d of steps) {
    if (d.type !== 'ichidan') continue
    for (const d2 of deinflect(d.base)) {
      const es = (await lookup(d2.base)).filter((e) => posFits(e.pos, d2.type))
      if (es.length) return { entries: es, via: { ...d2, label: `${d2.label}, ${d.label}`, polite: d.polite } }
    }
  }
  return { entries: [] }
}

/** Reading of a conjugated kanji form: 食べました with base 食べる (たべる) → たべました. */
function readingOf(text: string, base: string, baseKana: string): string {
  let n = 0
  while (n < text.length && text[n] === base[n]) n++
  return baseKana.slice(0, baseKana.length - (base.length - n)) + text.slice(n)
}

/** How the dictionary usually writes an entry. */
export function written(e: DictEntry): string {
  return e.kanji[0] && !e.usuallyKana ? e.kanji[0] : e.kana[0]
}

/** Written form of a conjugated word: 食べる + たべました → 食べました. */
export function conjugatedJp(e: DictEntry, kana: string, via: Pick<Deinflection, 'base' | 'type'>): string {
  const base = written(e)
  if (via.type === 'suru' && via.base !== 'する') return base + kana.slice(via.base.length)
  let same = 0
  while (same < via.base.length && via.base[same] === kana[same]) same++
  const drop = via.base.length - same
  return (drop ? [...base].slice(0, -drop).join('') : base) + kana.slice(same)
}

export function tokens(input: string): string[] {
  return input.toLowerCase().replace(/[?？.!！。、,，]/g, ' ').trim().split(/\s+/).filter(Boolean)
}

export async function analyze(input: string): Promise<Analysis> {
  // Japanese typed without spaces (名前は何ですか) is split into words first.
  const parts = await splitInput(tokens(input))
  const question = /[?？]\s*$/.test(input)

  const words: Word[] = await Promise.all(parts.map(async (t, i): Promise<Word> => {
    // wa / o / e on their own are the particles は / を / へ
    const kana = SPOKEN[t] && i > 0 ? SPOKEN[t] : toHiragana(t)
    if (PARTICLE_SET.has(kana) && i > 0) {
      const gloss = PARTICLE_GLOSS[kana] ?? PARTICLES.find((p) => p.mark === kana)?.role ?? 'particle'
      return { typed: t, jp: kana, reading: kana, role: 'particle', kind: 'particle', gloss }
    }
    if (COPULA[kana]) return { typed: t, jp: kana, reading: kana, role: 'action', kind: 'copula', gloss: COPULA[kana] }

    const { entries, via } = await findWord(t)
    const e = entries[0]
    if (!e) return { typed: t, jp: kana, reading: kana, role: 'other', kind: 'unknown', gloss: /[a-z]/.test(kana) ? 'keep typing…' : 'not found' }
    const meaning = e.senses[0]?.gloss.slice(0, 2).join('; ') ?? ''
    const reading = KANJI.test(t) ? (via ? readingOf(t, via.base, e.kana[0]) : e.kana[0]) : kana
    return {
      typed: t, reading, role: 'other', kind: 'word', entry: e, via,
      jp: KANJI.test(t) ? t : via ? conjugatedJp(e, kana, via) : written(e),
      baseJp: via ? written(e) : undefined,
      gloss: via ? `${meaning} (${via.label.toLowerCase()}${via.polite ? ', polite' : ''})` : meaning,
    }
  }))

  // Roles: a word takes its role from the particle after it; the end of the sentence is the action.
  let tail = words.length
  while (tail > 0 && (words[tail - 1].kind === 'particle' && ENDERS.has(words[tail - 1].jp))) tail--
  while (tail > 0 && words[tail - 1].kind === 'copula') tail--
  words.forEach((w) => { w.short = shortFor(w.jp, w.entry, w.via); w.forms = formsOf(w) })
  // 何 is read なん before で/だ/の/と and counters' sounds (何ですか), なに elsewhere (何を).
  words.forEach((w, i) => {
    const next = words[i + 1]?.reading ?? ''
    if (w.jp === '何' && /^[でだのとじ]/.test(next)) w.reading = 'なん'
  })
  words.forEach((w, i) => {
    if (w.kind === 'particle' || w.kind === 'copula') return
    const next = words[i + 1]
    if (next?.kind === 'particle' && BEFORE[next.jp] && !(ENDERS.has(next.jp) && i + 1 >= tail)) w.role = BEFORE[next.jp]
    else if (i >= tail - 1) w.role = 'action'
    // A noun right before する is part of the action (勉強 + しました).
    else if (next?.kind === 'word' && (next.entry?.kana[0] === 'する' || next.via?.base === 'する')) w.role = 'action'
    else if (TIME.has(w.jp) || /adverb/.test(w.entry?.pos ?? '')) w.role = 'detail'
  })

  const has = (jp: string) => words.some((w) => w.kind === 'particle' && w.jp === jp)
  const notes: string[] = []
  if (has('は')) notes.push('は is the topic particle: written は (ha) but said "wa".')
  if (has('を')) notes.push('を marks the object: written を (wo) but said "o".')
  if (has('へ')) notes.push('へ means "toward": written へ (he) but said "e".')
  const endsKa = words.at(-1)?.jp === 'か'
  if (endsKa) notes.push('か at the end makes it a question, so no "?" is needed: Japanese ends with 。 and your voice goes up.')
  if (words.some((w) => w.kind === 'copula' && /です|ません/.test(w.jp)) || words.some((w) => w.via?.polite))
    notes.push('です / ます make the sentence polite: right for strangers, teachers and work.')
  if (words.some((w) => w.kind === 'unknown' && w.gloss === 'not found'))
    notes.push('Words marked "not found" may be misspelt, a name, or a form the app can\'t trace back yet.')

  const jp = words.map((w) => w.jp).join('') + (question && !endsKa ? '？' : '。')
  return { words, jp, notes }
}

function typeOf(pos: string): WordType | null {
  if (/ichidan/.test(pos)) return 'ichidan'
  if (/godan/.test(pos)) return 'godan'
  if (/verb \(する\)/.test(pos)) return 'suru'
  if (/くる/.test(pos)) return 'kuru'
  if (/^い-adjective/.test(pos)) return 'adj-i'
  return null
}

/** One line on how a word relates to its other forms. */
export function formsOf(w: Pick<Word, 'jp' | 'kind' | 'entry' | 'via'>): string | undefined {
  if (w.kind === 'copula') return COPULA_FORMS[w.jp]
  const e = w.entry
  if (!e || w.kind !== 'word') return undefined
  const type = w.via?.type ?? typeOf(e.pos)
  if (!type) return undefined
  const base = w.via?.base ?? e.kana[0]
  // Nouns that take する (勉強 → 勉強する) conjugate through する.
  const full = type === 'suru' && !base.endsWith('する') ? base + 'する' : base
  const all = conjugate(full, type) ?? []
  const show = (kana: string) => conjugatedJp(e, kana, { base, type })
  const baseJp = show(full)
  if (w.via) {
    const label = w.via.label.toLowerCase()
    const partner = w.via.label.includes(',') ? undefined : all.find((f) => f.label === w.via!.label && !!f.polite !== w.via!.polite)
    return `${w.via.polite ? 'polite ' : ''}${label} form of ${baseJp}${partner ? ` · ${partner.polite ? 'polite' : 'casual'}: ${show(partner.jp)}` : ''}`
  }
  if (type === 'adj-i') {
    const past = all.find((f) => f.label === 'Past' && !f.polite)
    const neg = all.find((f) => f.label === 'Negative' && !f.polite)
    return `い-adjective · polite: ${baseJp}です${past ? ` · past: ${show(past.jp)}` : ''}${neg ? ` · not: ${show(neg.jp)}` : ''}`
  }
  const polite = all.find((f) => f.label === 'Present' && f.polite)
  const past = all.find((f) => f.label === 'Past' && !f.polite)
  return `dictionary (casual) form${polite ? ` · polite: ${show(polite.jp)}` : ''}${past ? ` · past: ${show(past.jp)}` : ''}`
}
