// A second, independent witness for the sentence bank (scripts/build-bank.mjs).
// kuromoji + IPADIC makes the breakdown; here Lindera + UniDic (another analyser with another
// dictionary, which knows older spellings) reads the same sentence. The record is kept only if
// the two agree on where the words are, how each is read, and which word each one is.
// Nothing is repaired here except three set expressions the dictionary cannot tell apart.
// For Aozora, the furigana printed in the book is a third witness.
import fs from 'node:fs'
import { createRequire } from 'node:module'
import { hasKanji } from './kana.mjs'
import { tokensOfSegs } from './bank-gate.mjs'

const require = createRequire(import.meta.url)

export function loadWitness() {
  const L = require('lindera-wasm-unidic-nodejs')
  const b = new L.TokenizerBuilder()
  b.setDictionary('embedded://unidic')
  b.setMode('normal')
  return b.build()
}

const A = 'アカサタナハマヤラワガザダバパァャ', I = 'イキシチニヒミリギジヂビピィ', U = 'ウクスツヌフムユルグズヅブプゥュ'
const E = 'エケセテネヘメレゲゼデベペェ', O = 'オコソトノホモヨロヲゴゾドボポォョ'
const toKata = (s) => s.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 96))
/** A reading as it sounds: katakana, long vowels as ー, は/へ/を and ぢ/づ by their sound. */
export function sound(s) {
  const k = toKata(s).replace(/[・、。！？!?「」『』…（）〜～\s]/g, '')
  let out = ''
  for (const c of k) {
    const p = out.at(-1) ?? ' '
    if ((c === 'ウ' || c === 'オ') && O.includes(p)) out += 'ー'
    else if ((c === 'イ' || c === 'エ') && E.includes(p)) out += 'ー'
    else if (c === 'ア' && A.includes(p)) out += 'ー'
    else if (c === 'イ' && I.includes(p)) out += 'ー'
    else if (c === 'ウ' && U.includes(p)) out += 'ー'
    else out += c
  }
  // the second analyser has one fixed choice for these everyday words; the reader has its own rules for them
  out = out.replace(/ワタクシ/g, 'ワタシ').replace(/ナン/g, 'ナニ').replace(/ニッポン/g, 'ニホン').replace(/ユー/g, 'イウ')
  return out.replace(/ハ/g, 'ワ').replace(/ヘ/g, 'エ').replace(/ヲ/g, 'オ').replace(/ヂ/g, 'ジ').replace(/ヅ/g, 'ズ').replace(/ー+/g, 'ー')
}

/** BANK_DEBUG=file: a sample of what the witness rejects, and why. */
const DEBUG = process.env.BANK_DEBUG
const dbgCount = {}
function no(reason, text, detail) {
  if (DEBUG && (dbgCount[reason] = (dbgCount[reason] ?? 0) + 1) % 40 === 1 && dbgCount[reason] < 2400) fs.appendFileSync(DEBUG, `${reason}\t${text}\t${detail}\n`)
  return reason
}
const content = (g) => g.role !== 'particle' && g.role !== 'mark'
const COPULA_EN = /^(is|was|is \(polite\))$/
/** Particles made of a particle and a verb form (について, によって, として). */
const COMPOUND_PARTICLE = /^(に|と)(ついて|よって|おいて|関して|対して|とって|して|よると|よれば|より|対する|関する|よる)(は|も|の)?$/
const NAME_EN = /^\((name|place)\)$/
/** UniDic lemmas look like 居る, そう-伝聞, ボクシング-boxing. */
const lemmaText = (d) => (d[7] ?? '').split('-')[0]

/**
 * @param uni   the UniDic tokenizer
 * @param ruby  [{ start, end, r }] furigana printed in the source for this sentence, or undefined
 * @returns null when the second witness agrees, or the reason the record is rejected
 */
export function witness({ uni, segs, tokens, reader, words, byWriting, ruby, en }) {
  const text = segs.map((g) => g.jp).join('')
  let ut
  try { ut = uni.tokenize(text).map((t) => ({ s: t.surface, d: t.details ?? [] })) } catch { return 'second analyser failed' }
  if (ut.map((t) => t.s).join('') !== text) return 'second analyser failed'
  if (ut.some((t) => t.d.length < 10 && !/^[\s、。！？!?「」『』…（）〜～・0-9０-９]+$/.test(t.s))) return 'second analyser: unknown word'
  const parts = tokensOfSegs(segs, tokens)
  if (!parts) return 'not analysed'

  // 1. every word boundary of the breakdown is a word boundary for the second analyser too
  const mine = []
  let k = 0, at = 0
  for (const g of segs) {
    const run = []
    let len = 0
    while (k < ut.length && len < g.jp.length) { run.push(ut[k]); len += ut[k].s.length; k++ }
    if (len !== g.jp.length) return no('analysers split the sentence differently', text, `${g.jp} / ${run.map((t) => t.s).join('|')}`)
    mine.push(run)
    g._at = at
    at += g.jp.length
  }

  let words_ = 0, blanks = 0
  for (let i = 0; i < segs.length; i++) {
    const g = segs[i], run = mine[i]
    if (g.role === 'mark') continue
    const head = run.find((t) => t.d[0] !== '接頭辞') ?? run[0]
    const pos = head.d[0]

    // 2. a particle is a particle for both; "is / was" is a form of だ / です for both
    if (g.role === 'particle') {
      if (COMPOUND_PARTICLE.test(g.jp) || (g.jp.length >= 3 && /^[にと]/.test(g.jp) && run[0].d[0] === '助詞' && run[1]?.d[0] === '動詞')) continue
      if (run.some((t) => t.d[0] !== '助詞' && !(t.d[0] === '助動詞' && /^(だ|です)$/.test(lemmaText(t.d))) && t.d[0] !== '接尾辞')) return no('analysers disagree on a particle', text, `${g.jp}: ${run.map((t) => t.s + '.' + t.d[0]).join(' ')}`)
      continue
    }
    if (COPULA_EN.test(g.en ?? '') && !(run[0].d[0] === '助動詞' || (run[0].d[0] === '動詞' && /^(有る|居る|在る)$/.test(lemmaText(run[0].d))))) return 'analysers disagree on a particle'

    // a word with a dictionary meaning that the second analyser takes for a particle (俺なぞ: など, not 謎)
    if (g.en && !COPULA_EN.test(g.en) && head.d[0] === '助詞' && ['名詞', '動詞', '形容詞'].includes((parts[i].find((t) => t.pos !== '接頭詞') ?? parts[i][0]).pos)) return no('analysers disagree on a particle', text, `${g.jp} = ${g.en}`)

    // 3. the same sound
    if (!/[0-9０-９一二三四五六七八九十百千万億何数幾]/.test(g.jp) && run.filter((t) => hasKanji(t.s)).length < 2 && g.jp !== '明日') {
      // (a compound of several short words is read piece by piece by the second analyser, which is no check;
      //  the reader has already checked those against the dictionary)
      const theirs = sound(run.map((t) => t.d[9] || t.s).join(''))
      const ours = sound(g.reading ?? g.jp)
      if (theirs !== ours) return no('analysers read a word differently', text, `${g.jp}: ${ours} / ${theirs}`)
    }

    // 4. the same word: the dictionary form has the same sound …
    const khead = parts[i].find((t) => t.pos !== '接頭詞') ?? parts[i][0]
    const { lemma, reading: lemmaReading } = reader.lemmaOf(khead)
    const uniLemma = lemmaText(head.d)
    const whole = run.length > 1 && byWriting.has(g.jp)
    if (!whole && khead.surface_form === head.s && head.d[6] && !/[0-9０-９]/.test(head.s)) {
      const ours = sound(lemmaReading || (hasKanji(lemma) ? '' : lemma))
      const theirs = sound(head.d[6])
      // the two dictionaries file some forms under different headwords (よく / よい, 感じる / 感ずる, つまみ / つまむ):
      // the same word when the first half of the sound is the same
      let same = 0
      while (same < ours.length && ours[same] === theirs[same]) same++
      const close = same >= Math.ceil(Math.min(ours.length, theirs.length) / 2)
      // 話せる is its own word for one analyser and a form of 話す for the other
      const potential = ours.length > 2 && theirs.length > 1 && ours.slice(0, -2) === theirs.slice(0, -1)
      if (ours && !close && !potential) return no('analysers disagree on which word it is', text, `${g.jp}: ${ours} / ${theirs}`)

      // … and the meaning shown belongs to an entry that is written the way the second analyser says (干る / 髭, 寄る / 因る)
      if (g.en && !hasKanji(g.jp) && !NAME_EN.test(g.en) && hasKanji(uniLemma) && byWriting.has(uniLemma)) {
        const theirIds = new Set(byWriting.get(uniLemma).filter((x) => words[x].kanji.some((kj) => kj.text === uniLemma)))
        const shownBy = (byWriting.get(lemma) ?? []).filter((x) => words[x].sense.some((s) => s.gloss.some((gl) => gl.text === g.en)))
        if (theirIds.size && shownBy.length && !shownBy.some((x) => theirIds.has(x))) return no('analysers disagree on the meaning', text, `${g.jp} = ${g.en} / ${uniLemma}`)
      }
    }

    // a bare verb stem run straight into another verb is one compound verb cut in two (はずみ | 出しました)
    const kt = parts[i], nextK = segs[i + 1] && content(segs[i + 1]) ? parts[i + 1][0] : null
    if (kt.length === 1 && kt[0].pos === '動詞' && /^連用形/.test(kt[0].conjugated_form ?? '') && nextK?.pos === '動詞') return no('compound cut in two', text, `${g.jp} | ${segs[i + 1].jp}`)
    // かかる has a dozen senses (take time, hang, start, be caught …); with no translation to choose by, none is shown
    if (en === undefined && lemma === 'かかる' && !hasKanji(g.jp)) g.en = ''

    // set expressions the dictionary meaning gets wrong every time
    if (/^そう-伝聞/.test(head.d[7] ?? '')) g.en = 'I hear / they say'
    else if (/^そう-様態/.test(head.d[7] ?? '') && g.jp.startsWith('そう')) g.en = 'looks / seems'
    if (/^よ(れば|ると|り|って)$/.test(g.jp) && segs[i - 1]?.jp === 'に' && uniLemma === '因る') g.en = g.jp === 'よって' ? 'by / because of' : 'according to'
    if (g.jp === 'ところ' && segs[i - 1]?.role === 'action' && /^(だ|です|でした|だった)/.test(segs[i + 1]?.jp ?? '')) g.en = 'just at the point of'

    // 5. words with no meaning shown are counted
    if (!g.en && !['感動詞', '記号', '補助記号'].includes(pos) && head.d[1] !== '固有名詞' && head.d[1] !== '数詞' && !/[0-9０-９]/.test(g.jp)) blanks++
    words_++
    // a title is not a name (お師匠さま)
    if (NAME_EN.test(g.en ?? '') && head.d[1] !== '固有名詞') return 'analysers disagree on a name'
  }

  // one word without a meaning is tolerable in a longer sentence; more means the build could not pin the sentence down
  if (blanks > 2 || (blanks === 2 && words_ < 6)) return no('words have no meaning', text, String(blanks))

  // 6. the furigana printed in the book
  if (ruby?.length) {
    for (const r of ruby) {
      let said = ''
      for (const g of segs) {
        const end = g._at + g.jp.length
        if (end <= r.start || g._at >= r.end) continue
        said += g.reading ?? g.jp
      }
      if (!sound(said).includes(sound(r.r))) { for (const g of segs) delete g._at; return 'reading differs from the printed furigana' }
    }
  }
  for (const g of segs) delete g._at
  return null
}

const KANJI_RUN = /[㐀-鿿々〆ヶ]+$/
/** An Aozora sentence with its furigana marks: the plain text and where each printed reading applies. */
export function readRuby(marked) {
  let plain = ''
  const pairs = []
  let bar = -1
  for (let i = 0; i < marked.length; i++) {
    const c = marked[i]
    if (c === '｜') { bar = plain.length; continue }
    if (c === '《') {
      const close = marked.indexOf('》', i)
      if (close < 0) return { plain: plain + marked.slice(i), pairs }
      const r = marked.slice(i + 1, close)
      const start = bar >= 0 ? bar : plain.length - (KANJI_RUN.exec(plain)?.[0].length ?? 0)
      if (start < plain.length && /^[ぁ-ゖァ-ヺー]+$/.test(r)) pairs.push({ start, end: plain.length, r })
      bar = -1
      i = close
      continue
    }
    plain += c
  }
  return { plain, pairs }
}
