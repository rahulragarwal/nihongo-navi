// Extra checks for the sentence bank (scripts/build-bank.mjs), on top of the reading check in
// readings.mjs. The idea: a second, independent witness. For sources with a human English
// translation, every word's dictionary meaning is compared with that translation; where a word
// could be read or understood two ways and the translation does not back the choice, the
// sentence is rejected (kanji with several readings) or the meaning is left blank (kana words).
// Sources with no English have no second witness, so any kanji word with more than one
// common reading rejects the sentence.
import { toHira, hasKanji } from './kana.mjs'

const IRREGULAR = {
  went: 'go', gone: 'go', goes: 'go', came: 'come', ate: 'eat', eaten: 'eat', bought: 'buy', saw: 'see', seen: 'see', said: 'say',
  was: 'be', were: 'be', is: 'be', are: 'be', am: 'be', been: 'be', had: 'have', has: 'have', did: 'do', done: 'do', does: 'do',
  got: 'get', gotten: 'get', made: 'make', took: 'take', taken: 'take', knew: 'know', known: 'know', thought: 'think', told: 'tell',
  gave: 'give', given: 'give', found: 'find', left: 'leave', felt: 'feel', kept: 'keep', ran: 'run', wrote: 'write', written: 'write',
  spoke: 'speak', spoken: 'speak', met: 'meet', sat: 'sit', stood: 'stand', heard: 'hear', children: 'child', men: 'man', women: 'woman',
  people: 'person', better: 'good', best: 'good', worse: 'bad', worst: 'bad', him: 'he', his: 'he', her: 'she', hers: 'she', me: 'i', my: 'i',
  mine: 'i', us: 'we', our: 'we', them: 'they', their: 'they', your: 'you', yours: 'you', its: 'it', these: 'this', those: 'that',
  brought: 'bring', sold: 'sell', sent: 'send', slept: 'sleep', drank: 'drink', drunk: 'drink', drove: 'drive', driven: 'drive',
  fell: 'fall', fallen: 'fall', flew: 'fly', forgot: 'forget', forgotten: 'forget', began: 'begin', begun: 'begin', broke: 'break',
  broken: 'break', chose: 'choose', chosen: 'choose', held: 'hold', lost: 'lose', paid: 'pay', sang: 'sing', swam: 'swim', taught: 'teach',
  understood: 'understand', won: 'win', wore: 'wear', worn: 'wear', built: 'build', caught: 'catch', cannot: 'can', could: 'can',
  would: 'will', died: 'die', dead: 'die', death: 'die', feet: 'foot', teeth: 'tooth', lay: 'lie', lain: 'lie', rose: 'rise', risen: 'rise',
  shook: 'shake', stole: 'steal', stolen: 'steal', threw: 'throw', thrown: 'throw', woke: 'wake', grew: 'grow', grown: 'grow', led: 'lead',
  meant: 'mean', spent: 'spend', stuck: 'stick', struck: 'strike', bore: 'bear', born: 'bear', hid: 'hide', hidden: 'hide', rode: 'ride',
  bit: 'bite', blew: 'blow', drew: 'draw', drawn: 'draw', fought: 'fight', hung: 'hang', laid: 'lay', lit: 'light', rang: 'ring', shot: 'shoot',
}
const STOP = new Set(['the', 'a', 'an', 'to', 'of', 'in', 'on', 'at', 'for', 'and', 'or', 'etc', 'esp', 'e', 'g', 'with', 'by', 'from', 'as', 'be', 'one', 'someone', 'something', 'sth', 'sb'])

export function stem(w) {
  w = w.toLowerCase()
  if (IRREGULAR[w]) return IRREGULAR[w]
  if (w.length > 4) {
    w = w.replace(/(ies|ied)$/, 'y').replace(/(ing|edly|ed|ly|es|est|er|ness|ment|s)$/, '')
    // doubled consonant left by -ing / -ed (running → runn → run), and a silent e (making → mak)
    w = w.replace(/([b-df-hj-np-tv-z])\1$/, '$1')
  } else if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) w = w.slice(0, -1)
  return w.replace(/e$/, '')
}
/** Stems of the content words of an English text. */
export function stems(text) {
  const out = new Set()
  for (const w of text.toLowerCase().replace(/[’']/g, '').split(/[^a-z0-9]+/)) {
    if (!w || STOP.has(w)) continue
    out.add(stem(w))
  }
  return out
}

/** Split the segments' text back onto the tokens they were built from. */
export function tokensOfSegs(segs, tokens) {
  const out = []
  let k = 0
  for (const g of segs) {
    const mine = []
    let text = ''
    while (k < tokens.length && text.length < g.jp.length) { mine.push(tokens[k]); text += tokens[k].surface_form; k++ }
    if (text !== g.jp) return null
    out.push(mine)
  }
  return k === tokens.length ? out : null
}

const NEG = /(ない|ません|なかった|ませんでした|なく|なくて|ず|ぬ)$/
/** Everyday kana words that the reader gives one fixed plain meaning; never blanked. */
const CORE_KANA = new Set(['する', 'いる', 'ある', 'なる', 'いう', 'できる', 'くれる', 'もらう', 'あげる', 'くださる', 'ござる', 'おる', 'いただく', 'しまう', 'みる', 'おく', 'こと', 'もの', 'ところ', 'とき', 'ため', 'よう', 'ない', 'かかる', 'わかる', 'いい', 'よい', 'そう', 'こう', 'どう'])
const SLANG = /ねぇ|ねえ(?=じゃん)|じゃん|っす(?=[。！？!?]|$)|やがる|やがっ|ちまう|ちまっ/
const OLD_FORMS = /^(特殊・ジャ|特殊・ヤ|特殊・ヌ|不変化型)$/
/** Words too general to pick one meaning over another by. */
const LIGHT = new Set(['go', 'come', 'get', 'mak', 'tak', 'hav', 'do', 'giv', 'put', 'see', 'say', 'can', 'will', 'not', 'that', 'this', 'it', 'he', 'she', 'they', 'you', 'we', 'i', 'out', 'up', 'down', 'off', 'over', 'into', 'time', 'thing', 'way', 'person', 'place'])
const FUNCTION_NOUN = new Set(['の', 'ん'])

/**
 * @returns null when the record passes (segs may have a meaning blanked or corrected in place),
 *          or the reason it is rejected.
 */
export function strictGate({ segs, tokens, en, words, byWriting, reader, common }) {
  // classical grammar and dialect copulas (なり, べし, じゃ, や, ぬ)
  if (tokens.some((t) => /^文語/.test(t.conjugated_type ?? '') || (OLD_FORMS.test(t.conjugated_type ?? '') && t.surface_form !== 'ん' && t.basic_form !== 'う' && t.basic_form !== 'よう' && t.basic_form !== 'まい'))) return 'classical or dialect grammar'
  const text = segs.map((g) => g.jp).join('')
  if (SLANG.test(text)) return 'slang'
  if (/たまえ|給え/.test(text)) return 'classical or dialect grammar'
  // a line that starts with a quoting と / って is the tail of the sentence before it
  if (/^(と|って|という|とは)$/.test(segs[0]?.jp ?? '')) return 'not a full sentence'
  const parts = tokensOfSegs(segs, tokens)
  if (!parts) return 'not analysed'
  const eng = en === undefined ? null : stems(en)
  // stems of capitalised words of the translation, and of words that also appear in lower case
  const caps = new Set(), nameless = new Set()
  for (const w of (en ?? '').split(/[^A-Za-z]+/)) { if (/^[A-Z][a-z]+$/.test(w)) caps.add(stem(w)); else if (w) nameless.add(stem(w)) }
  let checked = 0, matched = 0
  for (let i = 0; i < segs.length; i++) {
    const g = segs[i], toks = parts[i]
    if (g.role === 'particle' || g.role === 'mark') continue
    // the explaining の / ん is grammar, not the noun 野
    if (FUNCTION_NOUN.has(g.jp)) { g.en = ''; continue }
    // a negative ending is "not", never "is"
    if (/^(is|is \(polite\)|was)$/.test(g.en ?? '') && NEG.test(g.jp)) g.en = 'not'
    // one kana standing alone as a word is nearly always a wrong split (し | つけ)
    const head = toks.find((t) => t.pos !== '接頭詞') ?? toks[0]
    if (g.jp.length === 1 && !hasKanji(g.jp) && (['動詞', '形容詞', '副詞'].includes(head.pos) || (head.pos === '名詞' && head.pos_detail_1 !== '接尾' && head.pos_detail_1 !== '数' && head.pos_detail_1 !== 'アルファベット'))) return 'stray kana'
    const nextSeg = segs[i + 1]
    const content = (x) => x && x.role !== 'particle' && x.role !== 'mark'
    // a lone kana that is a filler or an exclamation (え, ま) gets no dictionary meaning (え is not 絵 "picture");
    // two lone kana in a row are a word cut in pieces (お | ね | え | ちゃん)
    if (g.jp.length === 1 && !hasKanji(g.jp) && !/[0-9０-９]/.test(g.jp)) {
      if (content(nextSeg) && nextSeg.jp.length === 1 && !hasKanji(nextSeg.jp)) return 'stray kana'
      if (['フィラー', '感動詞', '接頭詞'].includes(head.pos)) g.en = ''
    }
    // one kanji that is the bare stem of a verb, run into the next word (振 | 返り): a compound cut in two
    if (g.jp.length === 1 && hasKanji(g.jp) && head.pos === '動詞' && content(nextSeg)) return 'compound cut in two'
    // a small っ cannot start a word (積 | っても)
    if (nextSeg && /^っ/.test(nextSeg.jp)) return 'compound cut in two'
    // 刑事さん, 警部さん: a title with さん is not a name
    if (g.en === '(name)' && byWriting.has(g.jp.replace(/(さん|くん|君|ちゃん|様|さま|たち|達)$/, ''))) g.en = ''
    // 〜すぎる after another word is "too much", not "to pass"
    if (/^すぎ/.test(g.jp) && content(segs[i - 1])) { g.en = 'too (much)'; continue }
    const whole = toks.length > 1 && byWriting.has(g.jp) ? g.jp : null
    // A compound the dictionary does not list is read piece by piece. That is safe for two full words
    // (都市 + 伝説) but not when a piece is a lone kanji (酒 + 害 is しゅがい, not さけがい), and not for
    // お / ご + a lone kanji, which in stories is usually a name (お隅).
    if (!whole && hasKanji(g.jp) && toks.length > 1) {
      const lone = (t) => t.surface_form.length === 1 && hasKanji(t.surface_form) && t.pos === '名詞' && t.pos_detail_1 !== '接尾' && t.pos_detail_1 !== '数'
      const kanjiNouns = toks.filter((t) => hasKanji(t.surface_form) && t.pos === '名詞' && t.pos_detail_1 !== '数')
      if (kanjiNouns.length >= 2 && toks.some(lone)) return 'compound reading not checked'
      if (toks[0].pos === '接頭詞' && toks[1] && lone(toks[1])) return 'compound reading not checked'
    }
    // いつ read as a form of the verb いる, and other one-off wrong word classes
    if (head.pos === '動詞' && /^(いつ|いつも)$/.test(g.jp)) return 'wrong word class'
    // かも + しれない is one expression ("might"), not the verb 知れる
    if (/^しれ(ない|ません|ぬ|なかった|ませんでした)/.test(g.jp) && /かも$/.test(segs[i - 1]?.jp ?? '')) { g.en = 'might'; continue }
    const { lemma, reading: lemmaReading } = reader.lemmaOf(head)
    const key = whole ?? lemma
    const ids = (byWriting.get(key) ?? []).filter((x) => !hasKanji(key) || words[x].kanji.some((k) => k.text === key))
    // every reading the dictionary allows for this writing, and how many of them are common
    const readings = new Map()
    for (const x of ids) for (const k of words[x].kana) if (k.appliesToKanji.includes('*') || k.appliesToKanji.includes(key)) readings.set(toHira(k.text), (readings.get(toHira(k.text)) ?? false) || k.common)
    const commonReadings = [...readings.values()].filter(Boolean).length
    const ambiguousKanji = hasKanji(key) && (commonReadings > 1 || (commonReadings === 0 && readings.size > 1))
    const ambiguousKana = !hasKanji(key) && ids.length > 1 && !CORE_KANA.has(lemma) && ['名詞', '動詞', '形容詞'].includes(head.pos)
    if (!eng) {
      // no translation to check against: a kanji word that can be read two common ways is not safe
      if (ambiguousKanji && !SAFE_READING.has(key)) return 'reading could be either of two'
      // a kana word that could be several words, with no translation to decide: no meaning shown
      if (ambiguousKana) g.en = ''
      continue
    }
    if (!g.en) continue
    const fits = (text, strict = false) => { for (const s of stems(text)) if (s.length >= (strict ? 3 : 2) && eng.has(s) && !(strict && LIGHT.has(s))) return true; return false }
    const glossesOf = (list) => list.flatMap((x) => words[x].sense.flatMap((s) => s.gloss.map((gl) => gl.text)))
    // a writing with more than one reading (語: ご / かたり): the translation has to back the entry that is read this way
    if (hasKanji(key) && readings.size > 1 && !whole && lemmaReading && !SAFE_READING.has(key)) {
      const mine = ids.filter((x) => words[x].kana.some((k) => toHira(k.text) === lemmaReading))
      const others = ids.filter((x) => !mine.includes(x))
      if (others.length && !glossesOf(mine).some((t) => fits(t)) && glossesOf(others).some((t) => fits(t, true))) return 'reading not backed by the translation'
    }
    // every entry the word could be, by its dictionary form written either way
    const all = hasKanji(key) ? ids : (byWriting.get(key) ?? [])
    const bare = (t) => t.replace(/\([^)]*\)/g, '')
    if (CORE_KANA.has(lemma)) {
      // いる is "be (there)" unless the translation says it is another いる (要る "to need")
      const top = [...all].sort((x, y) => common(y) - common(x))[0]
      if (!fits(g.en) && all.some((x) => x !== top && glossesOf([x]).some((t) => fits(bare(t), true)))) g.en = ''
      continue
    }
    checked++
    // the dictionary sense the shown meaning comes from; its other glosses are the same meaning in other words
    let shown = null
    for (const x of all) { shown = words[x].sense.find((s) => s.gloss.some((gl) => gl.text === g.en)) ?? null; if (shown) break }
    if (fits(g.en) || (shown && shown.gloss.some((gl) => fits(gl.text)))) {
      matched++
      // ジャック / Jack: a katakana word whose only support is a capitalised word of the translation is a name
      if (/^[ァ-ヺー]+$/.test(g.jp) && !/[A-Z]/.test(g.en) && !nameless.has([...stems(g.en)][0] ?? '') && [...stems(g.en)].some((s) => caps.has(s))) g.en = ''
      continue
    }
    // the translation uses a different sense of this word (円: yen / circle, 掛かる: take / hang): show none rather than the wrong one
    if (all.some((x) => words[x].sense.some((s) => s !== shown && s.gloss.some((gl) => fits(bare(gl.text), true))))) {
      if (shown) g.en = ''
      matched++
      continue
    }
    if (/^\((name|place)\)$/.test(g.en)) { matched++; continue }
    if (ambiguousKanji && !SAFE_READING.has(key)) return 'reading not backed by the translation'
    // a kana word that could be several words (ポール: pole / Paul), with nothing in the English to back it: no meaning shown
    if (ambiguousKana || /^[ァ-ヺー]+$/.test(g.jp)) g.en = ''
  }
  // the breakdown as a whole has to agree with the translation
  if (eng && checked >= 3 && matched / checked < 0.5) return 'meanings do not fit the translation'
  return null
}

/** Everyday words whose usual reading holds in nearly every sentence (the reader's own rules cover the exceptions). */
const SAFE_READING = new Set(['私', '今日', '明日', '昨日', '日本', '何', '人', '一人', '二人', '今', '中', '上', '下', '前', '時', '日', '月', '年', '本', '水', '物', '事', '所', '目', '手', '気', '大人', '子供', '彼', '彼女', '我々', '皆', '夕方', '午後', '午前', '名前', '言葉', '仕事', '学校', '先生', '友達', '誰', '何か', '何も', '行く', '来る', '言う', '出る', '分かる', '食べる', '飲む', '見る', '聞く', '書く', '読む', '話す', '思う', '知る', '持つ', '立つ', '座る', '歩く', '走る', '帰る', '買う', '売る', '作る', '使う', '会う', '待つ', '住む', '働く', '休む', '遊ぶ', '寝る', '起きる', '好き', '嫌い', '大きい', '小さい', '新しい', '古い', '良い', '悪い', '高い', '安い', '長い', '短い', '早い', '速い', '遅い', '多い', '少ない', '同じ', '大切', '大丈夫', '元気', '本当', '全部', '自分', '最近', '最後', '最初', '問題', '意味', '時間', '場所', '部屋', '電話', '電車', '病院', '銀行', '会社', '映画', '音楽', '写真', '料理', '旅行', '天気', '世界', '社会', '生活', '家族', '結婚', '勉強', '質問', '答え', '説明', '理由', '気持ち', '考え'])
