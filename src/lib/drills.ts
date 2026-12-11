// Logic for the drill-style Practice tabs: conjugation answers + explanations,
// readings for times / dates / counters, seeded randomness, and kana diffs.
import { toHiragana } from 'wanakana'
import { conjugate, type Form, type WordType } from './conjugate'
import { COUNTERS, NATIVE, numberToJapanese } from './numbers'
import { toHira, type DrillWord } from '../data/practice-drills'

// =====================================================================
// Conjugation
// =====================================================================
export type FormKey = 'masu' | 'neg' | 'past' | 'pastneg' | 'te' | 'pot' | 'vol' | 'pass' | 'caus' | 'ba' | 'tara'

export const FORM_INFO: Record<FormKey, { title: string; jp: string; en: string }> = {
  masu: { title: 'Polite (ます / です)', jp: 'ます形', en: 'polite present' },
  neg: { title: 'Negative', jp: 'ない形', en: "plain negative: don't / isn't" },
  past: { title: 'Past', jp: 'た形', en: 'plain past: did / was' },
  pastneg: { title: 'Past negative', jp: 'なかった形', en: "plain past negative: didn't / wasn't" },
  te: { title: 'て-form', jp: 'て形', en: 'links actions; + ください = please' },
  pot: { title: 'Potential', jp: '可能形', en: 'can do' },
  vol: { title: 'Volitional', jp: '意向形', en: "let's / I'll" },
  pass: { title: 'Passive', jp: '受身形', en: 'is done (to someone)' },
  caus: { title: 'Causative', jp: '使役形', en: 'make / let someone do' },
  ba: { title: 'Conditional ば', jp: 'ば形', en: 'if' },
  tara: { title: 'Conditional たら', jp: 'たら形', en: 'if / when' },
}

export const FORM_KEYS = Object.keys(FORM_INFO) as FormKey[]

export type Answer = { jp: string; kana: string; alts: string[] }

const find = (forms: Form[] | null, label: string, polite = false) => forms?.find((f) => f.label === label && !!f.polite === polite)?.jp ?? ''

function verbType(w: DrillWord): WordType {
  if (w.group === 'irregular') return w.kana.endsWith('くる') ? 'kuru' : 'suru'
  return w.group === 'ichidan' ? 'ichidan' : w.group === 'godan' ? 'godan' : 'adj-i'
}

/** Every form this word has, written normally (jp) and in kana, plus other accepted kana answers. */
export function drillForms(w: DrillWord): Partial<Record<FormKey, Answer>> {
  const out: Partial<Record<FormKey, Answer>> = {}
  if (w.group === 'adj-na') {
    const mk = (end: string, alts: string[] = []): Answer => ({ jp: w.jp + end, kana: w.kana + end, alts: alts.map((a) => w.kana + a) })
    out.masu = mk('です'); out.neg = mk('じゃない', ['ではない']); out.past = mk('だった'); out.pastneg = mk('じゃなかった', ['ではなかった'])
    out.te = mk('で'); out.ba = mk('なら', ['ならば']); out.tara = mk('だったら')
    return out
  }
  const type = verbType(w)
  const fj = conjugate(w.jp, type), fk = conjugate(w.kana, type)
  const pair = (label: string, polite = false): Answer => ({ jp: find(fj, label, polite), kana: find(fk, label, polite), alts: [] })
  if (type === 'adj-i') {
    out.masu = pair('Present', true); out.neg = pair('Negative'); out.past = pair('Past'); out.pastneg = pair('Past negative')
    out.te = pair('て-form'); out.ba = pair('If')
    const past = pair('Past')
    out.tara = { jp: past.jp + 'ら', kana: past.kana + 'ら', alts: [] }
    return out
  }
  out.masu = pair('Present', true); out.neg = pair('Negative'); out.past = pair('Past'); out.pastneg = pair('Past negative')
  out.te = pair('て-form'); out.pot = pair('Can'); out.vol = pair("Let's"); out.pass = pair('Passive'); out.caus = pair('Make / let'); out.ba = pair('If')
  const past = pair('Past')
  out.tara = { jp: past.jp + 'ら', kana: past.kana + 'ら', alts: [] }
  // ら-dropped potential (食べれる, これる) is everyday speech: accept it.
  if (type === 'ichidan' || type === 'kuru') out.pot!.alts.push(out.pot!.kana.replace(/られる$/, 'れる'))
  // 分かる already means "can understand": its potential, volitional and passive aren't used.
  if (w.kana === 'わかる') { delete out.pot; delete out.vol; delete out.pass; delete out.caus }
  return out
}

const GODAN_RULE: Partial<Record<FormKey, string>> = {
  masu: 'Godan: change the last sound to its い-row partner, then add ます (飲む → 飲み → 飲みます).',
  neg: 'Godan: change the last sound to its あ-row partner + ない (飲む → 飲まない). Verbs ending in う use わ: 買う → 買わない. ある → ない.',
  past: 'Godan past follows the て-form sound change with た/だ: う・つ・る → った, む・ぶ・ぬ → んだ, く → いた, ぐ → いだ, す → した. 行く → 行った.',
  pastneg: 'Make the ない form, then change ない → なかった.',
  te: 'Godan て-form: う・つ・る → って, む・ぶ・ぬ → んで, く → いて, ぐ → いで, す → して. The one exception: 行く → 行って.',
  pot: 'Godan: last sound → its え-row partner + る (飲む → 飲める). The result is an ichidan verb.',
  vol: 'Godan: last sound → its お-row partner + う (飲む → 飲もう).',
  pass: 'Godan: last sound → its あ-row partner + れる (飲む → 飲まれる; う → わ: 買われる).',
  caus: 'Godan: last sound → its あ-row partner + せる (飲む → 飲ませる; う → わ: 買わせる).',
  ba: 'Godan: last sound → its え-row partner + ば (飲む → 飲めば).',
  tara: 'Take the past form and add ら (飲んだ → 飲んだら).',
}
const ICHIDAN_RULE: Partial<Record<FormKey, string>> = {
  masu: 'Ichidan: drop る, add ます (食べる → 食べます).',
  neg: 'Ichidan: drop る, add ない.',
  past: 'Ichidan: drop る, add た.',
  pastneg: 'Ichidan: drop る, add なかった.',
  te: 'Ichidan: drop る, add て. No sound changes.',
  pot: 'Ichidan: drop る, add られる. In speech people often drop the ら (食べれる); both are accepted here.',
  vol: 'Ichidan: drop る, add よう.',
  pass: 'Ichidan: drop る, add られる (looks the same as the potential).',
  caus: 'Ichidan: drop る, add させる.',
  ba: 'Ichidan: change る to れば.',
  tara: 'Ichidan: drop る, add たら.',
}
const SURU_RULE: Partial<Record<FormKey, string>> = {
  masu: 'する → します', neg: 'する → しない', past: 'する → した', pastneg: 'する → しなかった', te: 'する → して',
  pot: 'する has no regular potential: use できる.', vol: 'する → しよう', pass: 'する → される', caus: 'する → させる', ba: 'する → すれば', tara: 'する → したら',
}
const KURU_RULE: Partial<Record<FormKey, string>> = {
  masu: 'くる → きます (the vowel changes!)', neg: 'くる → こない', past: 'くる → きた', pastneg: 'くる → こなかった', te: 'くる → きて',
  pot: 'くる → こられる (spoken: これる)', vol: 'くる → こよう', pass: 'くる → こられる', caus: 'くる → こさせる', ba: 'くる → くれば', tara: 'くる → きたら',
}
const I_RULE: Partial<Record<FormKey, string>> = {
  masu: 'い-adjectives just add です.', neg: 'Change the final い to くない.', past: 'Change the final い to かった.',
  pastneg: 'Change the final い to くなかった.', te: 'Change the final い to くて.', ba: 'Change the final い to ければ.', tara: 'Change the final い to かったら.',
}
const NA_RULE: Partial<Record<FormKey, string>> = {
  masu: 'な-adjectives work like nouns: add です.', neg: 'Add じゃない (more formal: ではない).', past: 'Add だった.',
  pastneg: 'Add じゃなかった (formal: ではなかった).', te: 'Add で.', ba: 'Add なら (or ならば).', tara: 'Add だったら.',
}

export function explain(w: DrillWord, key: FormKey): string {
  if (w.group === 'adj-na') return NA_RULE[key] ?? ''
  if (w.group === 'adj-i') return (I_RULE[key] ?? '') + (w.kana === 'いい' ? ' いい is irregular: it uses よ- (よくない, よかった).' : '')
  if (w.group === 'irregular') {
    const kuru = w.kana.endsWith('くる')
    const rule = (kuru ? KURU_RULE : SURU_RULE)[key] ?? ''
    return w.kana === 'する' || w.kana === 'くる' ? rule : `It ends in する, so it changes like する: ${rule}.`
  }
  if (w.group === 'ichidan') return ICHIDAN_RULE[key] ?? ''
  if (w.kana === 'ある' && key === 'neg') return 'ある is special: its negative is just ない.'
  return GODAN_RULE[key] ?? ''
}

/** Forms that exist for this group (adjectives have no potential/passive etc.). */
export const formsFor = (w: DrillWord): FormKey[] => Object.keys(drillForms(w)) as FormKey[]

/** Is the typed answer (romaji, kana or kanji) one of the accepted ones? */
export function checkTyped(input: string, a: Answer): boolean {
  const raw = input.replace(/[\s。、.,!?！？]/g, '')
  if (!raw) return false
  if (raw === a.jp) return true
  const h = toHira(toHiragana(raw.toLowerCase()))
  return h === a.kana || a.alts.includes(h)
}

// =====================================================================
// Numbers, times, dates, counters
// =====================================================================
const HOURS = ['', 'いちじ', 'にじ', 'さんじ', 'よじ', 'ごじ', 'ろくじ', 'しちじ', 'はちじ', 'くじ', 'じゅうじ', 'じゅういちじ', 'じゅうにじ']
const MIN_ONES: string[][] = [[], ['いっぷん'], ['にふん'], ['さんぷん'], ['よんぷん'], ['ごふん'], ['ろっぷん'], ['ななふん', 'しちふん'], ['はっぷん', 'はちふん'], ['きゅうふん']]
const TENS = ['', 'じゅう', 'にじゅう', 'さんじゅう', 'よんじゅう', 'ごじゅう']

export function hourReading(h: number) { return HOURS[h] }

/** All accepted readings for a number of minutes (1–59); the first is the most common. */
export function minuteReadings(m: number): string[] {
  const t = Math.floor(m / 10), o = m % 10
  if (o === 0) {
    const base = t === 1 ? '' : TENS[t].replace(/じゅう$/, '')
    const r = [base + 'じゅっぷん', base + 'じっぷん']
    return t === 3 ? [...r, 'はん'] : r
  }
  return MIN_ONES[o].map((x) => TENS[t] + x)
}

export function timeReadings(h: number, m: number): string[] {
  return m === 0 ? [HOURS[h]] : minuteReadings(m).map((x) => HOURS[h] + x)
}

export function timeNote(h: number, m: number): string {
  const notes: string[] = []
  if (h === 4) notes.push('4時 is よじ (not よんじ).')
  if (h === 7) notes.push('7時 is しちじ (なな is not used here).')
  if (h === 9) notes.push('9時 is くじ (not きゅうじ).')
  const o = m % 10
  if (m) {
    if (o === 0) notes.push('10 minutes is じゅっぷん (also じっぷん); 30 minutes can also be はん, "half".')
    else if ([1, 6, 8].includes(o)) notes.push('Minutes ending in 1, 6 and 8 double the sound: いっぷん, ろっぷん, はっぷん.')
    else if ([3, 4].includes(o)) notes.push('After 3 and 4, ふん becomes ぷん: さんぷん, よんぷん.')
    else notes.push('2, 5, 7 and 9 keep ふん: にふん, ごふん, ななふん, きゅうふん.')
  }
  return notes.join(' ')
}

const MONTHS = ['', 'いちがつ', 'にがつ', 'さんがつ', 'しがつ', 'ごがつ', 'ろくがつ', 'しちがつ', 'はちがつ', 'くがつ', 'じゅうがつ', 'じゅういちがつ', 'じゅうにがつ']
const DAY_SPECIAL: Record<number, string> = {
  1: 'ついたち', 2: 'ふつか', 3: 'みっか', 4: 'よっか', 5: 'いつか', 6: 'むいか', 7: 'なのか', 8: 'ようか', 9: 'ここのか', 10: 'とおか',
  14: 'じゅうよっか', 17: 'じゅうしちにち', 19: 'じゅうくにち', 20: 'はつか', 24: 'にじゅうよっか', 27: 'にじゅうしちにち', 29: 'にじゅうくにち',
}

export function dayReading(d: number) { return DAY_SPECIAL[d] ?? numberToJapanese(d)!.reading + 'にち' }
export function monthReading(m: number) { return MONTHS[m] }

export function dateNote(m: number, d: number): string {
  const notes: string[] = []
  if ([4, 7, 9].includes(m)) notes.push(`${m}月 is ${MONTHS[m]}.`)
  if (d <= 10) notes.push('Days 1–10 use old Japanese numbers: ついたち, ふつか, みっか, よっか, いつか, むいか, なのか, ようか, ここのか, とおか.')
  else if (d === 20) notes.push('The 20th is special: はつか.')
  else if (d === 14 || d === 24) notes.push('14th and 24th end in よっか, like the 4th.')
  else notes.push('Other days are number + にち (7 → しち, 9 → く).')
  return notes.join(' ')
}

export type CounterDef = { suffix: string; for: string; readings: string[][]; note: string }

/** Counters 1–10: the ones in numbers.ts plus つ, 回 and 階. */
export const DRILL_COUNTERS: CounterDef[] = [
  { suffix: 'つ', for: 'things (general)', readings: NATIVE.map((r) => [r]), note: 'つ uses the old Japanese numbers: ひとつ, ふたつ, みっつ… and 10 is just とお.' },
  ...COUNTERS.map((c) => ({
    suffix: c.suffix, for: c.for, readings: c.r.map((r) => [r, ...(r.startsWith('じゅっ') ? [r.replace('じゅっ', 'じっ')] : [])]),
    note: {
      人: '1 and 2 people are special: ひとり, ふたり. 4 is よにん.',
      個: '1, 6, 8 and 10 double the sound: いっこ, ろっこ, はっこ, じゅっこ.',
      本: 'ほん → ぽん after 1, 6, 8, 10 (いっぽん) and → ぼん after 3 (さんぼん).',
      枚: 'まい never changes: いちまい, にまい, さんまい…',
      杯: 'はい → ぱい after 1, 6, 8, 10 (いっぱい) and → ばい after 3 (さんばい).',
      匹: 'ひき → ぴき after 1, 6, 8, 10 (いっぴき) and → びき after 3 (さんびき).',
    }[c.suffix] ?? '',
  })),
  { suffix: '回', for: 'times (how often)', readings: [['いっかい'], ['にかい'], ['さんかい'], ['よんかい'], ['ごかい'], ['ろっかい'], ['ななかい'], ['はっかい', 'はちかい'], ['きゅうかい'], ['じゅっかい', 'じっかい']], note: '1, 6, 8 and 10 double the sound: いっかい, ろっかい, はっかい, じゅっかい.' },
  { suffix: '階', for: 'floors of a building', readings: [['いっかい'], ['にかい'], ['さんがい', 'さんかい'], ['よんかい'], ['ごかい'], ['ろっかい'], ['ななかい'], ['はっかい', 'はちかい'], ['きゅうかい'], ['じゅっかい', 'じっかい']], note: 'Like 回, but the 3rd floor is usually さんがい.' },
]

export const numberReading = (n: number) => numberToJapanese(n)!.reading

/** 35000 → "35,000" */
export const commas = (n: number) => n.toLocaleString('en-US')

/** Pull the digits out of what the learner typed ("4:10" → [4, 10]). Full-width digits work too. */
export function digitsIn(s: string): number[] {
  const half = s.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/[,，]/g, '')
  return (half.match(/\d+/g) ?? []).map(Number)
}

// =====================================================================
// Seeded randomness (daily challenge: the same questions for everyone)
// =====================================================================
export function seededRandom(seed: string): () => number {
  let h = 1779033703 ^ seed.length
  for (let i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19) }
  let a = h >>> 0
  return () => { // mulberry32
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function shuffleWith<T>(items: readonly T[], rnd: () => number): T[] {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}

// =====================================================================
// Kana comparison and diffs
// =====================================================================
const PUNCT = /[\s。、，,．.！!？?「」『』（）()…・〜~"']/g

/** Hiragana with punctuation and spaces removed. */
export const kanaKey = (s: string) => toHira(s).replace(PUNCT, '')

function lcsTable(a: string[], b: string[]) {
  const t = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0))
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) t[i][j] = a[i] === b[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1])
  return t
}

/** 0–1: how much of the two strings line up (by characters). */
export function similarity(x: string, y: string): number {
  const a = [...x], b = [...y]
  if (!a.length && !b.length) return 1
  return (2 * lcsTable(a, b)[0][0]) / (a.length + b.length)
}

export type DiffPart = { text: string; kind: 'same' | 'missing' | 'extra' }

/** Character diff of what was typed against the target: missing = in target only, extra = typed only. */
export function diffKana(target: string, typed: string): DiffPart[] {
  const a = [...target], b = [...typed], t = lcsTable(a, b)
  const out: DiffPart[] = []
  const push = (text: string, kind: DiffPart['kind']) => {
    const last = out.at(-1)
    if (last?.kind === kind) last.text += text
    else out.push({ text, kind })
  }
  let i = 0, j = 0
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { push(a[i], 'same'); i++; j++ }
    else if (t[i + 1][j] >= t[i][j + 1]) push(a[i++], 'missing')
    else push(b[j++], 'extra')
  }
  while (i < a.length) push(a[i++], 'missing')
  while (j < b.length) push(b[j++], 'extra')
  return out
}
