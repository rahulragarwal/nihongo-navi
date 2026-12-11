// From a typed sentence, build what can be dropped in speech and the same sentence at other politeness levels.
import type { Level, Scene, Seg, Sentence } from '../data/samples'
import type { Way } from '../data/ways'
import { conjugate, type WordType } from './conjugate'
import { conjugatedJp, type Analysis, type Word } from './sentence'

type Piece = { jp: string; reading: string }

const PRONOUNS = new Set(['私', 'わたし', '僕', 'ぼく', '俺', 'おれ', 'あなた', 'あたし'])
const QUESTION_WORDS = new Set(['何', 'なに', 'なん', '誰', 'だれ', 'どこ', 'いつ', 'なぜ', 'どうして', 'どう', 'どれ', 'どの', 'いくら', 'いくつ', 'どちら', 'どなた'])

/** Nouns that take the polite お / ご when they belong to the listener. */
const HONORIFIC_NOUN: Record<string, Piece> = {
  名前: { jp: 'お名前', reading: 'おなまえ' }, 仕事: { jp: 'お仕事', reading: 'おしごと' },
  国: { jp: 'お国', reading: 'おくに' }, 電話: { jp: 'お電話', reading: 'おでんわ' },
  時間: { jp: 'お時間', reading: 'おじかん' }, 家族: { jp: 'ご家族', reading: 'ごかぞく' },
  住所: { jp: 'ご住所', reading: 'ごじゅうしょ' }, 出身: { jp: 'ご出身', reading: 'ごしゅっしん' },
  趣味: { jp: 'ご趣味', reading: 'ごしゅみ' }, 家: { jp: 'お宅', reading: 'おたく' },
  年: { jp: 'お年', reading: 'おとし' }, 子供: { jp: 'お子さん', reading: 'おこさん' },
}

/** Respectful verbs used when asking about the listener (polite present). */
const HONORIFIC_VERB: Record<string, Piece> = {
  いく: { jp: 'いらっしゃいます', reading: 'いらっしゃいます' }, くる: { jp: 'いらっしゃいます', reading: 'いらっしゃいます' },
  いる: { jp: 'いらっしゃいます', reading: 'いらっしゃいます' }, いう: { jp: 'おっしゃいます', reading: 'おっしゃいます' },
  たべる: { jp: '召し上がります', reading: 'めしあがります' }, のむ: { jp: '召し上がります', reading: 'めしあがります' },
  みる: { jp: 'ご覧になります', reading: 'ごらんになります' }, する: { jp: 'なさいます', reading: 'なさいます' },
}

function typeOf(pos: string): WordType | null {
  if (/ichidan/.test(pos)) return 'ichidan'
  if (/godan/.test(pos)) return 'godan'
  if (/verb \(する\)/.test(pos)) return 'suru'
  if (/くる/.test(pos)) return 'kuru'
  if (/い-adjective/.test(pos)) return 'adj-i'
  return null
}

const piece = (w: Word): Piece => ({ jp: w.jp, reading: w.reading })

/** The same verb or adjective, made polite or plain (keeping tense and negation). */
function restyle(w: Word, polite: boolean): Piece | null {
  if (!w.entry) return null
  const base = w.via?.base ?? w.entry.kana[0]
  const type = w.via?.type ?? typeOf(w.entry.pos)
  if (!type || type === 'adj-i' || (w.via && w.via.label.includes(','))) return null
  const label = w.via?.label ?? 'Present'
  const f = conjugate(base, type)?.find((x) => x.label === label && !!x.polite === polite)
  if (!f) return null
  return { jp: conjugatedJp(w.entry, f.jp, { base, type }), reading: f.jp }
}

const isAdjI = (w: Word) => !!w.entry && /い-adjective/.test(w.entry.pos) && !w.via
const isVerb = (w: Word) => !!w.entry && /^verb/.test(w.entry.pos)

/** Contracted spoken forms: 食べている → 食べてる. */
function contract(p: Piece): Piece {
  const swap = (s: string) => s.replace(/ている$/, 'てる').replace(/ていた$/, 'てた').replace(/でいる$/, 'でる')
    .replace(/てしまった$/, 'ちゃった').replace(/でしまった$/, 'じゃった').replace(/なければ$/, 'なきゃ').replace(/^では/, 'じゃ')
  return { jp: swap(p.jp), reading: swap(p.reading) }
}

export type Variants = { sentence: Sentence; ways: Way[] }

export function variantsOf(a: Analysis): Variants {
  const ws = a.words
  const question = a.jp.endsWith('？') || ws.at(-1)?.jp === 'か'
  // Split off the end: copula (です / だ) and sentence-final particles.
  let end = ws.length
  while (end > 0 && ws[end - 1].kind === 'particle' && ['か', 'ね', 'よ', 'わ'].includes(ws[end - 1].jp)) end--
  const enders = ws.slice(end).filter((w) => w.jp !== 'か')
  let bodyEnd = end
  while (bodyEnd > 0 && ws[bodyEnd - 1].kind === 'copula') bodyEnd--
  const body = ws.slice(0, bodyEnd)
  const copula = ws.slice(bodyEnd, end)
  const last = body.at(-1)
  const verbEnd = !!last && isVerb(last)
  const adjEnd = !!last && isAdjI(last)
  const nounEnd = !!last && !verbEnd && !adjEnd
  const negCopula = copula.some((c) => /じゃ|では/.test(c.jp))
  const pastCopula = copula.some((c) => /でした|だった/.test(c.jp))
  const enderPieces = enders.map(piece)

  const politeCopula = (): Piece[] =>
    nounEnd || adjEnd
      ? [negCopula ? (pastCopula ? { jp: 'じゃありませんでした', reading: 'じゃありませんでした' } : { jp: 'じゃありません', reading: 'じゃありません' })
        : adjEnd || !pastCopula ? { jp: 'です', reading: 'です' } : { jp: 'でした', reading: 'でした' }]
      : []
  const plainCopula = (): Piece[] => {
    if (adjEnd) return []
    if (!nounEnd) return []
    if (negCopula) return [pastCopula ? { jp: 'じゃなかった', reading: 'じゃなかった' } : { jp: 'じゃない', reading: 'じゃない' }]
    if (pastCopula) return [{ jp: 'だった', reading: 'だった' }]
    return question ? [] : [{ jp: 'だ', reading: 'だ' }]
  }

  const politeBody = body.map((w, i) => (i === body.length - 1 && verbEnd ? restyle(w, true) ?? piece(w) : piece(w)))
  const plainBody = body.map((w, i) => (i === body.length - 1 && verbEnd ? restyle(w, false) ?? piece(w) : piece(w)))

  const ways: Way[] = []
  const join = (ps: Piece[], tail: string) => ({ jp: ps.map((p) => p.jp).join('') + tail, reading: ps.map((p) => p.reading).filter(Boolean).join(' ') })
  const push = (level: Level, ps: Piece[], tail: string, note: string, scenes: Scene[]) => {
    const { jp, reading } = join(ps, tail)
    if (!ways.some((w) => w.jp === jp)) ways.push({ level, jp, reading, note, scenes })
  }

  // Most respectful: honorific nouns and verbs, でしょうか for questions.
  const honorBody = body.map((w, i): Piece => {
    if (HONORIFIC_NOUN[w.jp] && question) return HONORIFIC_NOUN[w.jp]
    if (i === body.length - 1 && verbEnd && question && w.entry && (!w.via || w.via.label === 'Present')) {
      const h = HONORIFIC_VERB[w.via?.base ?? w.entry.kana[0]]
      if (h) return h
    }
    return politeBody[i]
  })
  const honorEnd: Piece[] = question && nounEnd && !negCopula && !pastCopula ? [{ jp: 'でしょうか', reading: 'でしょうか' }] : [...politeCopula(), ...(question ? [{ jp: 'か', reading: 'か' }] : enderPieces)]
  if (question) push('respect', [...honorBody, ...honorEnd], '。', 'Most respectful: お/ご on the listener\'s things, respectful verbs, and the softer でしょうか. For customers, seniors and first meetings.', ['office', 'shop'])

  // Polite (です / ます)
  push('polite', [...politeBody, ...politeCopula(), ...(question ? [{ jp: 'か', reading: 'か' }] : enderPieces)], '。', 'Polite です / ます: safe with anyone you don\'t know well.', ['office', 'school', 'travel'])

  // Plain / casual
  const plain = [...plainBody, ...plainCopula(), ...(question ? [] : enderPieces)]
  push('plain', plain, question ? '？' : '。', question
    ? 'Casual: plain form, no です or か. Your voice rising at the end makes it a question.'
    : 'Casual plain form: friends, family, people younger than you.', ['friends', 'family'])

  // Spoken, shortest: drop は / を, drop I / you, contract
  const dropped: Piece[] = []
  plain.forEach((p, i) => {
    const w = body[i]
    const next = body[i + 1]
    if (w && PRONOUNS.has(w.jp) && next?.jp === 'は') return
    if (w?.kind === 'particle' && (w.jp === 'を' || (w.jp === 'は' && !PRONOUNS.has(body[i - 1]?.jp ?? '')))) {
      if (w.jp === 'は') dropped.push({ jp: '、', reading: '' })
      return
    }
    if (w?.kind === 'particle' && w.jp === 'は' && PRONOUNS.has(body[i - 1]?.jp ?? '')) return
    dropped.push(contract(p))
  })
  push('rough', dropped.filter((p, i, arr) => !(p.jp === '、' && (i === 0 || i === arr.length - 1))), question ? '？' : '。',
    'How it is often said out loud between friends: particles and "I / you" dropped, words run together.', ['friends'])

  // Segments for the "What can go" and "Spoken" views
  const segs: Seg[] = ws.map((w, i) => {
    const seg: Seg = { id: `w${i}`, jp: w.jp, reading: w.reading, role: w.role }
    const next = ws[i + 1]
    const prev = ws[i - 1]
    if (PRONOUNS.has(w.jp) && next?.jp === 'は') seg.spoken = { drop: true, why: 'Japanese leaves out "I" and "you" when it\'s clear who is meant.' }
    else if (w.kind === 'particle' && w.jp === 'は' && prev && PRONOUNS.has(prev.jp)) seg.spoken = { drop: true, why: 'Goes with the dropped "I / you".' }
    else if (w.kind === 'particle' && w.jp === 'は') seg.spoken = { to: '、', why: 'In casual talk は is often dropped; a short pause takes its place.' }
    else if (w.kind === 'particle' && w.jp === 'を') seg.spoken = { drop: true, why: 'Casual speech often drops を.' }
    else if (w.kind === 'copula') {
      const plainC = plainCopula()[0]
      seg.spoken = plainC ? { to: plainC.jp, why: 'です becomes the casual だ form (or disappears).' } : { drop: true, why: question ? 'Casual questions drop です.' : 'After an adjective, casual speech drops です.' }
    } else if (w.kind === 'particle' && w.jp === 'か' && i === ws.length - 1 && question) {
      seg.spoken = { drop: true, why: 'Casual questions drop か: a rising voice (？) asks the question instead.' }
    } else if (i === bodyEnd - 1 && verbEnd && w.via?.polite) {
      const p = restyle(w, false)
      if (p) seg.spoken = { to: p.jp, reading: p.reading, why: `The casual form of ${w.jp}: ます is dropped between friends.` }
    } else {
      const c = contract(piece(w))
      if (c.jp !== w.jp) seg.spoken = { to: c.jp, reading: c.reading, why: 'Spoken Japanese shortens this.' }
    }
    if (!seg.spoken && QUESTION_WORDS.has(w.jp)) seg.keep = 'The question word carries the meaning, so it always stays.'
    else if (!seg.spoken && i === bodyEnd - 1 && w.kind === 'word') seg.keep = 'The last word carries the meaning, so it stays.'
    return seg
  })
  segs.push({ jp: '。', role: 'mark', ...(question ? { spoken: { to: '？', why: 'In casual writing ？ shows the rising question tone.' } } : {}) })

  const polite = ws.some((w) => w.kind === 'copula' && /です|ません/.test(w.jp)) || ws.some((w) => w.via?.polite)
  const sentence: Sentence = {
    segs,
    en: [],
    scenes: polite ? ['office', 'school', 'travel'] : ['friends', 'family'],
    spokenScenes: ['friends', 'family'],
    stays: 'Nothing here is usually dropped: this sentence is already short.',
  }
  return { sentence, ways }
}
