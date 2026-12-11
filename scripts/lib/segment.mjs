// Japanese sentence → UI `Sentence` (src/data/samples.ts) using kuromoji (IPADIC).
//
// 1. Tokens are grouped into chunks: a content word plus everything that hangs
//    off it (conjugation suffixes, auxiliaries, て, compound-noun parts, さん…).
//    Particles and punctuation are their own chunks; です/だ right after a noun or
//    an い-adjective is its own chunk so the "spoken" view can drop it.
// 2. Each chunk gets a role from its kind and the particle that follows it.
// 3. A few conservative "spoken" (casual speech) changes are attached.
import kuromoji from 'kuromoji'
import path from 'node:path'
import { createRequire } from 'node:module'
import { toHira, hasKanji } from './kana.mjs'
import { plainForms, typeFromKuromoji } from './conjugate.mjs'

export async function loadTokenizer() {
  const require = createRequire(import.meta.url)
  const dicPath = path.join(path.dirname(require.resolve('kuromoji/package.json')), 'dict')
  return new Promise((resolve, reject) =>
    kuromoji.builder({ dicPath }).build((err, t) => (err ? reject(err) : resolve(t))),
  )
}

const CONTENT_ATTACH_TE = new Set(['て', 'で', 'ば', 'ちゃ', 'じゃ', 'たり', 'だり', 'ても', 'でも', 'ながら', 'つつ'])
const PREDICATE = new Set(['verb', 'adj', 'copula'])
const isCopula = (t) => t.pos === '助動詞' && (t.conjugated_type === '特殊・デス' || t.conjugated_type === '特殊・ダ')
const NOUN_NO_MERGE = new Set(['代名詞', '副詞可能', '非自立', '数', '接尾'])
const PLACE_TAIL = /(屋|館|場|所|駅|店|園|室|院|校|港|町|村|市|県|国|区|家|部屋|会社|学校|大学|空港|公園|海|山|川|島|道|中|内|外|前|後ろ|上|下|横|隣|近く|ここ|そこ|あそこ|どこ|こちら|そちら|あちら|うち)$/
const TIME_TAIL = /(時|分|秒|日|月|年|曜日|週|週間|時間|朝|昼|夜|晩|午前|午後|頃|ごろ|春|夏|秋|冬)$/
const NAME_TAIL = /(さん|くん|君|ちゃん|様|さま|先生|先輩)$/
const FIRST_PERSON = new Set(['私', '僕', 'わたし', 'ぼく'])
/** Honorific / humble verbs: dropping ます alone does not make these casual, so leave them. */
const KEIGO = new Set(['存じる', '頂く', 'いただく', '申す', '申し上げる', '参る', 'まいる', 'おる', 'おりる' /* kuromoji often reads おります as おりる */, 'いらっしゃる', 'くださる', '下さる', 'なさる', '致す', 'いたす', '召し上がる', 'ござる', '伺う', 'うかがう', '差し上げる', 'おっしゃる', '拝見', '承る'])

function chunkTokens(tokens) {
  const chunks = []
  const last = () => chunks.at(-1)
  const push = (kind, t) => chunks.push({ kind, tokens: [t] })
  const add = (t, kind) => {
    const c = last()
    c.tokens.push(t)
    if (kind) c.kind = kind
  }
  for (const t of tokens) {
    const c = last()
    const ck = c?.kind
    const lt = c?.tokens.at(-1)
    switch (t.pos) {
      case '記号':
        if (t.pos_detail_1 === 'アルファベット') push('noun', t)
        else push('mark', t)
        break
      case '助詞':
        if (c && t.pos_detail_1 === '接続助詞' && CONTENT_ATTACH_TE.has(t.surface_form) && PREDICATE.has(ck)) add(t)
        else if (c && t.pos_detail_1 === '副詞化' && ck === 'noun') add(t, 'adv') // 静か + に
        else if (ck === 'particle' && lt.pos === '助詞' && t.pos_detail_1 !== '終助詞') add(t)
        else push('particle', t)
        break
      case '助動詞':
        if (c && isCopula(t) && (ck === 'noun' || ck === 'adj')) {
          if (ck === 'noun' && t.conjugated_form === '体言接続' && lt.pos_detail_1 === '形容動詞語幹') add(t, 'naadj') // 静か + な
          else push('copula', t)
        } else if (c && (PREDICATE.has(ck) || ck === 'interj')) add(t)
        else push('copula', t)
        break
      case '動詞':
        if (c && (t.pos_detail_1 === '非自立' || t.pos_detail_1 === '接尾') && PREDICATE.has(ck)) add(t)
        else if (c && t.basic_form === 'する' && ck === 'noun' && lt.pos_detail_1 === 'サ変接続') add(t, 'verb')
        else if (ck === 'prefix') add(t, 'verb')
        else push('verb', t)
        break
      case '形容詞':
        if (c && (t.pos_detail_1 === '非自立' || t.basic_form === 'ない') && PREDICATE.has(ck)) add(t)
        else if (ck === 'prefix') add(t, 'adj')
        else push('adj', t)
        break
      case '名詞': {
        const d = t.pos_detail_1
        if (c && d === '接尾' && (ck === 'noun' || ck === 'verb')) add(t, 'noun')
        else if (c && d === '非自立' && t.surface_form === 'ん' && PREDICATE.has(ck)) add(t)
        else if (c && d === '数' && ck === 'noun' && lt.pos_detail_1 === '数') add(t)
        else if (ck === 'prefix') {
          add(t, 'noun')
          // 昼 + ご飯 → one compound noun (time nouns allowed here: 朝ご飯, 晩ご飯)
          const before = chunks.at(-2)
          if (before?.kind === 'noun' && !['代名詞', '非自立', '数'].includes(before.tokens.at(-1).pos_detail_1)) {
            before.tokens.push(...chunks.pop().tokens)
          }
        } else if (c && ck === 'noun' && !NOUN_NO_MERGE.has(d) && !NOUN_NO_MERGE.has(lt.pos_detail_1) && lt.pos === '名詞') add(t)
        else push('noun', t)
        break
      }
      case '接頭詞':
        push('prefix', t)
        break
      case '副詞':
        push('adv', t)
        break
      case '連体詞':
        push('prenoun', t)
        break
      case '接続詞':
        push('conj', t)
        break
      case '感動詞':
      case 'フィラー':
        push('interj', t)
        break
      default:
        push('other', t)
    }
  }
  for (const c of chunks) if (c.kind === 'prefix') c.kind = 'noun'
  return chunks
}

const jpOf = (c) => c.tokens.map((t) => t.surface_form).join('')
function readingOf(tokens) {
  let r = ''
  for (const t of tokens) {
    if (!hasKanji(t.surface_form)) r += t.surface_form
    else if (t.reading && t.reading !== '*') r += toHira(t.reading)
    else return undefined
  }
  return r
}

const isTimeNoun = (c) =>
  c.tokens.some((t) => t.pos_detail_1 === '副詞可能') ||
  (c.tokens.some((t) => t.pos_detail_1 === '数') && TIME_TAIL.test(jpOf(c)))
const isPlaceNoun = (c) => c.tokens.some((t) => t.pos_detail_2 === '地域') || PLACE_TAIL.test(jpOf(c))
const isName = (c) => c.tokens.some((t) => t.pos_detail_2 === '人名') || NAME_TAIL.test(jpOf(c))

function nounRole(chunks, i) {
  const c = chunks[i]
  const next = chunks[i + 1]
  if (next?.kind === 'particle') {
    const p = next.tokens[0].surface_form
    if (p === 'は' || p === 'が' || p === 'も' || p === 'って') return { role: 'topic' }
    if (p === 'を') return { role: 'object' }
    if (p === 'と') return { role: 'detail', slot: 'with' }
    if (p === 'へ') return { role: 'detail', slot: 'place' }
    if (p === 'に' || p === 'で' || p === 'から' || p === 'まで')
      return { role: 'detail', slot: isTimeNoun(c) ? 'time' : isPlaceNoun(c) ? 'place' : 'how' }
    if (p === 'の' || p === 'や') return { role: 'inherit' }
    return { role: 'detail', slot: isTimeNoun(c) ? 'time' : 'how' }
  }
  if (next?.kind === 'mark' && next.tokens[0].surface_form === '、' && isName(c)) return { role: 'other' }
  if (isTimeNoun(c)) return { role: 'detail', slot: 'time' }
  if (next?.kind === 'copula' || !next || (next.kind === 'mark' && /^[。！？!?…]/.test(next.tokens[0].surface_form))) return { role: 'action' }
  return { role: 'topic' }
}

/**
 * @param reader optional makeReader() from readings.mjs: fixes readings, checks them
 *   against JMdict and adds a short English gloss (seg.en) to every content part.
 * @returns segs + polite flag + reading problems (bad) and unchecked kanji words
 *   (unverified), or null if the sentence can't be handled.
 */
export function segment(tokenizer, text, reader) {
  const raw = tokenizer.tokenize(text)
  if (!raw.length) return null
  const tokens = reader ? reader.fixTokens(raw) : raw
  const chunks = chunkTokens(tokens)
  const roles = chunks.map((c, i) => {
    switch (c.kind) {
      case 'mark': return { role: 'mark' }
      case 'particle': return { role: 'particle' }
      case 'interj':
      case 'conj': return { role: 'other' }
      case 'verb':
      case 'adj':
      case 'copula': return { role: 'action' }
      case 'adv': return { role: 'detail', slot: 'how' }
      case 'prenoun':
      case 'naadj': return { role: 'inherit' }
      case 'noun': return nounRole(chunks, i)
      default: return { role: 'other' }
    }
  })
  // modifiers (この, 私の, 静かな) take the role of the next content word they lead into
  for (let i = roles.length - 1; i >= 0; i--) {
    if (roles[i].role !== 'inherit') continue
    let j = i + 1
    while (j < roles.length && chunks[j].kind === 'particle') j++
    const r = roles[j]
    roles[i] = r && r.role !== 'mark' && r.role !== 'particle' && r.role !== 'inherit' ? { ...r } : { role: 'detail', slot: 'how' }
  }

  let nextId = 0
  const idFor = () => {
    let n = nextId++
    let s = ''
    do {
      s = String.fromCharCode(97 + (n % 26)) + s
      n = Math.floor(n / 26) - 1
    } while (n >= 0)
    return s
  }
  const bad = []
  let unverified = 0
  const segs = chunks.map((c, i) => {
    const jp = jpOf(c)
    const { role, slot } = roles[i]
    const seg = {}
    if (role !== 'particle' && role !== 'mark') seg.id = idFor()
    seg.jp = jp
    let reading
    if (reader) {
      const r = reader.chunkReading(c.tokens, chunks[i - 1]?.tokens.at(-1), chunks[i + 1]?.tokens[0])
      bad.push(...r.bad)
      unverified += r.unverified
      reading = r.reading
    } else reading = readingOf(c.tokens)
    if (hasKanji(jp)) {
      if (reading) seg.reading = reading
      else if (reader && !bad.length) bad.push(`no reading ${jp}`)
    }
    seg.role = role
    if (slot && role === 'detail') seg.slot = slot
    if (reader && role !== 'particle' && role !== 'mark') seg.en = reader.glossChunk(c.tokens, c.kind, reading, chunks[i - 1]?.tokens.at(-1)) ?? ''
    return seg
  })

  const polite = tokens.some((t) => t.pos === '助動詞' && (t.basic_form === 'ます' || t.basic_form === 'です'))
  addSpoken(chunks, segs)
  return { segs, polite, bad, unverified, tokens }
}

const MASU_TAIL = {
  'ます': ['dict', 'ます → plain dictionary form when talking to friends.'],
  'ました': ['ta', 'ました → plain past (た-form) when talking to friends.'],
  'ません': ['nai', 'ません → plain negative (ない-form) when talking to friends.'],
  'ませんでした': ['nakatta', 'ませんでした → なかった, the plain past negative.'],
  'ましょう': ['vol', 'ましょう → plain "let\'s" form (よう / おう) among friends.'],
}

function plainVerb(c) {
  const toks = c.tokens
  const m = toks.findIndex((t) => t.pos === '助動詞' && t.basic_form === 'ます')
  if (m < 1) return null
  if (toks[0].pos === '接頭詞' || toks.some((t) => KEIGO.has(t.basic_form))) return null
  const tail = toks.slice(m).map((t) => t.surface_form).join('')
  const spec = MASU_TAIL[tail]
  if (!spec) return null
  const v = toks[m - 1]
  if (v.pos !== '動詞') return null
  const type = typeFromKuromoji(v.conjugated_type)
  if (!type) return null
  const pick = (f) => (f ? (spec[0] === 'nakatta' ? f.nai.slice(0, -1) + 'かった' : f[spec[0]]) : null)
  const formJp = pick(plainForms(v.basic_form, type))
  if (!formJp) return null
  const prefix = toks.slice(0, m - 1)
  const jp = prefix.map((t) => t.surface_form).join('') + formJp
  const out = { to: jp }
  if (hasKanji(jp)) {
    // kana dictionary form of the verb, from the reading of its conjugated surface
    let kana
    if (type === 'kuru') kana = 'くる'
    else {
      let i = 0
      while (i < v.surface_form.length && v.surface_form[i] === v.basic_form[i]) i++
      const surfRest = v.surface_form.slice(i)
      const baseRest = v.basic_form.slice(i)
      const rs = v.reading && v.reading !== '*' ? toHira(v.reading) : null
      if (!rs || hasKanji(surfRest) || hasKanji(baseRest) || !rs.endsWith(surfRest)) return null
      kana = rs.slice(0, rs.length - surfRest.length) + baseRest
    }
    const pre = readingOf(prefix)
    const formKana = pick(plainForms(kana, type))
    if (pre === undefined || !formKana) return null
    out.reading = pre + formKana
  }
  out.why = spec[1]
  return out
}

function addSpoken(chunks, segs) {
  const changed = new Set()
  for (let i = 0; i < chunks.length; i++) {
    const c = chunks[i]
    const seg = segs[i]
    const next = segs[i + 1]
    // first-person topic: 私は → (nothing)
    if (seg.role === 'topic' && FIRST_PERSON.has(seg.jp) && next?.jp === 'は' && i + 1 < segs.length) {
      seg.spoken = { drop: true, why: 'When it is obvious who is talking, "I" is left out.' }
      next.spoken = { drop: true, why: `は goes away together with ${seg.jp}.` }
      i++
      continue
    }
    // object + を → drop を
    if (seg.role === 'object' && next?.jp === 'を') {
      next.spoken = { drop: true, why: 'In casual speech を is often dropped.' }
      continue
    }
    if (c.kind === 'verb') {
      const p = plainVerb(c)
      if (p) {
        seg.spoken = p
        changed.add(i)
      }
      continue
    }
    // い-adjective + です → drop です
    if (c.kind === 'copula' && seg.jp === 'です' && chunks[i - 1]?.kind === 'adj') {
      seg.spoken = { drop: true, why: 'です after an い-adjective only adds politeness; friends drop it.' }
      changed.add(i)
    }
  }
  // polite question …か。 → …？ (only when the part before か was made casual)
  const n = segs.length
  if (n >= 3 && segs[n - 1].jp === '。' && segs[n - 2].jp === 'か' && segs[n - 2].role === 'particle' && changed.has(n - 3)) {
    segs[n - 2].spoken = { drop: true, why: 'Casual questions drop か and just go up in tone.' }
    segs[n - 1].spoken = { to: '？', why: 'Casual questions are written with ？ instead of か。' }
  }
}
