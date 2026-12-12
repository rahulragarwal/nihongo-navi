// Read a typed sentence ("namae wa nan desu ka") word by word, using the offline dictionary.
import { toHiragana } from 'wanakana'
import { PARTICLES } from '../data/particles'
import type { Role } from '../data/roles'
import { conjugate, type WordType } from './conjugate'
import { countedEntry, parseCounted } from './counters'
import { correctWord } from './fixup'
import { deinflect, formName, posFits, type Deinflection } from './deinflect'
import { lookup, lookupForm, type DictEntry, type DictSense, toEntryKey } from './dictionary'
import { splitInput, trySplit } from './segment'
import { currentEngine, engineCanRead, piecesFor, type Engine, type Piece } from './engine'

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
  /** A more specific label than the role's own ("Description (… is)"). */
  roleLabel?: string
  /** A particle that joins two clauses (が "but", から "because"): it gives the word before it no role. */
  joins?: boolean
}

/** Everyday contractions: the short spoken form and the full form it comes from. */
const CONTRACTIONS: [RegExp, string, string][] = [
  [/^なん$/, 'なに (何)', 'なに shortens to なん before d, t and n sounds: なんですか, なんで.'],
  [/^じゃ/, 'では', 'じゃ is the spoken form of では: じゃない = ではない.'],
  [/^って$/, 'と / という', 'って is casual for the quoting と or という.'],
  [/ちゃ(う|った)$/, '〜てしまう', 'ちゃう / ちゃった = てしまう / てしまった: "end up doing", "did it (oops)".'],
  [/じゃ(う|った)$/, '〜でしまう', 'じゃう / じゃった = でしまう / でしまった.'],
  [/ちゃ(いけない|だめ)$/, '〜ては', 'ちゃ = ては: 食べちゃだめ = 食べてはだめ ("you mustn\'t eat it").'],
  [/て(る|た|ます)$/, '〜ている', 'Spoken Japanese drops the い: 食べてる = 食べている.'],
  [/とく$|といた$/, '〜ておく', 'とく = ておく ("do in advance"): 買っとく = 買っておく.'],
  [/なきゃ$/, '〜なければ', 'なきゃ = なければ ("have to", with いけない left unsaid).'],
  [/なくちゃ$/, '〜なくては', 'なくちゃ = なくては ("have to", with いけない left unsaid).'],
  [/^すいません$/, 'すみません', 'すいません is a relaxed way to say すみません.'],
  [/^ありがと$/, 'ありがとう', 'Clipped casual ありがとう.'],
  [/^おはよう$/, 'おはようございます', 'With friends; add ございます for the polite full form.'],
  [/^よろしく$/, 'よろしくお願いします', 'Casual short form; the full form adds お願いします.'],
  [/^どうも$/, 'どうもありがとうございます', 'どうも alone is a short, all-purpose "thanks / hi".'],
  [/^ん(だ|です)/, 'の (のだ / のです)', 'ん is the spoken form of の: んです = のです.'],
]

/** "Short for": only when the word's main meaning is a clipped form (not a rare later sense). */
export function abbreviationOf(e?: DictEntry): string | undefined {
  const s = e?.senses[0]
  return s && s.misc.includes('abbreviation') && s.xref?.length ? s.xref[0] : undefined
}

function shortFor(jp: string, e?: DictEntry, via?: Deinflection): Word['short'] {
  const abbr = abbreviationOf(e)
  if (abbr) return { full: abbr, note: 'Abbreviation: the casual everyday word is a clipped form of the full one.' }
  for (const [re, full, note] of CONTRACTIONS) {
    // Endings like てる only count for words not found as typed (捨てる is a real verb).
    if (!re.source.startsWith('^') && e && !via) continue
    if (re.test(jp)) return { full, note }
  }
  return undefined
}

export type Analysis = {
  words: Word[]
  jp: string
  notes: string[]
  /** The engine that actually split the sentence. */
  engine: Engine
  /** Why the engine chosen in Settings was not used, when the rules took over. */
  fallback?: string
}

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
  じゃありませんでした: 'was not (polite)',
  ではない: 'is not (written)',
  ではなかった: 'was not (written)',
  ではありませんでした: 'was not (formal)',
  かもしれません: 'might be (polite)',
  かもしれない: 'might be',
}

/** Role of the word in front of each particle. */
const BEFORE: Record<string, Role> = {
  は: 'topic', も: 'topic', が: 'topic', を: 'object',
  に: 'detail', へ: 'detail', で: 'detail', から: 'detail', まで: 'detail', と: 'detail', より: 'detail',
  の: 'other', や: 'other',
}

const KANJI = /[㐀-鿿々]/

/** Time words and adverbs that work without a particle (昨日 = "yesterday"). */
const TIME = new Set(['昨日', '今日', '明日', '今', '毎日', '毎朝', '毎晩', '今朝', '今晩', '今夜', '今年', '去年', '来年', '先週', '来週', '今週', '先月', '来月', '今月', '朝', '昼', '夜', '週末', 'いつも', '時々', 'よく', 'また', 'もう', 'まだ', 'すぐ', 'ちょっと', 'たくさん', 'とても', 'あとで', '後で', '最近', '一緒に', '全然', '少し', '本当に', '一日中', 'きのう', 'きょう', 'あした', 'いま', 'まいにち', 'ぜんぶ', '全部', 'みんな', '皆'])

/** Question words: "who / what" ones and "when / where / how" ones. */
const Q_WHAT = new Set(['何', 'なに', 'なん', '誰', 'だれ', 'どれ', 'どちら', 'どっち', 'どなた'])
const Q_DETAIL = new Set(['どこ', '何処', 'いつ', '何時', 'どう', 'いくら', 'いくつ', 'なぜ', 'どうして', 'どんな', 'どの', 'どのくらい', 'どれくらい'])

// The verbs beginners meet first; their forms win over rarer words that read the same.
const CORE_VERBS = ['いく', 'くる', 'いう', 'する', 'いる', 'ある', 'なる', 'みる', 'たべる', 'のむ', 'かう', 'よむ', 'かく', 'きく', 'はなす', 'まつ', 'つくる', 'わかる', 'おきる', 'ねる', 'かえる', 'あう', 'とる', 'でる', 'はいる', 'しる', 'すむ', 'もつ', 'あそぶ', 'およぐ', 'はたらく', 'やすむ', 'つかう', 'おしえる', 'ならう', 'わすれる', 'おぼえる', 'あける', 'しめる']
const coreRank = (kana: string) => {
  const i = CORE_VERBS.indexOf(kana)
  return i < 0 ? 0 : 10 + (CORE_VERBS.length - i) / 100
}
const commonness = (es: DictEntry[]) => Math.max(0, ...es.map((e) => Number(e.common) || 0))

/** Senses a learner should not meet first. */
export const HIDDEN_MISC = /vulgar|X-rated|archaic|obsolete|rare/
const HIDDEN_GLOSS = /\b(penis|dick|vagina|sexual intercourse|fuck)/i
export const hiddenSense = (s: DictSense) => s.misc.some((m) => HIDDEN_MISC.test(m)) || s.gloss.some((g) => HIDDEN_GLOSS.test(g))

/** Grammar nouns whose first dictionary sense is not the everyday one. */
const GLOSS_FIX: Record<string, string> = {
  ため: 'for the sake of; for; because of', こと: 'thing; matter (makes a verb a noun)', もの: 'thing; object',
  とき: 'time; when', ところ: 'place; point (about to / just did)', はず: 'should be; expected to', つもり: 'intention; plan',
  よう: 'like; as if; so that', ほう: 'side; direction (…the better)', まま: 'as it is; unchanged', うち: 'inside; while; home',
}

/**
 * Words usually written in kana whose first dictionary sense misleads a learner (あげる is listed
 * under 上げる "to raise"). Used when the word is written in kana in the sentence.
 */
const KANA_SENSE: Record<string, string> = {
  あげる: 'to give', あまり: 'not very (with a negative); too much', どうして: 'why; how', とおり: 'as; in the way that', あと: 'after; later; the rest',
  せい: 'fault; because of (something bad)', わけ: 'reason; (it means that …)', そう: 'so; like that; (I hear / looks like)', いただく: 'to receive (humble)',
  くださる: 'to give (to me; respectful)', できる: 'to be able to do; to be made', かける: 'to hang; to put on; to make (a call)', いる: 'to be (people, animals)',
}

/** A short meaning for an entry: its first ordinary sense. */
export function meaningOf(e: DictEntry): string {
  const fix = GLOSS_FIX[e.kana[0]]
  if (fix && (!e.kanji[0] || e.usuallyKana)) return fix
  const s = e.senses.find((x) => !hiddenSense(x)) ?? e.senses[0]
  return s?.gloss.slice(0, 2).join('; ') ?? ''
}

/** Of words read the same, show first those whose main reading this is, then the common ones. */
// Everyday picks among same-sounding words (うち is "home" for beginners, not "inside")
const PREFER: Record<string, string> = { うち: '家', はし: '箸', あめ: '雨', かみ: '紙', き: '木', め: '目', は: '歯', ひ: '日' }

function rankDirect(kana: string, es: DictEntry[]): DictEntry[] {
  const key = toEntryKey(kana)
  const score = (e: DictEntry) => (toEntryKey(e.kana[0]) === key ? 10 : 0) + (Number(e.common) || 0) + (PREFER[key] && e.kanji.includes(PREFER[key]) ? 5 : 0)
  return es.map((e, i) => ({ e, i, s: score(e) })).sort((a, b) => b.s - a.s || a.i - b.i).map((x) => x.e)
}

/** A number (with or without a counter) alongside what the dictionary has for the same text. */
function withNumber(counted: DictEntry, direct: DictEntry[]): DictEntry[] {
  const rest = direct.filter((e) => e.pos !== 'number')
  // A very common ordinary word that reads the same wins (にほん is 日本, not 2本)
  const word = rest.find((e) => e.common >= 5 && !/number|counter/.test(e.pos) && !e.kanji.some((k) => /^[一二三四五六七八九十百千万０-９0-9]/.test(k)))
  return word ? [...rest, counted] : [counted, ...rest]
}

export type FindOpts = {
  /** Also accept a bare ます-stem (会い in 会いに行きます); only sensible inside a sentence. */
  stem?: boolean
}

/** Find a word directly, or through its dictionary form when it is conjugated. */
export async function findWord(text: string, opts: FindOpts = {}): Promise<{ entries: DictEntry[]; via?: Deinflection }> {
  if (KANJI.test(text) || /[0-9０-９]/.test(text)) {
    const direct = await lookupForm(text)
    const counted = countedEntry(text)
    if (counted) return { entries: withNumber(counted, direct) }
    if (direct.length || !/[ぁ-ん]$/.test(text)) return { entries: direct }
    // Conjugated kanji verbs and adjectives: 食べました → 食べる, 高かった → 高い, 行って → 行く (not 行う).
    let best: { entries: DictEntry[]; via: Deinflection; score: number } | null = null
    for (const d of deinflect(text, opts)) {
      const es = (await lookupForm(d.base)).filter((e) => posFits(e.pos, d.type))
      if (!es.length) continue
      const score = commonness(es) + coreRank(es[0].kana[0]) + (d.label === 'Stem' ? -0.5 : 0)
      if (!best || score > best.score) best = { entries: es, via: d, score }
    }
    if (best) return { entries: best.entries, via: best.via }
    // Two steps, e.g. 食べられなかった → 食べられる (past negative) → 食べる (can / passive).
    for (const d of deinflect(text)) {
      if (d.type !== 'ichidan' || d.aux) continue
      for (const d2 of deinflect(d.base)) {
        if (d2.aux) continue
        const es = (await lookupForm(d2.base)).filter((e) => posFits(e.pos, d2.type))
        if (es.length) return { entries: es, via: { ...d2, label: `${d2.label}, ${d.label}`, polite: d.polite } }
      }
    }
    return { entries: [] }
  }
  // Keep ー as typed (コーヒー): toHiragana would spell the long vowel out (こうひい) and miss it
  const kana = /ー/.test(text) ? toEntryKey(text) : toHiragana(text)
  const direct = rankDirect(kana, await lookup(kana))
  const counted = countedEntry(kana)
  if (counted) return { entries: withNumber(counted, direct) }
  const steps = [...deinflect(kana, opts), ...(/てる$|でる$/.test(kana) ? deinflect(kana.slice(0, -1) + 'いる') : [])]
  // Every reading, best first: the most common word wins, and the core verbs
  // (行く, 来る, 言う, する…) beat rarer look-alikes (いきます is 行きます, not 生きます).
  let best: { entries: DictEntry[]; via: Deinflection; score: number } | null = null
  for (const d of steps) {
    const es = (await lookup(d.base)).filter((e) => posFits(e.pos, d.type))
    if (!es.length) continue
    // Core verbs in list order: いって is 行って before 言って
    const score = commonness(es) + coreRank(d.base) + (d.label === 'Stem' ? -0.5 : 0)
    if (!best || score > best.score) best = { entries: es, via: d, score }
  }
  // A plain dictionary hit wins unless a core verb form reads the same (いって is 行って, not 一手)
  // (only when the direct hit is not itself a verb or adjective, and not for can/passive/causative
  // readings: かえる stays 帰る, it is not "can buy"; nor for bare stems: あい stays 愛)
  const coreForm = best && coreRank(best.via.base) > 0 && !/^(Can|Passive|Make|Stem)/.test(best.via.label) &&
    direct.every((e) => /^noun|^number|^counter/.test(e.pos))
  if (direct.length && !coreForm) return { entries: direct }
  if (best) return { entries: best.entries, via: best.via }
  if (direct.length) return { entries: direct }
  // Two steps, e.g. はずされた → はずされる (past) → はずす (passive).
  for (const d of steps) {
    if (d.type !== 'ichidan' || d.aux) continue
    for (const d2 of deinflect(d.base)) {
      if (d2.aux) continue
      const es = (await lookup(d2.base)).filter((e) => posFits(e.pos, d2.type))
      if (es.length) return { entries: es, via: { ...d2, label: `${d2.label}, ${d.label}`, polite: d.polite } }
    }
  }
  return { entries: [] }
}

/** Reading of a conjugated kanji form: 食べました with base 食べる (たべる) → たべました. */
function readingOf(text: string, base: string, baseKana: string): string {
  // 来る changes its vowel: 来た きた, 来ない こない, 来れば くれば
  const ku = text.lastIndexOf('来')
  if (base.endsWith('来る') && ku >= 0 && baseKana.endsWith('くる')) {
    const rest = text.slice(ku + 1)
    const v = /^(な|よ|られ|させ|い$|さ)/.test(rest) ? 'こ' : /^れ/.test(rest) ? 'く' : rest === 'る' || rest.startsWith('る') ? 'く' : 'き'
    return baseKana.slice(0, -2) + v + rest
  }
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
  return input.toLowerCase().replace(/[?？.!！。、,，「」『』（）()［］[\]・／/…‥]/g, ' ').trim().split(/\s+/).filter(Boolean)
}

const PEOPLE = new Set(['友達', 'ともだち', '家族', '先生', '母', '父', '彼', '彼女', 'みんな', '誰', '妹', '弟', '姉', '兄', '子供', '友人'])
/** A word for a person (友達, 先生, 彼…), by a short list and by its first meaning. */
const isPerson = (w?: Word) => !!w && (PEOPLE.has(w.jp) || /\b(friend|person|people|mother|father|teacher|family|brother|sister|boyfriend|girlfriend|child|wife|husband|he|she|everyone|someone|boss|doctor|police)\b/.test(w.entry?.senses[0]?.gloss.join(' ') ?? ''))
const isVerbish = (w: Word) => !!w.via || /verb|adjective/.test(w.entry?.pos ?? '')
const MOTION = new Set(['いく', 'くる', 'かえる', '行く', '来る', '帰る'])

/** A word read as a bare ます-stem: 会い in 会いに行きます. */
async function asStem(w: Word): Promise<Word | null> {
  const { entries, via } = await findWord(KANJI.test(w.typed) ? w.typed : w.reading, { stem: true })
  if (via?.label !== 'Stem' || !entries[0]) return null
  const e = entries[0]
  const kana = KANJI.test(w.typed) ? readingOf(w.typed, via.base, e.kana[0]) : w.reading
  return { ...w, entry: e, via, reading: kana, jp: KANJI.test(w.typed) ? w.typed : conjugatedJp(e, kana, via), baseJp: written(e), gloss: `${meaningOf(e)} (stem: "to …")` }
}

const SMALL_NUM = new Set(['いち', 'に', 'さん', 'よん', 'よ', 'し', 'ご', 'ろく', 'なな', 'しち', 'はち', 'きゅう', 'く', 'じゅう', 'なん'])
/** "san ji", "nijuu sai", "sanbyaku en" typed with a space: one number word. */
function joinCounters(parts: string[]): string[] {
  const out: string[] = []
  for (const t of parts) {
    const prev = out.at(-1)
    if (prev !== undefined) {
      const pk = toHiragana(prev), k = toHiragana(t)
      const num = SMALL_NUM.has(pk) || (parseCounted(pk) && !parseCounted(pk)!.counter)
      if (num && !/[a-z]/.test(pk + k) && parseCounted(pk + k)?.counter) { out[out.length - 1] = prev + t; continue }
    }
    out.push(t)
  }
  return out
}

const MUST_HEAD = /(なければ|なくては|なきゃ|なくちゃ)$/
const MUST_TAIL = new Set(['ならない', 'なりません', 'いけない', 'いけません', 'ならなかった', 'なりませんでした'])
/** Helper endings typed as separate words belong to the word before: "ja arimasen" is じゃありません, "shinakereba naranai" is one "must" form. */
function joinHelpers(parts: string[]): string[] {
  const out: string[] = []
  for (const t of parts) {
    const prev = out.at(-1)
    if (prev !== undefined) {
      const pk = toHiragana(prev), k = toHiragana(t)
      if ((/^(じゃ|では)$/.test(pk) && COPULA[pk + k]) || (MUST_HEAD.test(pk) && MUST_TAIL.has(k))) { out[out.length - 1] = prev + t; continue }
    }
    out.push(t)
  }
  return out
}

/** The meaning shown for a word, with its form in brackets: "to eat (did, polite)". */
function glossWith(meaning: string, via?: Deinflection): string {
  if (!via) return meaning
  const tag = via.en ? via.en.replace(/…-?(ing|ed)/g, '-$1').replace(/\s*…\s*/g, ' ').replace(/\s+([,)])/g, '$1').replace(/\s+/g, ' ').trim() : via.label.toLowerCase()
  return `${meaning} (${tag}${via.polite && !/polite/.test(via.en) ? ', polite' : ''})`
}

const KANJI_READ: Record<string, string> = { 前: 'まえ', 何時: 'なんじ', 状: 'じょう' }

/** Clause-joining particles, as the dictionary analyser tags them. */
const JOIN_GLOSS: Record<string, string> = {
  が: '"but" (joins two sentences)', から: '"because" (after a full clause)', と: '"when / if" (after a plain verb)', けど: '"but", "although"',
  けれど: '"but", "although"', けれども: '"but", "although"', ので: '"because", "so"', のに: '"even though"', し: '"and" (listing reasons)',
  ながら: '"while"', ば: '"if"', ても: '"even if"', でも: '"even if"', たら: '"if / when"', なら: '"if (that is the case)"',
}
/** Particles beyond the beginner set, met in longer sentences. */
const MORE_PARTICLES: Record<string, string> = {
  など: '"and so on"', ほど: '"to the extent of", "about"', くらい: '"about"', ぐらい: '"about"', ばかり: '"only", "just"', こそ: 'emphasis: "this very …"',
  さえ: '"even"', でも: '"even", "… or something"', とか: '"and such"', かな: '"I wonder"', かしら: '"I wonder"', ずつ: '"each"', について: '"about"',
  によって: '"by", "depending on"', として: '"as"', という: '"called", "that says"', にとって: '"for (someone)"', に対して: '"toward", "in contrast to"',
  のみ: '"only" (written)', ので: '"because", "so"', のに: '"even though"', けれど: '"but"', けれども: '"but"', し: '"and" (listing reasons)',
  ながら: '"while"', ば: '"if"', たり: '"doing things like …" (a few examples of many)', だり: '"doing things like …" (a few examples of many)', っけ: '"…, was it?"', なあ: '"…, huh" (thinking aloud)', ねえ: '"…, right?"', による: '"by", "due to"', における: '"in", "at" (written)',
}

const MORE_COPULA: Record<string, string> = {
  なら: '"if it is …", "speaking of …"', で: '"is … and" (て-form of だ)', な: 'is (before の / ので)', だろ: 'probably (casual)', でしょ: 'probably / …, right?',
  だったら: '"if it is / was …"', でしたら: '"if it is …" (polite)', らしい: '"apparently", "it seems"', だって: '"I heard it is …"',
}
/** Set phrases the analyser cuts apart; shown whole. */
const PHRASES = new Set(['によると', 'によって', 'について', 'かどうか', 'として', 'にとって', 'に対して', 'において', 'に関して', 'にもかかわらず', 'だけでなく', 'をもって', 'ならでは', 'わけにはいかない', 'どのくらい', 'どのぐらい'])
/** Set phrases the app's dictionary does not list: shown with this meaning as one piece. */
const PHRASE_GLOSS: Record<string, { kind: 'particle' | 'copula'; gloss: string }> = {
  ならでは: { kind: 'particle', gloss: '"only (this place / person) has", "unique to"' },
  をもって: { kind: 'particle', gloss: '"as of", "by means of" (formal)' },
  わけにはいかない: { kind: 'copula', gloss: '"cannot very well (do)"; after ない: "have to"' },
}

/** Words from an engine's pieces: each one is looked up in the dictionary; nothing is taken on trust. */
async function pieceWords(pieces: Piece[]): Promise<Word[]> {
  const one = async (p: Piece): Promise<Word[]> => {
    const s = p.surface
    if (p.kind === 'mark') return []
    if (p.kind === 'particle') {
      const gloss = p.gloss ?? (p.joins ? JOIN_GLOSS[s] : undefined) ?? PARTICLE_GLOSS[s] ?? PARTICLES.find((x) => x.mark === s)?.role ?? MORE_PARTICLES[s] ?? 'particle'
      return [{ typed: s, jp: s, reading: s, role: 'particle', kind: 'particle', gloss, joins: p.joins }]
    }
    if (p.kind === 'copula') return [{ typed: s, jp: s, reading: s, role: 'action', kind: 'copula', gloss: p.gloss ?? COPULA[s] ?? MORE_COPULA[s] ?? 'is (a form of だ / です)' }]

    const kanji = KANJI.test(s) || /[0-9０-９]/.test(s)
    let lemma = p.lemma && p.lemma !== s ? p.lemma : undefined
    const same = (a: string, b: string) => toEntryKey(a) === toEntryKey(b)
    const fits = (e: DictEntry) => { const l = lemma; return !l || e.kanji.includes(l) || e.kana.some((k) => same(k, l)) }
    let { entries, via } = await findWord(s, { stem: kanji })
    let formOf = false
    if (lemma && !(via && entries.some(fits))) {
      // The engine names the dictionary form; the rule tables only get to describe the ending
      const l = lemma
      const es = KANJI.test(l) ? await lookupForm(l) : rankDirect(toEntryKey(l), await lookup(l))
      const d = deinflect(s, { stem: true }).find((x) => (same(x.base, l) || same(x.base, l + 'する')) && es.some((e) => posFits(e.pos, x.type)))
      // The analyser's own dictionary lists "can" verbs separately (話せる) and files ございます under ござる;
      // ours has 話す and ございます, which the rules found
      if (es.length || !entries.length) {
        entries = es
        via = d
        formOf = !d
      } else lemma = undefined
    }
    // 止めないで: 止める is both とめる and やめる. The engine's reading of the stem says which.
    const l0 = p.lemma
    if (via && kanji && p.reading && l0 && KANJI.test(l0)) {
      const tail = s.replace(/^.*[㐀-鿿々]/, '')
      if (p.reading.endsWith(tail)) {
        const lr = p.reading.slice(0, p.reading.length - tail.length) + l0.replace(/^.*[㐀-鿿々]/, '')
        if (!entries.some((x) => x.kana.some((k) => same(k, lr)))) {
          const alt = (await lookup(lr)).filter((x) => x.kanji.includes(l0) && posFits(x.pos, via!.type))
          if (alt.length) entries = alt
        }
      }
    }
    // A writing with two words behind it (前: まえ "front", ぜん "previous"): the engine's reading picks the word
    const plainKanji = kanji && !via && !formOf && !!p.reading
    if (plainKanji && !entries.some((x) => x.kana.some((k) => same(k, p.reading!)))) {
      const byReading = (await lookup(p.reading!)).filter((x) => x.kanji.includes(s))
      if (byReading.length) entries = [...byReading, ...entries]
    }
    // An untrusted engine may claim any lump is "a form of" some word; without proof from the verb tables it is not shown
    if (p.strict && formOf) return [{ typed: s, jp: s, reading: toEntryKey(s), role: 'other', kind: 'unknown', gloss: 'not found' }]
    const e = entries.find((x) => fits(x) && (!plainKanji || x.kana.some((k) => same(k, p.reading!)))) ?? entries.find(fits)
    if (!e) {
      if (p.parts) return (await Promise.all(p.parts.map(one))).flat()
      // A name of several words (東京大学) reads better as its parts when the rules know them all
      if (!lemma && !/person/.test(p.name ?? '') && s.length > 2) {
        const split = await trySplit(s)
        if (split) return ruleWords(split.join(' '))
      }
      // お寺, ご家族: the polite prefix and a word the dictionary does have
      if (!lemma && /^[おご御]./.test(s)) {
        const rest = await one({ kind: 'word', surface: s.slice(1) })
        if (rest.every((w) => w.kind !== 'unknown')) return [...(await one({ kind: 'word', surface: s[0] })), ...rest]
      }
      const gloss = p.name ?? (lemma ? `not in the dictionary (a form of ${lemma})` : 'not found')
      return [{ typed: s, jp: s, reading: p.reading ?? toEntryKey(s), role: 'other', kind: 'unknown', gloss }]
    }
    const meaning = meaningOf(e)
    const reading = !kanji ? toEntryKey(s)
      : via ? readingOf(s, via.base, e.kana[0])
      : formOf ? p.reading ?? s
      : e.kana[0]
    const w: Word = {
      typed: s, jp: s, reading, role: 'other', kind: 'word', entry: e, via,
      baseJp: via || formOf ? written(e) : undefined,
      gloss: via ? glossWith(meaning, via) : formOf && p.endings ? `${meaning} (${p.endings})` : meaning,
    }
    if (formOf) w.forms = `${p.endings ?? 'a form'} of ${written(e)}`
    return [w]
  }
  return (await Promise.all((await joinHelperForms(await joinPieces(pieces))).map(one))).flat()
}

/**
 * Grammar patterns that span several pieces (撮って + も + いい, 読む + こと + が + できます) are taught as
 * one form. Where the rule tables know the joined text as a helper form of the same verb, keep it whole.
 */
async function joinHelperForms(pieces: Piece[]): Promise<Piece[]> {
  const out: Piece[] = []
  for (let i = 0; i < pieces.length; i++) {
    const p = pieces[i]
    let merged: Piece | null = null
    if (p.kind === 'word' && (p.conjugates || p.lemma)) {
      const base = p.lemma ?? p.surface
      for (let n = Math.min(4, pieces.length - 1 - i); n >= 1 && !merged; n--) {
        const span = pieces.slice(i, i + n + 1)
        if (span.some((x) => x.kind === 'mark' || x.joins && x.surface !== 'から')) continue
        const joined = span.map((x) => x.surface).join('')
        const r = await findWord(joined)
        if (r.via?.aux && r.entries.some((e) => e.kanji.includes(base) || e.kana.some((k) => toEntryKey(k) === toEntryKey(base)))) {
          const rs = span.map((x) => x.reading ?? (KANJI.test(x.surface) ? null : x.surface))
          merged = { kind: 'word', surface: joined, lemma: base, conjugates: true, reading: rs.every((x) => x !== null) ? rs.join('') : undefined }
          i += n
        }
      }
    }
    out.push(merged ?? p)
  }
  return out
}

/**
 * The analyser cuts finer than a learner's dictionary: 昼 + ご飯, あの + 人, 一緒 + に. Where two
 * neighbouring plain words are one dictionary entry written exactly that way, show the entry.
 */
async function joinPieces(pieces: Piece[]): Promise<Piece[]> {
  const out: Piece[] = []
  for (let i = 0; i < pieces.length; i++) {
    const p = pieces[i]
    // に + よる + と → によると "according to"; か + どうか → かどうか "whether or not"
    let phrase = 0
    for (const n of [6, 5, 4, 3, 2]) if (!phrase && PHRASES.has(pieces.slice(i, i + n).map((x) => x.surface).join('')) && pieces.slice(i, i + n).length === n) phrase = n
    if (phrase) {
      const surface = pieces.slice(i, i + phrase).map((x) => x.surface).join('')
      const fixed = PHRASE_GLOSS[surface]
      out.push(fixed ? { kind: fixed.kind, surface, gloss: fixed.gloss } : { kind: 'word', surface })
      i += phrase - 1
      continue
    }
    if (PHRASE_GLOSS[p.surface]) { out.push({ ...p, kind: PHRASE_GLOSS[p.surface].kind, gloss: PHRASE_GLOSS[p.surface].gloss }); continue }
    const prev = out.at(-1)
    const plain = (x?: Piece) => !!x && x.kind === 'word' && !x.conjugates && !x.name
    if (plain(prev) && KANJI.test(prev!.surface + p.surface)) {
      const joined = prev!.surface + p.surface
      const adverb = p.kind === 'particle' && p.surface === 'に' && !p.joins
      if (plain(p) || adverb) {
        const es = (await lookupForm(joined)).filter((e) => e.kanji.includes(joined) && (!adverb || /adverb/.test(e.pos)))
        if (es.length) { out[out.length - 1] = { kind: 'word', surface: joined, parts: [...(prev!.parts ?? [prev!]), p] }; continue }
      }
    }
    // どこ + か, いつ + も, 何 + か: "somewhere", "always", "something" are words of their own
    if (plain(prev) && p.kind === 'particle' && /^(か|も|でも)$/.test(p.surface) && /^(どこ|いつ|だれ|誰|なに|何|どれ|どちら|どう|いくつ|いくら)$/.test(prev!.surface)) {
      const joined = prev!.surface + p.surface
      const es = KANJI.test(joined) ? await lookupForm(joined) : await lookup(joined)
      if (es.length) { out[out.length - 1] = { kind: 'word', surface: joined }; continue }
    }
    out.push(p)
  }
  return out
}

export async function analyze(input: string, engine: Engine = currentEngine()): Promise<Analysis> {
  const question = /[?？]\s*$/.test(input)
  // The dictionary analyser and the AI model only read Japanese script; anything else, and any failure, goes to the rules.
  let used: Engine = 'rules'
  let fallback: string | undefined
  let words: Word[] | null = null
  if (engine !== 'rules') {
    if (!engineCanRead(input)) fallback = 'reads Japanese script only; romaji and kana typed with spaces use the built-in rules'
    else if (engine === 'dict' && !KANJI.test(input) && (words = await ruleWords(input)).every((w) => w.kind !== 'unknown')) {
      // The analyser is trained on text with kanji and loses its way in long runs of kana (わたしはまいにち…)
      fallback = 'text with no kanji is read better by the built-in rules'
    } else {
      words = null
      const r = await piecesFor(engine, input)
      if ('pieces' in r) {
        const ws = await pieceWords(r.pieces)
        // A model's split is only kept when the dictionary recognises nearly every piece of it
        const lost = ws.filter((w) => w.kind === 'unknown').length
        if (engine === 'model' && lost > 0 && lost / ws.length > 0.2) fallback = 'the dictionary did not recognise the pieces the AI model produced'
        else { words = ws; used = engine }
      } else fallback = r.failed
    }
  }
  words ??= await ruleWords(input)
  return finish(words, question, used, fallback)
}

async function ruleWords(input: string): Promise<Word[]> {
  // Japanese typed without spaces (名前は何ですか) is split into words first.
  const parts = await splitInput(joinHelpers(joinCounters(tokens(input))))
  return Promise.all(parts.map(async (t, i): Promise<Word> => {
    // wa / o / e on their own are the particles は / を / へ
    const kana = SPOKEN[t] && i > 0 ? SPOKEN[t] : toHiragana(t)
    if (PARTICLE_SET.has(kana) && i > 0) {
      const gloss = PARTICLE_GLOSS[kana] ?? PARTICLES.find((p) => p.mark === kana)?.role ?? 'particle'
      return { typed: t, jp: kana, reading: kana, role: 'particle', kind: 'particle', gloss }
    }
    if (COPULA[kana]) return { typed: t, jp: kana, reading: kana, role: 'action', kind: 'copula', gloss: COPULA[kana] }

    let { entries, via } = await findWord(t, { stem: KANJI.test(t) })
    // A few everyday kanji whose usual reading is not the one the word index files them under
    if (KANJI_READ[t]) {
      const usual = (await lookup(KANJI_READ[t])).filter((x) => x.kanji.includes(t))
      if (usual.length) { entries = usual; via = undefined }
    }
    // Romaji with a long vowel left out (tokyo → 東京, biiru → ビール)
    if (!entries.length && /^[a-z]+$/.test(t)) {
      const fix = await correctWord(kana)
      if (fix) ({ entries, via } = await findWord(fix))
    }
    const e = entries[0]
    if (!e) return { typed: t, jp: kana, reading: kana, role: 'other', kind: 'unknown', gloss: /[a-z]/.test(kana) ? 'keep typing…' : 'not found' }
    const meaning = meaningOf(e)
    const written_ = KANJI.test(t) || /[0-9０-９]/.test(t)
    const reading = written_ ? (via ? readingOf(t, via.base, e.kana[0]) : e.kana[0]) : kana
    // Never rewrite what was typed: kana becomes kanji only when it is this word's own reading
    const ownReading = e.kana.some((k) => toEntryKey(k) === toEntryKey(kana)) || /^[a-z]+$/.test(t)
    return {
      typed: t, reading, role: 'other', kind: 'word', entry: e, via,
      // Kana typed on a Japanese keyboard stays exactly as typed; romaji is shown in its usual writing
      jp: written_ || /[ぁ-ゟ゠-ヿ]/.test(t) ? t : via ? conjugatedJp(e, kana, via) : ownReading ? written(e) : kana,
      baseJp: via ? written(e) : undefined,
      gloss: glossWith(meaning, via),
    }
  }))
}

async function finish(words: Word[], question: boolean, engine: Engine, fallback?: string): Promise<Analysis> {
  // にほん between を and a verb is 二本 ("two bottles"), not 日本
  for (let i = 1; i + 1 < words.length; i++) {
    const w = words[i], prev = words[i - 1], next = words[i + 1]
    if (w.kind !== 'word' || !/^[a-z]+$/.test(w.typed) || w.entry?.id.startsWith('num:')) continue
    if (!(prev.kind === 'particle' && /^[をが]$/.test(prev.jp) && (isVerbish(next) || /^(ください|お願いします)$/.test(next.jp)))) continue
    const n = countedEntry(w.reading)
    if (n) words[i] = { ...w, entry: n, via: undefined, baseJp: undefined, jp: n.kanji[0], gloss: n.senses[0].gloss[0] }
  }

  // A noun-looking word before に + 行く / 来る is often a ます-stem: 会いに行く = "go to meet".
  for (let i = 0; i + 2 < words.length; i++) {
    const w = words[i], go = words[i + 2]
    if (w.kind !== 'word' || w.via || words[i + 1].jp !== 'に') continue
    if (!MOTION.has(go.via?.base ?? go.entry?.kana[0] ?? '')) continue
    const s = await asStem(w)
    if (s) words[i] = s
  }

  // な between a な-adjective and a noun links them (きれいな花); it is not the sentence-end な ("huh").
  words.forEach((w, i) => {
    const prev = words[i - 1], next = words[i + 1]
    if (w.kind === 'particle' && w.jp === 'な' && next && next.kind !== 'particle' && /な-adjective/.test(prev?.entry?.pos ?? ''))
      w.gloss = 'links a な-adjective to its noun: きれいな花 = "a pretty flower"'
  })

  words.forEach((w) => {
    if (w.kind !== 'word' || !w.entry || KANJI.test(w.jp)) return
    const fix = KANA_SENSE[toEntryKey(w.via?.base ?? w.entry.kana.find((k) => toEntryKey(k) === toEntryKey(w.jp)) ?? '')]
    if (fix && !KANJI.test(w.via?.base ?? '')) w.gloss = w.gloss.replace(meaningOf(w.entry), fix)
  })

  // な straight after a plain dictionary-form verb at the end is the prohibition: 触るな = "don't touch!"
  words.forEach((w, i) => {
    const prev = words[i - 1]
    if (w.kind === 'particle' && w.jp === 'な' && i === words.length - 1 && prev?.kind === 'word' && !prev.via && /^verb/.test(prev.entry?.pos ?? ''))
      w.gloss = '"don\'t!" (a strong order not to, after the dictionary form)'
  })

  // ichidan られる is both "can" and passive. After a person + に ("by …") it is the passive: 先生に褒められた.
  words.forEach((w, i) => {
    if (!w.via || !w.entry || !/^Can/.test(w.via.label) || (w.via.type !== 'ichidan' && w.via.type !== 'kuru')) return
    const by = words.slice(0, i).some((x, j) => x.kind === 'particle' && x.jp === 'に' && isPerson(words[j - 1]))
    if (!by) return
    w.via = { ...w.via, label: w.via.label.replace(/^Can/, 'Passive'), en: 'passive: it is done to the subject' }
    w.gloss = glossWith(meaningOf(w.entry), w.via)
  })

  // Roles: a word takes its role from the particle after it; the end of the sentence is the action.
  let tail = words.length
  while (tail > 0 && (words[tail - 1].kind === 'particle' && ENDERS.has(words[tail - 1].jp))) tail--
  while (tail > 0 && words[tail - 1].kind === 'copula') tail--
  words.forEach((w) => { w.short = shortFor(w.jp, w.entry, w.via); w.forms ??= formsOf(w) })
  // 何 is read なん before で/だ/の/と and counters' sounds (何ですか), なに elsewhere (何を).
  words.forEach((w, i) => {
    const next = words[i + 1]?.reading ?? ''
    if (w.jp === '何') w.reading = /^[でだのとじ]/.test(next) ? 'なん' : 'なに'
  })
  // と joins nouns ("and") when a noun and a particle follow; otherwise it is "with" or quoting.
  // 友達と = "with a friend": with people, と usually means "with"
  const person = isPerson
  const andAt = (j: number) => {
    const next = words[j + 1], after = words[j + 2]
    return words[j]?.jp === 'と' && next?.kind === 'word' && !isVerbish(next) && after?.kind === 'particle' && after.jp !== 'と' && !(person(words[j - 1]) && after.jp !== 'が' && after.jp !== 'は')
  }
  words.forEach((w, j) => {
    if (w.kind !== 'particle' || w.jp !== 'と' || w.joins) return
    const next = words[j + 1]
    if (andAt(j)) w.gloss = '"and" (joins two nouns)'
    else if (next && /^(いう|おもう|言う|思う|かく|書く|もうす|申す|よぶ|呼ぶ|きく|聞く|かんがえる|考える|こたえる|答える|つたえる|伝える)$/.test(next.via?.base ?? next.entry?.kana[0] ?? '')) w.gloss = 'quote marker: "…" / that …'
    else w.gloss = '"with" (together with someone)'
  })

  const pending = new Set<number>()
  words.forEach((w, i) => {
    if (w.kind === 'particle' || w.kind === 'copula') return
    const next = words[i + 1]
    const pos = w.entry?.pos ?? ''
    // 行きますが、… / 高いから、… : the word before a clause-joining particle is that clause's predicate
    if (next?.kind === 'particle' && next.joins && isVerbish(w)) w.role = 'action'
    else if (next?.kind === 'particle' && !next.joins && BEFORE[next.jp] && !(ENDERS.has(next.jp) && i + 1 >= tail)) {
      w.role = BEFORE[next.jp]
      // 私の本を / 犬と猫が: the word takes the role of the noun it belongs to
      if (next.jp === 'の' || next.jp === 'や' || andAt(i + 1)) pending.add(i)
    } else if (i === tail - 1) {
      // The predicate: a verb is the action; a noun or adjective before です describes the topic.
      if (/^number/.test(pos)) { w.role = 'detail'; w.roleLabel = 'How many / how much' }
      else if (Q_WHAT.has(w.jp)) { w.role = 'topic'; w.roleLabel = 'Who / what? (question word)' }
      else if (Q_DETAIL.has(w.jp)) { w.role = 'detail'; w.roleLabel = 'When / where / how? (question word)' }
      else {
        w.role = 'action'
        const verb = (w.via && w.via.type !== 'adj-i') || /^verb/.test(pos)
        if (!verb && w.kind === 'word') w.roleLabel = 'Description (… is)'
      }
    }
    // A noun right before する is part of the action (勉強 + しました).
    else if (next?.kind === 'word' && (next.entry?.kana[0] === 'する' || next.via?.base === 'する')) w.role = 'action'
    else if (/^number/.test(pos)) { w.role = 'detail'; w.roleLabel = 'How many / how much' }
    else if (TIME.has(w.jp) || /adverb/.test(pos)) w.role = 'detail'
    else if (Q_DETAIL.has(w.jp)) w.role = 'detail'
    // Greetings and interjections at the start: calling out
    else if (i === 0 && /interjection|expression/.test(pos)) w.role = 'other'
    else if (w.kind === 'unknown') w.role = 'other'
    else pending.add(i)
  })
  // Modifiers (この, 高い, 私の, 犬と) share the role of the noun they belong to; anything else is a detail.
  for (let i = words.length - 1; i >= 0; i--) {
    if (!pending.has(i)) continue
    const head = words.slice(i + 1).find((x) => x.kind === 'word' || x.kind === 'unknown')
    const keep = words[i + 1]?.kind === 'particle' && BEFORE[words[i + 1].jp] && words[i + 1].jp !== 'の' && words[i + 1].jp !== 'や' && !andAt(i + 1)
    if (keep) continue
    words[i].role = head && ['topic', 'object', 'detail'].includes(head.role) && head.role !== 'action' ? head.role : 'detail'
  }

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
  return { words, jp, notes, engine, fallback }
}

/** A word-by-word literal gloss: "name · (topic) · what · is · ?". */
export function literalGloss(a: Analysis): string {
  const PART: Record<string, string> = {
    は: '(topic)', が: '(subject)', を: '(object)', に: 'to / at', で: 'at / by', へ: 'toward', の: "'s", と: 'and / with', も: 'also',
    か: '?', から: 'from', まで: 'until', ね: 'right?', よ: '!', や: 'and', より: 'than', けど: 'but', だけ: 'only', しか: 'only',
  }
  return a.words.map((w) => {
    if (w.kind === 'particle') return w.jp === 'と' && /^"and"/.test(w.gloss) ? 'and' : w.jp === 'な' && /^links/.test(w.gloss) ? '(describing)' : PART[w.jp] ?? w.jp
    if (w.kind === 'copula') return w.gloss.replace(/\s*\(.*\)$/, '')
    if (w.kind === 'unknown') return w.jp
    if (w.entry?.id.startsWith('num:')) return w.gloss.split(';')[0]
    const g = w.gloss.split(/[;(]/)[0].replace(/^to be /, 'be ').replace(/^to /, '').trim()
    // Conjugated words keep their tag: "buy (did, polite)"
    const tag = w.via ? w.gloss.match(/\(([^()]*)\)$/)?.[1] : undefined
    return (g || w.jp) + (tag ? ` (${tag})` : '')
  }).join(' · ')
}

function typeOf(pos: string): WordType | null {
  if (/ichidan/.test(pos)) return 'ichidan'
  if (/godan/.test(pos)) return 'godan'
  if (/verb \(する\)/.test(pos)) return 'suru'
  if (/くる/.test(pos)) return 'kuru'
  if (/^い-adjective/.test(pos)) return 'adj-i'
  if (/^な-adjective/.test(pos)) return 'adj-na'
  return null
}

/** One line on how a word relates to its other forms. */
export function formsOf(w: Pick<Word, 'jp' | 'kind' | 'entry' | 'via'>): string | undefined {
  if (w.kind === 'copula') return COPULA_FORMS[w.jp]
  const e = w.entry
  if (!e || w.kind !== 'word' || e.id.startsWith('num:')) return undefined
  const type = w.via?.type ?? typeOf(e.pos)
  if (!type) return undefined
  const base = w.via?.base ?? e.kana[0]
  // Nouns that take する (勉強 → 勉強する) conjugate through する.
  const full = type === 'suru' && !base.endsWith('する') ? base + 'する' : base
  const all = conjugate(full, type) ?? []
  const show = (kana: string) => conjugatedJp(e, kana, { base, type })
  const baseJp = KANJI.test(base) ? full : show(full)
  if (w.via) {
    const v = w.via
    const name = formName(v.label, v.polite)
    if (v.aux) {
      const other = v.aux.pair && w.jp.endsWith(v.aux.tail) ? w.jp.slice(0, -v.aux.tail.length) + v.aux.pair : ''
      return `${name} of ${baseJp}${other ? ` · ${v.polite ? 'casual' : 'polite'}: ${other}` : ''}`
    }
    const partner = v.label.includes(',') ? undefined : all.find((f) => f.label === v.label && !!f.polite !== v.polite)
    return `${name} of ${baseJp}${partner ? ` · ${partner.polite ? 'polite' : 'casual'}: ${KANJI.test(base) ? partner.jp : show(partner.jp)}` : ''}`
  }
  if (type === 'adj-na') {
    const b = written(e)
    return `な-adjective · polite: ${b}です · past: ${b}だった · not: ${b}じゃない · before a noun: ${b}な`
  }
  if (type === 'adj-i') {
    const past = all.find((f) => f.label === 'Past' && !f.polite)
    const neg = all.find((f) => f.label === 'Negative' && !f.polite)
    return `い-adjective · polite: ${baseJp}です${past ? ` · past: ${show(past.jp)}` : ''}${neg ? ` · not: ${show(neg.jp)}` : ''}`
  }
  const polite = all.find((f) => f.label === 'Present' && f.polite)
  const past = all.find((f) => f.label === 'Past' && !f.polite)
  return `${polite ? `polite: ${show(polite.jp)} · ` : ''}plain: ${baseJp} (dictionary form)${past ? ` · past: ${show(past.jp)}` : ''}`
}

const glossCache = new Map<string, Promise<string>>()
/**
 * Short meaning of one part of a sentence, for hover glosses. Uses the written form first, so
 * 暑かった is "hot", not あつかった "dealt with"; conjugated forms use their verb's meaning.
 */
export function glossFor(jp: string, reading?: string): Promise<string> {
  const key = `${jp}|${reading ?? ''}`
  let p = glossCache.get(key)
  if (!p) {
    p = (async () => {
      // Grammar words are not looked up (の is "'s", not 野 "field")
      if (COPULA[jp]) return COPULA[jp].replace(/\s*\(.*\)$/, '')
      if (PARTICLE_SET.has(jp)) return PARTICLE_GLOSS[jp]?.replace(/\s*\(.*\)$/, '') ?? (PARTICLES.find((x) => x.mark === jp)?.role ?? 'particle')
      if (jp === 'ん') return "(explaining: it's that…)"
      let found = await findWord(jp, { stem: KANJI.test(jp) })
      if (!found.entries.length && reading && reading !== jp) found = await findWord(reading)
      const e = found.entries.find((x) => x.kanji.some((k) => k[0] === jp[0])) ?? found.entries[0]
      return e ? meaningOf(e).split(';')[0].trim() : ''
    })().catch(() => '')
    glossCache.set(key, p)
  }
  return p
}
