// Readings and per-word glosses for example sentences, checked against JMdict.
//
// kuromoji (IPADIC) reads every token on its own, so 一人 comes out as いち+にん,
// 日本人 as にっぽんじん and 月・水・金 as つき・みず・きん. This module fixes that:
//   1. fixTokens(): context rules on the whole sentence (weekday abbreviations,
//      後 あと/ご, 何 なに/なん, 我 われ, 行った いった…).
//   2. chunkReading(): numbers + counters are read with their sound changes
//      (一人 ひとり, 三本 さんぼん, ４月１日 しがつついたち); runs of tokens that
//      make up one JMdict word (一日中, 一人暮らし) use the dictionary reading; a
//      small table covers 熟字訓 and readings learners should see (今日 きょう…).
//      Every other kanji token is validated: its dictionary form must have a
//      JMdict reading that matches what kuromoji read, or the chunk is flagged.
//   3. glossChunk(): a short English meaning from the token's dictionary form
//      (lemma) and part of speech, or '' when there is no confident match.
import { toHira, hasKanji } from './kana.mjs'

const toFullDigits = (s) => s.replace(/[0-9]/g, (d) => String.fromCharCode(d.charCodeAt(0) + 0xfee0))
const toKata = (s) => s.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60))

// ---------------------------------------------------------------- fixed readings
/** Words whose reading kuromoji or the dictionary order gets wrong for learners. */
const OVERRIDE = {
  一人: 'ひとり', 二人: 'ふたり', 日本: 'にほん', 日本人: 'にほんじん', 日本語: 'にほんご', 日本中: 'にほんじゅう',
  今日: 'きょう', 明日: 'あした', 昨日: 'きのう', 今朝: 'けさ', 今年: 'ことし', 一昨日: 'おととい', 明後日: 'あさって',
  一昨年: 'おととし', 大人: 'おとな', 下手: 'へた', 上手: 'じょうず', 二十歳: 'はたち', 一緒: 'いっしょ', 果物: 'くだもの',
  眼鏡: 'めがね', 時計: 'とけい', 部屋: 'へや', 景色: 'けしき', 何時: 'なんじ', 一人っ子: 'ひとりっこ',
  一人暮らし: 'ひとりぐらし', 一人一人: 'ひとりひとり', 一人ひとり: 'ひとりひとり', 一人ぼっち: 'ひとりぼっち',
  一日中: 'いちにちじゅう', 世界中: 'せかいじゅう', 一晩中: 'ひとばんじゅう', 一年中: 'いちねんじゅう', 一日一日: 'いちにちいちにち',
  お土産: 'おみやげ', 土産: 'みやげ', 博士: 'はかせ', 迷子: 'まいご', 真面目: 'まじめ', 七夕: 'たなばた', 五月雨: 'さみだれ',
  上着: 'うわぎ', 下着: 'したぎ', 何故: 'なぜ', 何処: 'どこ', 一体: 'いったい', 一番: 'いちばん', 一生懸命: 'いっしょうけんめい',
  我々: 'われわれ', 我が: 'わが', 一言: 'ひとこと', 一息: 'ひといき', 一口: 'ひとくち', 一目: 'ひとめ', 一休み: 'ひとやすみ',
  月曜: 'げつよう', 火曜: 'かよう', 水曜: 'すいよう', 木曜: 'もくよう', 金曜: 'きんよう', 土曜: 'どよう', 日曜: 'にちよう',
}

const WEEKDAY = { 月: ['げつ', 'Mon.'], 火: ['か', 'Tue.'], 水: ['すい', 'Wed.'], 木: ['もく', 'Thu.'], 金: ['きん', 'Fri.'], 土: ['ど', 'Sat.'], 日: ['にち', 'Sun.'] }

// ---------------------------------------------------------------- numbers
const KDIG = { 〇: 0, 零: 0, 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 }
const KUNIT = { 十: 10, 百: 100, 千: 1000 }

/** '１２' / '12' / '二十五' / '三千' → number, or null. */
export function parseNumber(s) {
  const half = s.replace(/[０-９]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 0xfee0)).replace(/[,，]/g, '')
  if (/^\d+$/.test(half)) return half.length > 8 ? null : +half
  if (!/^(?:[〇零一二三四五六七八九十百千万]|\d+)+$/.test(half)) return null
  // positional kanji digits (二〇一〇)
  if (/^[〇零一二三四五六七八九]{2,}$/.test(s)) return +[...s].map((c) => KDIG[c]).join('')
  let total = 0
  let section = 0
  let digit = null
  // digit runs count as one digit value (５千 = 5000, ５０万 = 500000)
  for (const c of half.match(/\d+|./g)) {
    if (/^\d+$/.test(c) || c in KDIG) {
      if (digit !== null) return null
      digit = /^\d+$/.test(c) ? +c : KDIG[c]
    } else if (c in KUNIT) {
      section += (digit ?? 1) * KUNIT[c]
      digit = null
    } else if (c === '万') {
      total += (section + (digit ?? 0) || 1) * 10000
      section = 0
      digit = null
    }
  }
  return total + section + (digit ?? 0)
}

const ONES = ['', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう']
function under10000(n) {
  let r = ''
  const th = Math.floor(n / 1000), h = Math.floor(n / 100) % 10, t = Math.floor(n / 10) % 10, o = n % 10
  if (th) r += th === 1 ? 'せん' : th === 3 ? 'さんぜん' : th === 8 ? 'はっせん' : ONES[th] + 'せん'
  if (h) r += h === 1 ? 'ひゃく' : h === 3 ? 'さんびゃく' : h === 6 ? 'ろっぴゃく' : h === 8 ? 'はっぴゃく' : ONES[h] + 'ひゃく'
  if (t) r += (t === 1 ? '' : ONES[t]) + 'じゅう'
  if (o) r += ONES[o]
  return r
}
/** 0 … 99,999,999 in hiragana. */
export function readNumber(n) {
  if (n === 0) return 'ぜろ'
  if (!Number.isInteger(n) || n < 0 || n >= 1e8) return null
  const man = Math.floor(n / 10000)
  return (man ? under10000(man) + 'まん' : '') + under10000(n % 10000)
}

/** Counters: base reading and the forms that change after 1, 3, 4, 6, 7, 8, 9, 10 and 何. */
const H_COUNTER = (base, p, b) => ({ base, 1: 'いっ' + p, 3: 'さん' + b, 6: 'ろっ' + p, 8: 'はっ' + p, 10: 'じゅっ' + p, q: 'なん' + b })
const K_COUNTER = (base, gem = 'いっ' + base) => ({ base, 1: gem, 6: 'ろっ' + base, 8: 'はっ' + base, 10: 'じゅっ' + base, q: 'なん' + base })
const COUNTERS = {
  本: H_COUNTER('ほん', 'ぽん', 'ぼん'),
  杯: H_COUNTER('はい', 'ぱい', 'ばい'),
  匹: H_COUNTER('ひき', 'ぴき', 'びき'),
  泊: { base: 'はく', 1: 'いっぱく', 3: 'さんぱく', 6: 'ろっぱく', 8: 'はっぱく', 10: 'じゅっぱく', q: 'なんぱく' },
  分: { base: 'ふん', 1: 'いっぷん', 3: 'さんぷん', 4: 'よんぷん', 6: 'ろっぷん', 8: 'はっぷん', 10: 'じゅっぷん', q: 'なんぷん' },
  回: K_COUNTER('かい'),
  個: K_COUNTER('こ'),
  ヶ月: K_COUNTER('かげつ'), か月: K_COUNTER('かげつ'), カ月: K_COUNTER('かげつ'), ヵ月: K_COUNTER('かげつ'), ケ月: K_COUNTER('かげつ'),
  ヶ国: K_COUNTER('かこく'), か国: K_COUNTER('かこく'), カ国: K_COUNTER('かこく'),
  階: { ...K_COUNTER('かい'), 3: 'さんがい', q: 'なんがい' },
  軒: { ...K_COUNTER('けん'), 3: 'さんげん', q: 'なんげん' },
  冊: { base: 'さつ', 1: 'いっさつ', 8: 'はっさつ', 10: 'じゅっさつ', q: 'なんさつ' },
  歳: { base: 'さい', 1: 'いっさい', 8: 'はっさい', 10: 'じゅっさい', 20: 'はたち', q: 'なんさい' },
  才: { base: 'さい', 1: 'いっさい', 8: 'はっさい', 10: 'じゅっさい', 20: 'はたち', q: 'なんさい' },
  足: { base: 'そく', 1: 'いっそく', 3: 'さんぞく', 8: 'はっそく', 10: 'じゅっそく', q: 'なんぞく' },
  度: { base: 'ど', q: 'なんど' },
  人: { base: 'にん', 4: 'よにん', 7: 'ななにん', exact: { 1: 'ひとり', 2: 'ふたり' }, q: 'なんにん' },
  日: {
    base: 'にち', 4: 'よっか', 7: 'しちにち', 9: 'くにち', q: 'なんにち',
    exact: { 2: 'ふつか', 3: 'みっか', 4: 'よっか', 5: 'いつか', 6: 'むいか', 7: 'なのか', 8: 'ようか', 9: 'ここのか', 10: 'とおか', 14: 'じゅうよっか', 20: 'はつか', 24: 'にじゅうよっか' },
  },
  時: { base: 'じ', 4: 'よじ', 7: 'しちじ', 9: 'くじ', q: 'なんじ' },
  時間: { base: 'じかん', 4: 'よじかん', 7: 'ななじかん', 9: 'くじかん', q: 'なんじかん' },
  月: { base: 'がつ', 4: 'しがつ', 7: 'しちがつ', 9: 'くがつ', q: 'なんがつ' },
  年: { base: 'ねん', 4: 'よねん', 7: 'ななねん', 9: 'きゅうねん', q: 'なんねん' },
  年間: { base: 'ねんかん', 4: 'よねんかん', q: 'なんねんかん' },
  円: { base: 'えん', 4: 'よえん', q: 'なんえん' },
  枚: { base: 'まい', q: 'なんまい' },
  台: { base: 'だい', q: 'なんだい' },
  番: { base: 'ばん', q: 'なんばん' },
  番目: { base: 'ばんめ', q: 'なんばんめ' },
  名: { base: 'めい', q: 'なんめい' },
  週間: K_COUNTER('しゅうかん'),
  秒: { base: 'びょう', q: 'なんびょう' },
  倍: { base: 'ばい', q: 'なんばい' },
  つ: { base: '', exact: { 1: 'ひとつ', 2: 'ふたつ', 3: 'みっつ', 4: 'よっつ', 5: 'いつつ', 6: 'むっつ', 7: 'ななつ', 8: 'やっつ', 9: 'ここのつ' }, q: 'いくつ' },
  曜日: { base: '' },
}
const COUNTER_GLOSS = { 人: ['person', 'people'], 日: ['day', 'days'], 時: ["o'clock", "o'clock"], 時間: ['hour', 'hours'], 分: ['minute', 'minutes'], 年: ['year', 'years'], 歳: ['year old', 'years old'], 才: ['year old', 'years old'], 回: ['time', 'times'], 円: ['yen', 'yen'], 冊: ['book', 'books'], 枚: ['sheet', 'sheets'], 階: ['floor', 'floors'], 週間: ['week', 'weeks'], ヶ月: ['month', 'months'], か月: ['month', 'months'], 秒: ['second', 'seconds'], 個: ['piece', 'pieces'], 本: ['(long thing)', '(long things)'], 匹: ['animal', 'animals'], 杯: ['cup', 'cups'], つ: ['thing', 'things'] }

/** Reading of n + counter, or null when unsure. q = 何 (how many). */
function counterReading(n, counter, { date = false } = {}) {
  const c = COUNTERS[counter]
  if (!c) return null
  if (n === 'q') return c.q ?? null
  if (n === 0) return 'ぜろ' + c.base
  if (counter === '日' && n === 1) return date ? 'ついたち' : 'いちにち'
  if (c.exact?.[n]) return c.exact[n]
  if (counter === 'つ') return n === 10 ? 'とお' : null
  if (counter === '月' && n > 12) return null
  if (c[n]) return c[n] // 1–10 and 20 (はたち)
  if (n < 10) return ONES[n] + c.base
  const lastDigit = n % 10
  if (lastDigit) {
    const pre = readNumber(n - lastDigit)
    return pre && pre + (c[lastDigit] ?? ONES[lastDigit] + c.base)
  }
  if (n % 100) {
    // …10, …20: the じゅう takes the sound change (にじゅっぷん)
    const tens = (n % 100) / 10
    const pre = n >= 100 ? readNumber(n - (n % 100)) : ''
    return pre === null ? null : pre + (tens === 1 ? '' : ONES[tens]) + (c[10] ?? 'じゅう' + c.base)
  }
  // 100, 2000…: ひゃっぽん-style changes are not worth guessing
  if (/^[はひふへほかきくけこさしすせそ]/.test(c.base)) return null
  return readNumber(n) + c.base
}

const QUESTION_GLOSS = { 時: 'what time', 日: 'what day', 月: 'what month', 年: 'what year', 曜日: 'what day of the week', 歳: 'how old', 才: 'how old', 回: 'how many times', 人: 'how many people' }
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const ordinal = (n) => n + (n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th')

// ---------------------------------------------------------------- reader
/**
 * @param words jmdict-simplified words
 * @param byWriting Map writing → word indices
 * @param common (wordIndex) → commonness 1–5
 * @param usage (wordIndex) → how many Tatoeba sentences use the word
 */
export function makeReader({ words, byWriting, common, usage }) {
  const score = (i) => common(i) * 1e6 + Math.min(usage(i), 999999)
  /** Entries that have `text` as a kanji writing, most common first. */
  const kanjiEntries = (text) => {
    const ids = byWriting.get(toFullDigits(text)) ?? []
    return ids.filter((i) => words[i].kanji.some((k) => k.text === toFullDigits(text))).sort((a, b) => score(b) - score(a))
  }
  const readingsFor = (i, text) =>
    words[i].kana.filter((k) => k.appliesToKanji.includes('*') || k.appliesToKanji.includes(toFullDigits(text)))
  /** All readings JMdict knows for a writing, and the one a learner should see. */
  function dictReadings(text) {
    const ids = kanjiEntries(text)
    if (!ids.length) return null
    const all = new Map() // hira → common?
    for (const i of ids) for (const k of readingsFor(i, text)) {
      const h = toHira(k.text)
      all.set(h, (all.get(h) ?? false) || k.common)
    }
    const best = readingsFor(ids[0], text)
    const pref = toHira((best.find((k) => k.common) ?? best[0])?.text ?? '')
    return { all, pref }
  }

  const isNum = (t) => t.pos === '名詞' && t.pos_detail_1 === '数'
  const noConj = (t) => ['名詞', '接頭詞', '副詞', '連体詞', '接続詞', '感動詞'].includes(t.pos) || t.surface_form === t.basic_form
  const tokRead = (t) => (!hasKanji(t.surface_form) && !/[0-9０-９]/.test(t.surface_form) ? toHira(t.surface_form) : t.reading && t.reading !== '*' ? toHira(t.reading) : null)

  /** Context rules over the whole sentence; returns new token objects. */
  function fixTokens(tokens) {
    const ts = tokens.map((t) => ({ ...t }))
    for (let i = 0; i < ts.length; i++) {
      const t = ts[i], prev = ts[i - 1], next = ts[i + 1], s = t.surface_form
      // 3月, 5人 with ASCII digits: kuromoji reads the counter as a plain noun (月 つき); make it a counter
      if (prev && isNum(prev) && t.pos === '名詞' && t.pos_detail_1 !== '数' && COUNTERS[s] && COUNTERS[s].base) {
        t.pos_detail_1 = '接尾'
        t.pos_detail_2 = '助数詞'
      }
      // 月・水・金, 火曜, (土)
      if (WEEKDAY[s]) {
        const wd = (x) => x && WEEKDAY[x.surface_form]
        const inList = (next?.surface_form === '・' && wd(ts[i + 2])) || (prev?.surface_form === '・' && wd(ts[i - 2]))
        const inParens = /^[（(]$/.test(prev?.surface_form ?? '') && /^[）)]$/.test(next?.surface_form ?? '')
        if (inList || inParens) {
          t.reading = toKata(WEEKDAY[s][0])
          t.weekday = WEEKDAY[s][1]
        }
      }
      // 行った / 行って: kuromoji often picks 行う (おこなう); 行く is far more common unless there is an object
      if (t.basic_form === '行う' && /^行っ/.test(s) && prev?.surface_form !== 'を') {
        t.basic_form = '行く'
        t.reading = 'イッ'
      }
      // 我 on its own is われ (我に返る); わが is 我が
      if (s === '我' && next?.surface_form !== 'が') t.reading = 'ワレ'
      // 後: ご after a number/counter/noun (三日後, 授業後), otherwise あと (後に, 食べた後, 後で)
      if (s === '後' && t.reading === 'ゴ') {
        const afterNoun = prev && prev.pos === '名詞' && !['代名詞', '非自立'].includes(prev.pos_detail_1)
        if (!afterNoun) t.reading = 'アト'
      }
      // 何: なん before だ/で/です/の/と and counters, なに elsewhere
      if (s === '何' && t.pos === '名詞') {
        const n = next?.surface_form ?? ''
        t.reading = /^(だ|で|です|の|と|なん)/.test(n) || next?.pos_detail_2 === '助数詞' ? 'ナン' : 'ナニ'
      }
      if (s === '何時' && t.reading === 'イツ') t.reading = 'ナンジ'
      // 二人の間, 私たちの間: あいだ (ま is "room / pause")
      if (s === '間' && t.reading === 'マ' && prev?.surface_form === 'の') t.reading = 'アイダ'
      // 日本 / 日本人: にほん is the everyday reading
      if (/^日本/.test(s) && /^ニッポン/.test(t.reading ?? '')) t.reading = t.reading.replace(/^ニッポン/, 'ニホン')
    }
    return ts
  }

  /**
   * Reading of one chunk (seg). `after` is the token that follows the chunk (or undefined).
   * @returns {{ reading?: string, bad: string[], unverified: number }}
   */
  function chunkReading(tokens, before, after) {
    const out = { reading: '', bad: [], unverified: 0 }
    let i = 0
    while (i < tokens.length) {
      const t = tokens[i]
      // --- number (+ counter)
      if (isNum(t)) {
        let j = i
        while (j < tokens.length && isNum(tokens[j])) j++
        const numText = tokens.slice(i, j).map((x) => x.surface_form).join('')
        const n = numText === '何' ? 'q' : parseNumber(numText)
        // counter: one or two following tokens (時間, ヶ月, 番目)
        let cnt = null
        let k = j
        for (const len of [2, 1]) {
          const text = tokens.slice(j, j + len).map((x) => x.surface_form).join('')
          if (j + len <= tokens.length && COUNTERS[text]) { cnt = text; k = j + len; break }
        }
        const dictSpan = longestDict(tokens, i)
        if (dictSpan && dictSpan.end > k && dictSpan.reading) {
          out.reading += dictSpan.reading
          i = dictSpan.end
          continue
        }
        // 数人, 数年: "several"
        if (numText === '数' && cnt && COUNTERS[cnt].base) { out.reading += 'すう' + COUNTERS[cnt].base; i = k; continue }
        if (n === null) { out.bad.push(`number ${numText}`); i = j; continue }
        if (cnt) {
          // 十分: じゅうぶん (enough) unless it is about minutes (十分間, 十分後, 十分ほど)
          const nextText = (tokens[k] ?? after)?.surface_form ?? ''
          if (numText === '十' && cnt === '分' && !/^(間|後|前|ほど|くらい|ぐらい|以内|遅れ|待)/.test(nextText)) {
            out.reading += 'じゅうぶん'
            i = k
            continue
          }
          const prevTok = tokens[i - 1] ?? before
          const date = cnt === '日' && !!prevTok && /月$/.test(prevTok.surface_form) && prevTok.pos === '名詞'
          const r = counterReading(n, cnt, { date })
          if (r === null) { out.bad.push(`counter ${numText}${cnt}`); i = k; continue }
          out.reading += r
          i = k
          continue
        }
        if (n === 'q') { out.reading += 'なん'; i = j; continue }
        const r = readNumber(n)
        if (r === null) out.bad.push(`number ${numText}`)
        else out.reading += r
        i = j
        continue
      }
      // --- dictionary word spanning tokens / fixed readings
      const span = longestDict(tokens, i)
      if (span) {
        if (span.reading === null) out.bad.push(`reading ${span.text}`)
        else out.reading += span.reading
        i = span.end
        continue
      }
      // --- single token, validated by its dictionary form
      const r = tokRead(t)
      if (r === null) { out.bad.push(`no reading ${t.surface_form}`); i++; continue }
      if (hasKanji(t.surface_form) && !t.weekday && t.pos_detail_1 !== '接尾' && t.pos !== '接頭詞') {
        const v = validate(t, r)
        if (v === false) out.bad.push(`mismatch ${t.surface_form}(${r})`)
        else if (v === null) out.unverified++
      } else if (hasKanji(t.surface_form) && !t.weekday) out.unverified++
      out.reading += r
      i++
    }
    if (out.bad.length) delete out.reading
    return out
  }

  /** Longest run of tokens from i (2–4 tokens, or 1 token in OVERRIDE) that is one dictionary word. */
  function longestDict(tokens, i) {
    for (let end = Math.min(tokens.length, i + 4); end > i; end--) {
      const part = tokens.slice(i, end)
      const text = part.map((x) => x.surface_form).join('')
      if (OVERRIDE[text]) return { text, end, reading: OVERRIDE[text] }
      if (end - i < 2 || !hasKanji(text) || !part.every(noConj)) continue
      if (part.some((x) => x.pos === '記号')) continue
      const d = dictReadings(text)
      if (!d) continue
      const joined = part.map(tokRead)
      const k = joined.every((x) => x !== null) ? joined.join('') : null
      // keep kuromoji's reading if JMdict lists it as common (or the word has no common reading)
      const keep = k !== null && d.all.has(k) && (d.all.get(k) || ![...d.all.values()].some(Boolean))
      return { text, end, reading: keep ? k : d.pref || null }
    }
    return null
  }

  /** Dictionary form + its reading for a token, from kuromoji's surface reading. */
  function lemmaOf(t) {
    const s = t.surface_form, b = t.basic_form && t.basic_form !== '*' ? t.basic_form : s
    const r = tokRead(t)
    if (r === null) return { lemma: b, reading: null }
    if (b === '来る') return { lemma: b, reading: 'くる' }
    if (s === b) return { lemma: b, reading: r }
    let p = 0
    while (p < s.length && s[p] === b[p]) p++
    const tailS = toHira(s.slice(p)), tailB = toHira(b.slice(p))
    if (hasKanji(tailS) || hasKanji(tailB) || !r.endsWith(tailS)) return { lemma: b, reading: null }
    return { lemma: b, reading: r.slice(0, r.length - tailS.length) + tailB }
  }

  /** true = reading matches JMdict, false = contradicts it, null = word not in the dictionary. */
  function validate(t, r) {
    const { lemma, reading } = lemmaOf(t)
    const d = dictReadings(lemma)
    if (!d) {
      // a 名詞 that is a JMdict word by surface (e.g. conjugated noun forms) still counts
      const d2 = dictReadings(t.surface_form)
      return d2 ? d2.all.has(r) : null
    }
    if (reading === null) return null
    return d.all.has(reading)
  }

  // ---------------------------------------------------------------- glosses
  const POS_OK = {
    動詞: (p) => /^v(?!s$)/.test(p) || p === 'aux-v',
    形容詞: (p) => p === 'adj-i' || p === 'adj-ix' || p === 'aux-adj',
    形容動詞語幹: (p) => p === 'adj-na' || p === 'n' || p === 'adj-no',
    名詞: (p) => ['n', 'pn', 'n-adv', 'n-t', 'n-suf', 'n-pref', 'num', 'adj-no', 'ctr', 'adj-na', 'exp', 'adv'].includes(p),
    副詞: (p) => p === 'adv' || p === 'adv-to' || p === 'n-adv' || p === 'exp',
    連体詞: (p) => p === 'adj-pn' || p === 'adj-f' || p === 'exp',
    接続詞: (p) => p === 'conj' || p === 'exp',
    感動詞: (p) => p === 'int' || p === 'exp',
  }
  /** Very common kana verbs whose first JMdict match is not what a learner needs. */
  const KANA_GLOSS = {
    する: 'do', いる: 'be (there)', ある: 'be (there) / have', なる: 'become', いう: 'say', できる: 'can do',
    くれる: 'give (me)', もらう: 'receive', あげる: 'give', くださる: 'give (me)', ござる: 'be (polite)', おる: 'be (humble)',
    いただく: 'receive (humble)', しまう: 'finish / end up', みる: 'try / see', おく: 'put / do in advance',
    こと: 'thing', もの: 'thing', ところ: 'place', とき: 'time', ため: 'for / because', よう: 'like / way',
    ない: 'not', かかる: 'take (time, money)', わかる: 'understand', いい: 'good', よい: 'good', そう: 'so / like that', こう: 'like this', どう: 'how',
  }

  /** Common one-kanji words whose first JMdict sense is only one of two everyday meanings. */
  const WORD_GLOSS = {
    月: 'moon / month', 日: 'day / sun', 方: 'direction / person', 時: 'time / when', 間: 'between / during',
    前: 'before / in front', 後: 'after / behind', 中: 'inside / during', 上: 'above / on', 下: 'below / under',
    気: 'mind / mood', 手: 'hand', 事: 'thing', 物: 'thing', 人: 'person', 家: 'house / home', 所: 'place', 金: 'money / gold',
  }

  function senseGloss(i, lemma, ok) {
    const w = words[i]
    for (const s of w.sense) {
      const applies = s.appliesToKanji.includes('*') || s.appliesToKanji.includes(lemma) || !hasKanji(lemma)
      if (applies && s.partOfSpeech.some(ok) && s.gloss[0]) return s.gloss[0].text
    }
    return null
  }

  /** Best entry for a lemma with a POS check; null when two different words are equally likely. */
  function entryFor(lemma, reading, posKey) {
    const ok = POS_OK[posKey] ?? (() => true)
    const full = toFullDigits(lemma)
    let ids = byWriting.get(full) ?? []
    if (hasKanji(lemma)) ids = ids.filter((i) => words[i].kanji.some((k) => k.text === full))
    if (reading) {
      const r = ids.filter((i) => words[i].kana.some((k) => toHira(k.text) === reading))
      if (r.length) ids = r
      else if (hasKanji(lemma)) return null // dictionary has the writing but not this reading
    }
    ids = ids.filter((i) => words[i].sense.some((s) => s.partOfSpeech.some(ok)))
    if (!ids.length) return null
    // a word written in kana: entries normally written in kana count one level more common
    const kanaBonus = (i) => (!hasKanji(lemma) && (!words[i].kanji.length || words[i].sense[0].misc.includes('uk')) ? 1 : 0)
    const c = (i) => common(i) + kanaBonus(i)
    ids = [...ids].sort((a, b) => c(b) - c(a) || usage(b) - usage(a))
    const [a, b] = ids
    if (b !== undefined && !(c(a) > c(b) || (c(a) === c(b) && usage(a) >= 3 * usage(b) + 3))) return null // two different words, too close to call
    const g = senseGloss(ids[0], lemma, ok)
    return g ? { i: ids[0], gloss: g } : null
  }

  /** Short English for one chunk: string, '' (no confident meaning), or undefined (particles, marks). */
  function glossChunk(tokens, kind, reading, before) {
    if (kind === 'mark' || kind === 'particle') return undefined
    const first = tokens[0]
    if (kind === 'copula') return /^(でし|だっ)/.test(first.surface_form) || tokens.at(-1).basic_form === 'た' ? 'was' : first.surface_form === 'です' ? 'is (polite)' : 'is'
    if (tokens.some((t) => t.weekday)) return tokens.filter((t) => t.weekday).map((t) => t.weekday).join(' ')
    const text = tokens.map((t) => t.surface_form).join('')
    // a whole-chunk dictionary word made of several tokens (一人前, 一日中)
    if (tokens.length > 1 && tokens.every(noConj) && isNum(first)) {
      const e = entryFor(text, reading ?? null, '名詞')
      if (e) return e.gloss
    }
    // number + counter: "2 people", "3 o'clock"
    if (isNum(first)) {
      const numText = tokens.filter(isNum).map((t) => t.surface_form).join('')
      const n = parseNumber(numText)
      let rest = tokens.slice(tokens.filter(isNum).length).map((t) => t.surface_form).join('')
      const tail = COUNTER_GLOSS[rest] ? undefined : /(後|前|間|目|頃|ごろ|ずつ)$/.exec(rest)?.[1]
      if (tail) rest = rest.slice(0, -tail.length)
      const after = { 後: ' later', 前: ' ago', 頃: ' or so', ごろ: ' or so', ずつ: ' each' }[tail] ?? ''
      const cg = COUNTER_GLOSS[rest]
      if (numText === '数' && cg) return `several ${cg[1]}`
      if (numText === '何') return QUESTION_GLOSS[rest] ?? (cg ? `how many ${cg[1]}` : '')
      if (n !== null && rest === '日' && (reading === 'ついたち' || /月$/.test(before?.surface_form ?? ''))) return `the ${ordinal(n)}`
      if (n !== null && rest === '月' && !tail) return MONTHS[n - 1] ?? ''
      if (n !== null && cg) return `${n} ${n === 1 ? cg[0] : cg[1]}${after}`
      if (n !== null && !rest && !tail) return String(n)
      return ''
    }
    if (tokens.some((t) => t.pos_detail_2 === '人名')) return '(name)'
    // する, いる, ある…: one plain meaning, whatever endings follow
    const lead = tokens.find((t) => t.pos !== '接頭詞')
    if (lead && KANA_GLOSS[lead.basic_form] && !hasKanji(lead.surface_form) && tokens.every((t) => t === lead || ['助動詞', '助詞'].includes(t.pos) || t.pos_detail_1 === '非自立' || t.pos_detail_1 === '接尾')) return KANA_GLOSS[lead.basic_form]
    // the whole chunk as one dictionary word (日本人, お茶, 一人暮らし)
    if (WORD_GLOSS[text]) return WORD_GLOSS[text]
    if (tokens.every(noConj)) {
      const e = entryFor(text, reading ?? (hasKanji(text) ? null : toHira(text)), tokens.at(-1).pos === '名詞' ? '名詞' : tokens.at(-1).pos)
      if (e) return e.gloss
    }
    // otherwise the head word's dictionary form
    let head = tokens.find((t) => t.pos !== '接頭詞')
    if (!head) return ''
    // a compound noun that is not in the dictionary (輸入車, 失業者数): the head alone would mislead
    const NAME_SUFFIX = /^(さん|くん|君|ちゃん|様|さま|たち|達|ら|方|先生)$/
    const restNouns = tokens.slice(tokens.indexOf(head) + 1).filter((t) => t.pos === '名詞' && !NAME_SUFFIX.test(t.surface_form) && t.pos_detail_1 !== '非自立')
    if (head.pos === '名詞' && restNouns.length && !(head.pos_detail_1 === 'サ変接続' && tokens.some((t) => t.basic_form === 'する'))) return ''
    // サ変 noun + する (勉強した): the noun carries the meaning
    let posKey = head.pos === '名詞' && head.pos_detail_1 === '形容動詞語幹' ? '形容動詞語幹' : head.pos
    if (head.pos === '名詞' && head.pos_detail_1 === 'サ変接続' && tokens.some((t) => t.basic_form === 'する')) posKey = '名詞'
    const { lemma, reading: lr } = lemmaOf(head)
    if (KANA_GLOSS[lemma]) return KANA_GLOSS[lemma]
    if (head.pos_detail_1 === '非自立' || head.pos_detail_1 === '接尾') return ''
    const e = entryFor(lemma, lr, posKey)
    if (e) return e.gloss
    // prefixed noun: お + 茶 → 茶
    if (tokens[0].pos === '接頭詞' && tokens.length > 1) {
      const e2 = entryFor(lemmaOf(tokens[1]).lemma, lemmaOf(tokens[1]).reading, tokens[1].pos)
      if (e2) return e2.gloss
    }
    if (tokens.some((t) => t.pos_detail_2 === '地域')) return '(place)'
    return ''
  }

  return { fixTokens, chunkReading, glossChunk, lemmaOf, counterReading, dictReadings }
}

export { counterReading }
