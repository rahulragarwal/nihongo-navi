import { conjugate, isStateVerb, type WordType } from './conjugate'

export type Deinflection = {
  /** Dictionary form in kana (or as written, for kanji input), e.g. たべる. */
  base: string
  type: WordType
  /** e.g. 'Past', 'Negative', 'Must'; see formName for how it reads in a sentence. */
  label: string
  polite: boolean
  en: string
  /** Set for helper endings stacked on a form (〜なければならない, 〜ている, 〜たい…). */
  aux?: {
    /** The ending as typed, e.g. 'なければなりません'. */
    tail: string
    /** The same ending at the other politeness level (なければならない), when there is one. */
    pair?: string
  }
}

const ENDINGS = ['る', 'う', 'く', 'ぐ', 'す', 'つ', 'ぬ', 'ぶ', 'む', 'い']
const TYPES: WordType[] = ['ichidan', 'godan', 'adj-i']

/** How each form label reads in "the ___ of 行く". */
const FORM_NAMES: Record<string, string> = {
  Present: 'present form', Negative: 'negative form', Past: 'past form', 'Past negative': 'past negative form',
  "Let's": '"let\'s" form (volitional)', 'て-form': 'て-form', 'Doing now': '〜ている form ("is …ing")',
  State: '〜ている form (a state: "has …-ed")', 'Want to': '〜たい form ("want to")', Can: 'potential form ("can")',
  If: 'ば form ("if")', Passive: 'passive form', 'Make / let': 'causative form ("make / let")', Command: 'command form',
  Stem: 'ます-stem', Must: '"must" form (〜なければならない)', 'Must not': '"must not" form (〜てはいけない)',
  'May': '"may" form (〜てもいい)', Please: '"please" form (〜てください)', "Please don't": '"please don\'t" form (〜ないでください)',
  'Was doing': '〜ていた form ("was …ing")', 'Not doing': '〜ていない form ("is not …ing / hasn\'t …")',
  'Past state': '〜ていた form ("had …-ed")', 'Have done': '〜たことがある form (experience: "have …-ed")',
  'Never done': '〜たことがない form ("have never …")', Intend: 'つもり form ("intend to")', Might: 'かもしれない form ("might")',
  Probably: 'でしょう form ("probably")', 'Want to (not)': '〜たくない form ("don\'t want to")', 'Wanted to': '〜たかった form ("wanted to")',
  'Try': '〜てみる form ("try …ing")', 'End up': '〜てしまう form ("end up / completely")', 'In advance': '〜ておく form ("do in advance")',
  'Had better': '〜たほうがいい form ("had better")', 'If / when': 'たら form ("if / when")', While: 'ながら form ("while")',
  'Do it': 'なさい form (an instruction)', Without: '〜ないで form ("without …ing")', 'Too much': '〜すぎる form ("too much")',
  'After': '〜てから form ("after …ing")', 'Can (こと)': '〜ことができる form ("can")', 'Not and': '〜なくて form',
}

/** "polite past form", "〜ている form ("is …ing")": how to name a form in running text. */
export function formName(label: string, polite = false): string {
  const name = label.split(', ').map((l) => FORM_NAMES[l] ?? `${l.toLowerCase()} form`).join(', from the ')
  return polite && !/polite/.test(name) ? `polite ${name}` : name
}

type Aux = { tail: string; on: 'neg' | 'te' | 'stem' | 'ta' | 'plain'; label: string; en: string; polite?: boolean; pair?: string }

// The て-form helpers: ている and friends.
const TE_IRU: [string, 'now' | 'past' | 'not', boolean, string?][] = [
  ['いる', 'now', false, 'います'], ['います', 'now', true, 'いる'], ['いた', 'past', false, 'いました'], ['いました', 'past', true, 'いた'],
  ['いない', 'not', false, 'いません'], ['いません', 'not', true, 'いない'], ['いなかった', 'not', false, 'いませんでした'],
  ['いませんでした', 'not', true, 'いなかった'], ['る', 'now', false, 'ます'], ['ます', 'now', true, 'る'], ['た', 'past', false, 'ました'],
  ['ました', 'past', true, 'た'], ['ない', 'not', false, 'ません'], ['いて', 'now', false],
]

const AUX: Aux[] = [
  // Must: on the ない form
  ...([['なければなりません', 'なければならない'], ['なければならない', 'なければなりません'], ['なければいけません', 'なければいけない'],
    ['なければいけない', 'なければいけません'], ['なくてはいけません', 'なくてはいけない'], ['なくてはいけない', 'なくてはいけません'],
    ['なくてはなりません', 'なくてはならない'], ['なくてはならない', 'なくてはなりません'], ['なきゃいけない'], ['なきゃならない'], ['なきゃ'], ['なくちゃ'],
    ['なければならなかった'], ['なければなりませんでした']] as [string, string?][])
    .map(([tail, pair]): Aux => ({ tail, on: 'neg', label: 'Must', en: /かった|でした/.test(tail) ? 'had to …' : 'have to …, must …', polite: /ません/.test(tail), pair })),
  { tail: 'ないでください', on: 'neg', label: "Please don't", en: "please don't …", polite: true, pair: 'ないで' },
  { tail: 'ないで', on: 'neg', label: 'Without', en: "without …ing / don't … (casual request)" },
  { tail: 'なくて', on: 'neg', label: 'Not and', en: "not …, and / because (I) don't …" },
  { tail: 'ないつもりです', on: 'neg', label: 'Intend', en: 'intend not to …', polite: true, pair: 'ないつもりだ' },
  { tail: 'ないつもり', on: 'neg', label: 'Intend', en: 'intend not to …' },
  { tail: 'ないほうがいいです', on: 'neg', label: 'Had better', en: "had better not …", polite: true, pair: 'ないほうがいい' },
  { tail: 'ないほうがいい', on: 'neg', label: 'Had better', en: "had better not …", pair: 'ないほうがいいです' },
  { tail: 'なかったら', on: 'neg', label: 'If / when', en: "if (I) don't …" },
  // て-form helpers
  { tail: 'ください', on: 'te', label: 'Please', en: 'please …', polite: true },
  { tail: 'くださいませんか', on: 'te', label: 'Please', en: 'could you please …?', polite: true },
  { tail: 'もいいです', on: 'te', label: 'May', en: 'may …, it is OK to …', polite: true, pair: 'もいい' },
  { tail: 'もいい', on: 'te', label: 'May', en: 'may …, it is OK to …', pair: 'もいいです' },
  { tail: 'はいけません', on: 'te', label: 'Must not', en: 'must not …', polite: true, pair: 'はいけない' },
  { tail: 'はいけない', on: 'te', label: 'Must not', en: 'must not …', pair: 'はいけません' },
  { tail: 'はだめです', on: 'te', label: 'Must not', en: "must not … (you can't)", polite: true, pair: 'はだめ' },
  { tail: 'はだめ', on: 'te', label: 'Must not', en: "must not … (you can't)", pair: 'はだめです' },
  { tail: 'から', on: 'te', label: 'After', en: 'after …ing' },
  ...([['しまう', false, 'しまいます'], ['しまいます', true, 'しまう'], ['しまった', false, 'しまいました'], ['しまいました', true, 'しまった']] as [string, boolean, string][])
    .map(([tail, polite, pair]): Aux => ({ tail, on: 'te', label: 'End up', en: /た$/.test(tail) ? 'ended up …ing / finished …ing' : 'end up …ing / finish …ing', polite, pair })),
  ...([['みる', false, 'みます'], ['みます', true, 'みる'], ['みた', false, 'みました'], ['みました', true, 'みた'], ['みたい', false, 'みたいです'], ['みたいです', true, 'みたい']] as [string, boolean, string][])
    .map(([tail, polite, pair]): Aux => ({ tail, on: 'te', label: 'Try', en: /たい/.test(tail) ? 'want to try …ing' : /た$/.test(tail) ? 'tried …ing' : 'try …ing', polite, pair })),
  ...([['おく', false, 'おきます'], ['おきます', true, 'おく'], ['おいた', false, 'おきました'], ['おきました', true, 'おいた']] as [string, boolean, string][])
    .map(([tail, polite, pair]): Aux => ({ tail, on: 'te', label: 'In advance', en: '… in advance / leave …ed', polite, pair })),
  // Want to: on the ます-stem
  ...([['たい', 'Want to', 'want to …', false, 'たいです'], ['たいです', 'Want to', 'want to …', true, 'たい'], ['たくない', 'Want to (not)', "don't want to …", false, 'たくないです'],
    ['たくないです', 'Want to (not)', "don't want to …", true, 'たくない'], ['たくありません', 'Want to (not)', "don't want to …", true, 'たくない'],
    ['たかった', 'Wanted to', 'wanted to …', false, 'たかったです'], ['たかったです', 'Wanted to', 'wanted to …', true, 'たかった'],
    ['たくなかった', 'Want to (not)', "didn't want to …", false, 'たくなかったです'], ['たくなかったです', 'Want to (not)', "didn't want to …", true, 'たくなかった'],
    ['たくて', 'Want to', 'want to …, and'], ['たければ', 'Want to', 'if (you) want to …']] as [string, string, string, boolean?, string?][])
    .map(([tail, label, en, polite, pair]): Aux => ({ tail, on: 'stem', label, en, polite, pair })),
  { tail: 'なさい', on: 'stem', label: 'Do it', en: '… (an instruction, parent to child)' },
  { tail: 'ながら', on: 'stem', label: 'While', en: 'while …ing' },
  ...([['すぎる', false, 'すぎます'], ['すぎます', true, 'すぎる'], ['すぎた', false, 'すぎました'], ['すぎました', true, 'すぎた']] as [string, boolean, string][])
    .map(([tail, polite, pair]): Aux => ({ tail, on: 'stem', label: 'Too much', en: /た$/.test(tail) ? '…ed too much' : '… too much', polite, pair })),
  // On the past form
  ...([['ことがある', 'Have done', false, 'ことがあります'], ['ことがあります', 'Have done', true, 'ことがある'], ['ことがない', 'Never done', false, 'ことがありません'],
    ['ことがありません', 'Never done', true, 'ことがない'], ['ことがあります', 'Have done', true], ['ことはありません', 'Never done', true, 'ことはない'], ['ことはない', 'Never done', false, 'ことはありません']] as [string, string, boolean, string?][])
    .map(([tail, label, polite, pair]): Aux => ({ tail, on: 'ta', label, en: label === 'Have done' ? 'have …-ed (before)' : 'have never …', polite, pair })),
  { tail: 'ほうがいいです', on: 'ta', label: 'Had better', en: 'had better …', polite: true, pair: 'ほうがいい' },
  { tail: 'ほうがいい', on: 'ta', label: 'Had better', en: 'had better …', pair: 'ほうがいいです' },
  { tail: 'ら', on: 'ta', label: 'If / when', en: 'if / when …' },
  // On a plain form (dictionary, past, negative)
  { tail: 'つもりです', on: 'plain', label: 'Intend', en: 'intend to …, plan to …', polite: true, pair: 'つもりだ' },
  { tail: 'つもりだ', on: 'plain', label: 'Intend', en: 'intend to …, plan to …', pair: 'つもりです' },
  { tail: 'つもり', on: 'plain', label: 'Intend', en: 'intend to …, plan to …' },
  { tail: 'かもしれません', on: 'plain', label: 'Might', en: 'might …, maybe …', polite: true, pair: 'かもしれない' },
  { tail: 'かもしれない', on: 'plain', label: 'Might', en: 'might …, maybe …', pair: 'かもしれません' },
  { tail: 'でしょう', on: 'plain', label: 'Probably', en: 'probably …', polite: true, pair: 'だろう' },
  { tail: 'だろう', on: 'plain', label: 'Probably', en: 'probably …', pair: 'でしょう' },
  { tail: 'ことができます', on: 'plain', label: 'Can (こと)', en: 'can …', polite: true, pair: 'ことができる' },
  { tail: 'ことができる', on: 'plain', label: 'Can (こと)', en: 'can …', pair: 'ことができます' },
]

/** Plain one-step readings of `kana`, plus the dictionary form itself (for endings like つもり). */
function plainCandidates(inner: string): Deinflection[] {
  const out = deinflectOne(inner).filter((d) => !d.polite && /^(Past|Negative|Past negative)$/.test(d.label))
  for (const type of ['ichidan', 'godan', 'adj-i', 'suru', 'kuru'] as WordType[]) {
    if (type === 'suru' && !inner.endsWith('する')) continue
    if (type === 'kuru' && !/(くる|来る)$/.test(inner)) continue
    if (conjugate(inner, type)?.some((f) => f.jp === inner && !f.polite && f.label === 'Present'))
      out.push({ base: inner, type, label: 'Present', polite: false, en: '' })
  }
  return out
}

/** Readings of a form with a helper ending stacked on it (行かなければなりません → 行く, Must, polite). */
function deinflectAux(kana: string): Deinflection[] {
  const out: Deinflection[] = []
  const push = (inner: Deinflection[], a: Pick<Aux, 'label' | 'en' | 'polite' | 'pair'> & { tail: string }) => {
    for (const d of inner) out.push({ base: d.base, type: d.type, label: a.label, en: a.en, polite: !!a.polite, aux: { tail: a.tail, pair: a.pair } })
  }
  for (const a of AUX) {
    if (a.on === 'te') {
      for (const t of ['て', 'で']) {
        if (!kana.endsWith(t + a.tail) || kana.length <= a.tail.length + 1) continue
        const inner = kana.slice(0, -a.tail.length)
        push(deinflectOne(inner).filter((d) => d.label === 'て-form'), a)
      }
      continue
    }
    if (!kana.endsWith(a.tail) || kana.length <= a.tail.length) continue
    const pre = kana.slice(0, -a.tail.length)
    if (a.on === 'neg') {
      if (!pre.length) continue
      push(deinflectOne(pre + 'ない').filter((d) => d.label === 'Negative' && !d.polite), a)
      // ない itself: いかなければ… with the な belonging to the tail
    } else if (a.on === 'stem') push(deinflectOne(pre + 'ます').filter((d) => d.label === 'Present' && d.polite), a)
    else if (a.on === 'ta') {
      if (/[ただ]$/.test(pre)) push(deinflectOne(pre).filter((d) => d.label === 'Past' && !d.polite), a)
    } else push(plainCandidates(pre), a)
  }
  // Spoken contractions of て + helper: 食べちゃった (てしまった), 飲んじゃだめ (ではだめ), 買っとく (ておく)
  const SPOKEN: [RegExp, string, string, string, boolean][] = [
    [/ちゃ(う|った|います|いました)$/, 'て', 'End up', 'end up …ing / finished …ing (casual)', false],
    [/じゃ(う|った|います|いました)$/, 'で', 'End up', 'end up …ing / finished …ing (casual)', false],
    [/ちゃ(いけない|だめ|いけません)$/, 'て', 'Must not', 'must not … (casual)', false],
    [/じゃ(いけない|だめ|いけません)$/, 'で', 'Must not', 'must not … (casual)', false],
    [/[っい]と(く|いた|きます)$/, '', 'In advance', '… in advance (casual)', false],
  ]
  for (const [re, te, label, en] of SPOKEN) {
    const m = kana.match(re)
    if (!m || m.index === undefined || m.index < 1) continue
    const tail = kana.slice(m.index)
    // 食べちゃった → 食べて; 買っとく → 買って (the っ / い stays with the verb)
    const inner = te ? kana.slice(0, m.index) + te : kana.slice(0, m.index + 1) + 'て'
    for (const d of deinflectOne(inner).filter((x) => x.label === 'て-form'))
      out.push({ base: d.base, type: d.type, label, en, polite: /ます|ました|ません/.test(tail), aux: { tail } })
  }
  // ている family: the label depends on the verb (行っている = "has gone", 食べている = "is eating").
  for (const [tail, tense, polite, pair] of TE_IRU) {
    for (const t of ['て', 'で']) {
      if (!kana.endsWith(t + tail) || kana.length <= tail.length + 1) continue
      const inner = kana.slice(0, -tail.length)
      for (const d of deinflectOne(inner).filter((x) => x.label === 'て-form')) {
        const state = isStateVerb(d.type === 'suru' && !d.base.endsWith('する') ? d.base + 'する' : d.base)
        const label = tense === 'now' ? (state ? 'State' : 'Doing now') : tense === 'past' ? (state ? 'Past state' : 'Was doing') : 'Not doing'
        const en = tense === 'now' ? (state ? 'has …-ed / is … (a state)' : 'is …ing') : tense === 'past' ? (state ? 'had …-ed / was …' : 'was …ing')
          : (state ? "hasn't …-ed / isn't …" : "isn't …ing / hasn't …-ed yet")
        out.push({ base: d.base, type: d.type, label, en, polite, aux: { tail: t + tail, pair: pair && t + pair } })
      }
    }
  }
  return out
}

/** Single-step readings: one conjugated form of one dictionary word. */
function deinflectOne(kana: string, stem = false): Deinflection[] {
  const out: Deinflection[] = []
  const seen = new Set<string>()
  const add = (base: string, type: WordType, f: { label: string; polite?: boolean; en: string }) => {
    const k = `${base}|${type}`
    if (seen.has(k) || base === kana) return
    seen.add(k)
    out.push({ base, type, label: f.label, polite: !!f.polite, en: f.en })
  }

  // する and くる (来る), alone or after a noun (べんきょうします → べんきょう + する)
  for (const [verb, type] of [['する', 'suru'], ['くる', 'kuru'], ['来る', 'kuru']] as const) {
    for (const f of conjugate(verb, type) ?? []) {
      if (kana === f.jp) add(verb, type, f)
      else if (type === 'suru' && kana.endsWith(f.jp) && kana.length > f.jp.length) add(kana.slice(0, -f.jp.length), 'suru', f)
      else if (verb === '来る' && kana.endsWith(f.jp) && kana.length > f.jp.length) add(kana.slice(0, -f.jp.length) + '来る', 'kuru', f)
    }
  }

  for (let i = kana.length - 1; i >= 1; i--) {
    const stemPart = kana.slice(0, i)
    for (const end of ENDINGS) {
      const base = stemPart + end
      for (const type of TYPES) {
        if (type === 'ichidan' && end !== 'る') continue
        if (type === 'adj-i' && end !== 'い') continue
        const forms = conjugate(base, type)
        const f = forms?.find((x) => x.jp === kana)
        if (f) add(base, type, f)
        // The bare ます-stem (会い in 会いに行く, 食べ in 食べながら)
        else if (stem && type !== 'adj-i' && forms?.find((x) => x.label === 'Present' && x.polite)?.jp === kana + 'ます')
          add(base, type, { label: 'Stem', en: 'stem (before に行く, ながら, たい…)' })
      }
    }
  }
  return out
}

/**
 * Guess which dictionary forms a conjugated word could come from (たべました → たべる, Past, polite),
 * including helper endings (いかなければなりません → いく, Must). Candidates are checked by
 * conjugating them forward, so only real matches come back. `stem` also allows the bare
 * ます-stem (会い), which only makes sense inside a sentence.
 */
export function deinflect(kana: string, opts: { stem?: boolean } = {}): Deinflection[] {
  const one = deinflectOne(kana, opts.stem)
  const seen = new Set(one.map((d) => `${d.base}|${d.type}|${d.label}`))
  const aux = deinflectAux(kana).filter((d) => {
    const k = `${d.base}|${d.type}|${d.label}`
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })
  return [...one, ...aux]
}

/** Does a dictionary part-of-speech label fit the guessed word type? */
export function posFits(pos: string, type: WordType): boolean {
  if (type === 'ichidan') return /ichidan/.test(pos)
  if (type === 'godan') return /godan/.test(pos)
  if (type === 'adj-i') return /い-adjective|adjective \(i\)/.test(pos)
  if (type === 'adj-na') return /な-adjective|adjectival/.test(pos)
  if (type === 'suru') return /する|suru/.test(pos)
  return /くる|kuru/.test(pos)
}
