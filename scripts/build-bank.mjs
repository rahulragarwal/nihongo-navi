#!/usr/bin/env node
// Builds the sentence bank served from public/bank/ (read by src/lib/bank.ts).
//   npm run build:bank
// Separate from build-data.mjs (which wipes public/data); this script only writes public/bank.
// Downloads are cached in scripts/.cache. Sources and their licences: scripts/lib/bank-sources.mjs.
//
// Every sentence has to pass a gate before it is stored; nothing is repaired:
//   - only ordinary Japanese characters, 4–60 long, not seen before (compared without punctuation)
//   - not rude or adult, not tagged on Tatoeba as wrong / unnatural / dialect / archaic
//   - Tatoeba: written by a native speaker, or part of the editor-maintained word index
//   - kuromoji knows every word (no guessed words)
//   - every kanji reading agrees with JMdict (none contradicted, none unchecked)
//   - translated sources: an English line of plausible length
//   - a second analyser (Lindera + UniDic) agrees on the word boundaries, the readings and the words
//   - Aozora: the readings agree with the furigana printed in the book
//   - every word has a meaning shown
//
// Output:
//   s/<floor(n / per)>.json   sentences, { "<n>": record }; a word's examples are neighbours
//   w/<id % W>.json  dictionary entry id → [total, [N5 ids], [N4], [N3], [N2], [N1]] (easiest and shortest first)
//   u/<id % W>.json  dictionary entry id → [[pattern, how many sentences, example sentence number], …] (学校に行く)
//   x/<hash % X>.json  hash of the sentence without punctuation → sentence number(s)
//   works.json       Aozora work id → [title, author]
//   meta.json        counts, coverage, layout
import fs from 'node:fs'
import path from 'node:path'
import readline from 'node:readline'
import { CACHE, download, extractTar, listFiles } from './lib/download.mjs'
import { fetchJmdict, fetchJmdictPriority, fetchTatoeba, fetchTatoebaDetails, fetchTatoebaTags } from './lib/sources.mjs'
import { convertWord } from './lib/jmdict.mjs'
import { toHira, hasKanji } from './lib/kana.mjs'
import { loadTokenizer, segment } from './lib/segment.mjs'
import { makeReader } from './lib/readings.mjs'
import { isUnsuitable, isBadTag } from './lib/sentence-filter.mjs'
import { strictGate } from './lib/bank-gate.mjs'
import { loadWitness, witness, readRuby } from './lib/bank-witness.mjs'
import { tokensOfSegs } from './lib/bank-gate.mjs'
import { parseCsv, fetchKftt, fetchCommonVoice, fetchJlptVocabAll, aozoraWorks, fetchAozora, aozoraText, splitSentences } from './lib/bank-sources.mjs'

const ROOT = path.resolve(import.meta.dirname, '..')
const OUT = process.env.BANK_OUT || path.join(ROOT, 'public', 'bank') // BANK_OUT: somewhere else, for trial runs
const AUDIT = process.env.BANK_AUDIT // file for a random sample of accepted records
const LIMIT = Number(process.env.BANK_LIMIT) || Infinity // per source, for quick trial runs

const MIN_CHARS = 4
const MAX_CHARS = 60
const MAX_SEGS = 30
/** Sentences kept per dictionary entry and level. */
const PER_LEVEL = Number(process.env.BANK_PER_LEVEL) || 30
const SHARD_BYTES = 40 * 1024
const W_SHARDS = 512
const X_SHARDS = 256

const t0 = Date.now()
const log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s]`, ...a)
async function eachLine(file, fn) {
  const rl = readline.createInterface({ input: fs.createReadStream(file, 'utf8'), crlfDelay: Infinity })
  for await (const line of rl) if (line) fn(line)
}

// ---------------------------------------------------------------- dictionary
log('fetching sources (cached in scripts/.cache)…')
const [jm, pri, tat, tatDetails, tatTags, kftt, cvFiles, jlptFiles] = await Promise.all([
  fetchJmdict(), fetchJmdictPriority(), fetchTatoeba(), fetchTatoebaDetails(), fetchTatoebaTags(), fetchKftt(), fetchCommonVoice(), fetchJlptVocabAll(),
])
if (!jm) { console.error('JMdict is required; aborting.'); process.exit(1) }
const words = JSON.parse(fs.readFileSync(jm.jmdict, 'utf8')).words
const byWriting = new Map()
words.forEach((w, i) => {
  for (const x of [...w.kanji, ...w.kana]) {
    const a = byWriting.get(x.text) ?? []
    if (!a.includes(i)) a.push(i)
    byWriting.set(x.text, a)
  }
})
log(`JMdict common entries: ${words.length}`)

// Tatoeba word index: how often each entry is used (for commonness), and which entries a sentence uses
const tatoebaCount = new Map()
const tatIndex = new Map() // jpn sentence id → { eng: string, wis: number[], good: boolean }
if (tat) {
  const TOKEN = /^([^([{~]+)(?:\(([^)]*)\))?(?:\[(\d+)\])?(?:\{([^}]*)\})?(~)?$/
  await eachLine(tat.indices, (line) => {
    const [sid, meaningId, bline] = line.split('\t')
    if (!bline) return
    const seen = new Set()
    let good = false
    for (const tok of bline.split(' ')) {
      const m = TOKEN.exec(tok)
      if (!m) continue
      let ids = byWriting.get(m[1])
      if (!ids) continue
      if (ids.length > 1 && m[2]) {
        const f = ids.filter((i) => words[i].kana.some((k) => k.text === m[2]))
        if (f.length) ids = f
      }
      if (ids.length > 1) {
        const primary = ids.filter((i) => (words[i].kanji[0] ?? words[i].kana[0]).text === m[1])
        if (primary.length) ids = primary
      }
      const wi = ids[0]
      if (seen.has(wi)) continue
      seen.add(wi)
      if (m[5]) good = true
      tatoebaCount.set(wi, (tatoebaCount.get(wi) ?? 0) + 1)
    }
    tatIndex.set(sid, { eng: meaningId, wis: [...seen], good })
  })
}
const entries = words.map((w, i) => convertWord(w, { pri: pri?.get(w.id), tatoebaCount: tatoebaCount.get(i) ?? 0 }))
const common = (i) => entries[i].common
const usage = (i) => tatoebaCount.get(i) ?? 0

// JLPT level of words (N5 = 5 … N1 = 1; the easiest list a word is on) and of kanji
const jlptOf = new Map()
for (const level of [5, 4, 3, 2, 1]) {
  if (!jlptFiles[level]) continue
  for (const [expr, reading] of parseCsv(fs.readFileSync(jlptFiles[level], 'utf8')).slice(1)) {
    if (!expr) continue
    const split = (x) => x.split(/[;；]\s*/).map((y) => y.replace(/[～〜]/g, '').trim()).filter(Boolean)
    const writings = split(expr || reading), readings = split(reading || expr)
    const cand = new Set(writings.flatMap((w) => byWriting.get(w) ?? []))
    const withReading = [...cand].filter((i) => words[i].kana.some((k) => readings.includes(k.text)))
    let ids = withReading.length ? withReading : [...cand]
    if (!ids.length) ids = readings.flatMap((r) => byWriting.get(r) ?? []).filter((i) => !words[i].kanji.length || words[i].kana.some((k) => readings.includes(k.text)))
    const wi = ids.sort((x, y) => usage(y) - usage(x))[0]
    if (wi !== undefined && !jlptOf.has(wi)) jlptOf.set(wi, level)
  }
}
const kanjiLevel = new Map()
try {
  const kd = JSON.parse(fs.readFileSync(await download('https://raw.githubusercontent.com/davidluzgouveia/kanji-data/master/kanji.json', 'kanji-data.json'), 'utf8'))
  for (const [k, v] of Object.entries(kd)) if (v.jlpt_new) kanjiLevel.set(k, v.jlpt_new)
} catch (e) { console.warn(`  !! kanji levels unavailable: ${e.message}`) }
log(`JLPT: ${jlptOf.size} words and ${kanjiLevel.size} kanji with a level`)

// ---------------------------------------------------------------- the gate
log('loading kuromoji…')
const tokenizer = await loadTokenizer()
const reader = makeReader({ words, byWriting, common, usage })

const OK_CHARS = /^[ぁ-ゖァ-ヺー・々〆㐀-鿿0-9０-９、。！？!?「」『』…（）〜～]+$/
const norm = (s) => s.normalize('NFKC').replace(/[\s、。！？!?「」『』…（）().,・〜~]/g, '')
function hash(s) {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) }
  return h >>> 0
}

const noConj = (t) => ['名詞', '接頭詞', '副詞', '連体詞', '接続詞', '感動詞'].includes(t.pos) || t.surface_form === t.basic_form
const POS_OK = {
  動詞: (p) => /^v(?!s$)/.test(p) || p === 'aux-v',
  形容詞: (p) => p === 'adj-i' || p === 'adj-ix' || p === 'aux-adj',
}
/** The dictionary entry a word of the sentence belongs to, or -1 when two entries are too close to call. */
function entryOf(lemma, reading, pos) {
  let ids = byWriting.get(lemma) ?? []
  if (!ids.length) return -1
  const ok = POS_OK[pos]
  if (ok) ids = ids.filter((i) => words[i].sense.some((s) => s.partOfSpeech.some(ok)))
  if (hasKanji(lemma)) {
    ids = ids.filter((i) => words[i].kanji.some((k) => k.text === lemma))
    if (reading) ids = ids.filter((i) => words[i].kana.some((k) => toHira(k.text) === reading))
    else if (ids.length > 1) return -1
  } else {
    // a word written in kana: only entries that are normally written that way
    ids = ids.filter((i) => words[i].kana.some((k) => k.text === lemma) && (!words[i].kanji.length || words[i].sense[0].misc.includes('uk')))
  }
  if (!ids.length) return -1
  if (ids.length === 1) return ids[0]
  ids = [...ids].sort((a, b) => common(b) - common(a) || usage(b) - usage(a))
  return common(ids[0]) > common(ids[1]) ? ids[0] : -1
}
/** Entries used by a sentence, from its kuromoji tokens grouped as in the stored segments. */
function linksOf(tokens) {
  const out = new Set()
  const add = (i) => { if (i >= 0) out.add(i) }
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]
    if (['助詞', '助動詞', '記号'].includes(t.pos) || t.pos_detail_1 === '非自立' || t.pos_detail_1 === '接尾' || t.pos_detail_1 === '数') continue
    // two or three unconjugated tokens that are one dictionary word (日本語, 図書館)
    let joined = false
    for (let end = Math.min(tokens.length, i + 3); end > i + 1; end--) {
      const part = tokens.slice(i, end)
      if (!part.every(noConj) || part.some((x) => x.pos === '記号' || x.pos === '助詞')) continue
      const text = part.map((x) => x.surface_form).join('')
      if (!hasKanji(text) || !byWriting.has(text)) continue
      const rs = part.map((x) => (hasKanji(x.surface_form) ? (x.reading && x.reading !== '*' ? toHira(x.reading) : null) : toHira(x.surface_form)))
      add(entryOf(text, rs.every((r) => r !== null) ? rs.join('') : null, '名詞'))
      joined = true
      break
    }
    if (joined) continue
    const { lemma, reading } = reader.lemmaOf(t)
    add(entryOf(lemma, reading, t.pos))
  }
  return [...out]
}
function levelOf(text, links) {
  let lv = 5
  // kanji inside a word that is itself on a JLPT list count at the word's level (僕 is an N4 word written with an N1 kanji)
  const covered = new Set()
  for (const i of links) {
    const l = jlptOf.get(i)
    if (l) {
      lv = Math.min(lv, l)
      for (const k of words[i].kanji) if (text.includes(k.text)) for (const ch of k.text) covered.add(ch)
    } else if (common(i) <= 2) lv = Math.min(lv, 1)
    else if (common(i) === 3) lv = Math.min(lv, 2)
  }
  for (const ch of text) if (hasKanji(ch) && ch !== '々' && ch !== '〆' && !covered.has(ch)) lv = Math.min(lv, kanjiLevel.get(ch) ?? 1)
  return lv
}

const seen = new Set()
const stats = {} // source → { tried, accepted, <reason>: n }
const bump = (src, k) => { const s = (stats[src] ??= { tried: 0, accepted: 0 }); s[k] = (s[k] ?? 0) + 1 }

// accepted records are written to a scratch file; only what the index needs stays in memory
const PASS1 = path.join(CACHE, 'bank-pass1.jsonl')
const fd = fs.openSync(PASS1, 'w')
let pos = 0
/** @type {{ off: number, len: number, lv: number, chars: number, noEn: boolean, src: string, good: boolean, links: number[], key: string }[]} */
const accepted = []

/**
 * @param src 't' Tatoeba, 'k' KFTT, 'a' Aozora, 'c' Common Voice
 * @param extra fields stored with the record (r = reference id, by, ei, eb), `links` and `good`
 */
const uni = loadWitness()

// Sentences with no English translation have been read through once more (scripts/bank-review-export.mjs,
// then a reviewer). scripts/lib/bank-reviewed.txt lists the ones that passed, as hashes of the text;
// when the file exists, only those are stored. BANK_UNREVIEWED=1 stores them all (to make the next review round).
const REVIEWED_FILE = path.join(ROOT, 'scripts', 'lib', 'bank-reviewed.txt')
const reviewed = !process.env.BANK_UNREVIEWED && fs.existsSync(REVIEWED_FILE) ? new Set(fs.readFileSync(REVIEWED_FILE, 'utf8').split('\n').filter(Boolean)) : null

// How each word is usually used: word + particle + word (学校に行く), counted over every accepted sentence.
const CASE = new Set(['を', 'に', 'で', 'と', 'へ', 'が', 'から', 'まで', 'の'])
const usageOf = new Map() // word index → Map(pattern → { n, ex: [accepted indexes] })
function notePatterns(segs, tokens, ai, noEn) {
  const parts = tokensOfSegs(segs, tokens)
  if (!parts) return
  const info = segs.map((g, i) => {
    if (g.role === 'particle' || g.role === 'mark' || !g.en) return null
    const toks = parts[i]
    const head = toks.find((t) => t.pos !== '接頭詞') ?? toks[0]
    const plain = toks.every(noConj)
    let text, wi
    if (plain) { text = g.jp.replace(/[なに]$/, (m) => (toks.at(-1).surface_form === m && toks.length > 1 ? '' : m)); wi = byWriting.has(text) ? entryOf(text, hasKanji(text) ? (g.reading ?? null) : null, '名詞') : -1 }
    if (wi === undefined || wi < 0) {
      const { lemma, reading } = reader.lemmaOf(head)
      wi = entryOf(lemma, reading, head.pos)
      text = head.pos === '名詞' && toks.some((t) => t.basic_form === 'する') ? head.surface_form + 'する' : plain ? g.jp : lemma
    }
    return wi >= 0 ? { text, wi, adj: head.pos === '形容詞' || /な$/.test(g.jp) } : null
  })
  const add = (wi, pat) => {
    let m = usageOf.get(wi)
    if (!m) usageOf.set(wi, (m = new Map()))
    let e = m.get(pat)
    if (!e) m.set(pat, (e = { n: 0, ex: [] }))
    e.n++
    // examples: ones with a translation first, a few to choose from
    if (e.ex.length < 4 || (!noEn && e.ex.some((x) => accepted[x].noEn))) { e.ex.push(ai); e.ex.sort((x, y) => Number(accepted[x].noEn) - Number(accepted[y].noEn) || accepted[x].chars - accepted[y].chars); e.ex.length = Math.min(e.ex.length, 4) }
  }
  for (let i = 0; i < segs.length; i++) {
    const a = info[i]
    if (!a) continue
    const p = segs[i + 1], b = info[i + 2]
    if (p?.role === 'particle' && CASE.has(p.jp) && b && b.wi !== a.wi) { const pat = a.text + p.jp + b.text; add(a.wi, pat); add(b.wi, pat) }
    const n = info[i + 1]
    if (a.adj && n && n.wi !== a.wi) { const pat = (/な$/.test(segs[i].jp) ? segs[i].jp : a.text) + n.text; add(a.wi, pat); add(n.wi, pat) }
  }
}
function offer(src, jpRaw, en, extra = {}) {
  bump(src, 'tried')
  const jp = jpRaw.trim()
  if (jp.length < MIN_CHARS || jp.length > MAX_CHARS) return bump(src, 'length')
  if (!OK_CHARS.test(jp)) return bump(src, 'odd characters')
  if (!/[。！？!?]$/.test(jp)) return bump(src, 'not a full sentence')
  const key = norm(jp)
  if (key.length < 3) return bump(src, 'length')
  if (seen.has(key)) return bump(src, 'duplicate')
  if (isUnsuitable(jp, en ?? '', [])) return bump(src, 'unsuitable')
  if (en !== undefined) {
    const ratio = en.length / jp.length
    if (!en.trim() || ratio < 0.6 || ratio > 7) return bump(src, 'translation length')
  }
  let s
  try { s = segment(tokenizer, jp, reader) } catch { s = null }
  if (!s) return bump(src, 'not analysed')
  if (s.tokens.some((t) => t.word_type === 'UNKNOWN' && t.pos !== '記号')) return bump(src, 'unknown word')
  if (s.bad.length) return bump(src, 'reading contradicts the dictionary')
  if (s.unverified > 0) return bump(src, 'reading not checked')
  if (s.segs.length > MAX_SEGS) return bump(src, 'too many parts')
  const why = strictGate({ segs: s.segs, tokens: s.tokens, en, words, byWriting, reader, common })
  if (why) return bump(src, why)
  // a second analyser with another dictionary has to agree (and, for Aozora, the printed furigana)
  const why2 = witness({ uni, segs: s.segs, tokens: s.tokens, reader, words, byWriting, ruby: extra.ruby, en })
  if (why2) return bump(src, why2)
  const mine = linksOf(s.tokens)
  const links = mine
  if (!links.length) return bump(src, 'no dictionary word')
  if (reviewed && en === undefined && !reviewed.has(hash(key).toString(36) + key.length.toString(36))) return bump(src, 'not passed by the reviewer')
  seen.add(key)
  const lv = levelOf(jp, links)
  const rec = { g: s.segs, c: src, l: lv }
  if (en !== undefined) rec.e = en
  if (s.polite) rec.p = 1
  for (const k of ['r', 'by', 'ei', 'eb']) if (extra[k]) rec[k] = extra[k]
  const line = Buffer.from(JSON.stringify(rec) + '\n')
  fs.writeSync(fd, line)
  accepted.push({ off: pos, len: line.length - 1, lv, chars: jp.length, noEn: en === undefined, src, good: !!extra.good, links, key })
  pos += line.length
  notePatterns(s.segs, s.tokens, accepted.length - 1, en === undefined)
  bump(src, 'accepted')
}

// ---------------------------------------------------------------- Tatoeba
if (tat) {
  // who wrote what, and who is a native speaker
  const natives = new Set()
  try {
    const dir = await extractTar(await download('https://downloads.tatoeba.org/exports/user_languages.tar.bz2', 'user_languages.tar.bz2'), 'bz2')
    const f = listFiles(dir).find((x) => /user_languages\.csv$/.test(x))
    await eachLine(f, (line) => { const [lang, skill, user] = line.split('\t'); if (lang === 'jpn' && skill === '5') natives.add(user) })
  } catch (e) { console.warn(`  !! Tatoeba user languages unavailable: ${e.message}`) }
  log(`Tatoeba: ${natives.size} users list Japanese as their native language`)
  const author = new Map()
  const jpn = []
  await eachLine(tatDetails?.jpn ?? tat.jpn, (line) => {
    const c = line.split('\t')
    if (c[2] && c[2].length >= MIN_CHARS && c[2].length <= MAX_CHARS) { jpn.push([c[0], c[2]]); if (tatDetails && c[3] && c[3] !== '\\N') author.set(c[0], c[3]) }
  })
  const want = new Set(jpn.map((x) => x[0]))
  const jpnToEng = new Map()
  const wantEng = new Set()
  await eachLine(tat.links, (line) => {
    const [j, e] = line.split('\t')
    if (!want.has(j)) return
    const a = jpnToEng.get(j) ?? []
    a.push(e); jpnToEng.set(j, a); wantEng.add(e)
  })
  const engText = new Map()
  await eachLine(tatDetails?.eng ?? tat.eng, (line) => {
    const c = line.split('\t')
    if (wantEng.has(c[0])) { engText.set(c[0], c[2]); if (tatDetails && c[3] && c[3] !== '\\N') author.set('e' + c[0], c[3]) }
  })
  const badTagged = new Set()
  if (tatTags) await eachLine(tatTags, (line) => { const [id, tag] = line.split('\t'); if (isBadTag(tag ?? '')) badTagged.add(id) })
  log(`Tatoeba: ${jpn.length} Japanese sentences of the right length, ${engText.size} linked English sentences`)
  // checked examples and short sentences first, so they win when two sentences differ only in punctuation
  jpn.sort((a, b) => Number(tatIndex.get(b[0])?.good ?? false) - Number(tatIndex.get(a[0])?.good ?? false) || a[1].length - b[1].length || +a[0] - +b[0])
  let n = 0
  for (const [sid, text] of jpn) {
    if (n++ >= LIMIT) break
    const idx = tatIndex.get(sid)
    const engs = (jpnToEng.get(sid) ?? []).filter((e) => engText.has(e) && !badTagged.has(e))
    const eng = idx && engs.includes(idx.eng) ? idx.eng : engs[0]
    if (!eng) { bump('t', 'tried'); bump('t', 'no English'); continue }
    if (badTagged.has(sid)) { bump('t', 'tried'); bump('t', 'tagged on Tatoeba'); continue }
    const by = author.get(sid)
    if (!idx && !(by && natives.has(by))) { bump('t', 'tried'); bump('t', 'author not a native speaker'); continue }
    offer('t', text, engText.get(eng), { r: sid, by, ei: eng, eb: author.get('e' + eng), good: idx?.good })
  }
  log(`Tatoeba: ${stats.t?.accepted ?? 0} accepted of ${stats.t?.tried ?? 0}`)
}

// ---------------------------------------------------------------- Common Voice (CC0, no English)
for (const f of cvFiles) {
  let n = 0
  await eachLine(f, (line) => { if (n++ < LIMIT) offer('c', line) })
}
log(`Common Voice: ${stats.c?.accepted ?? 0} accepted of ${stats.c?.tried ?? 0}`)

// ---------------------------------------------------------------- KFTT (human English)
if (kftt) {
  const ja = fs.readFileSync(kftt.ja, 'utf8').split('\n')
  const en = fs.readFileSync(kftt.en, 'utf8').split('\n')
  for (let i = 0; i < ja.length && i < LIMIT; i++) {
    // glosses in brackets (雪舟（せっしゅう、1420年…）) make the line and its English diverge
    if (!ja[i] || !en[i] || /[（(]/.test(ja[i])) { if (ja[i]) { bump('k', 'tried'); bump('k', 'odd characters') } continue }
    offer('k', ja[i], en[i].trim(), { r: String(i + 1) })
  }
  log(`KFTT: ${stats.k?.accepted ?? 0} accepted of ${stats.k?.tried ?? 0}`)
}

// ---------------------------------------------------------------- Aozora Bunko (no English)
const works = {}
try {
  const list = await aozoraWorks()
  const dir = process.env.BANK_NO_FETCH ? path.join(CACHE, 'aozora') : await fetchAozora(list, log)
  let n = 0
  for (const w of list) {
    const zip = path.join(dir, `${w.id}.zip`)
    if (!fs.existsSync(zip)) continue
    const text = aozoraText(zip, true)
    if (!text) continue
    let any = false
    for (const s of splitSentences(text)) {
      if (n++ >= LIMIT) break
      const before = stats.a?.accepted ?? 0
      const { plain, pairs } = readRuby(s)
      offer('a', plain, undefined, { r: w.id, ruby: pairs })
      if ((stats.a?.accepted ?? 0) > before) any = true
    }
    if (any) works[w.id] = [w.title, w.author]
    if (n >= LIMIT) break
  }
  log(`Aozora: ${stats.a?.accepted ?? 0} accepted of ${stats.a?.tried ?? 0} from ${Object.keys(works).length} works`)
} catch (e) { console.warn(`  !! Aozora unavailable: ${e.message}`) }
fs.closeSync(fd)

// ---------------------------------------------------------------- choose what each entry keeps
// per entry and level: sentences with English first, checked examples, then shortest
const SRC_RANK = { t: 0, c: 1, k: 2, a: 3 }
const order = accepted.map((_, i) => i).sort((x, y) => {
  const a = accepted[x], b = accepted[y]
  return Number(a.noEn) - Number(b.noEn) || Number(b.good) - Number(a.good) || a.chars - b.chars || SRC_RANK[a.src] - SRC_RANK[b.src] || x - y
})
const perEntry = new Map() // word index → { total, by: [[], [], [], [], []] (N5..N1) }
const kept = new Set()
for (const i of order) {
  const a = accepted[i]
  for (const wi of a.links) {
    let e = perEntry.get(wi)
    if (!e) perEntry.set(wi, (e = { total: 0, by: [[], [], [], [], []] }))
    e.total++
    const list = e.by[5 - a.lv]
    if (list.length < PER_LEVEL) { list.push(i); kept.add(i) }
  }
}
// the commonest patterns of each word, each with one example sentence (kept even if the word already has its 30)
const USAGE_TOP = 8
const usageTop = new Map()
for (const [wi, m] of usageOf) {
  const top = [...m].filter(([, e]) => e.n >= 3).sort((x, y) => y[1].n - x[1].n).slice(0, USAGE_TOP)
  if (!top.length) continue
  usageTop.set(wi, top.map(([pat, e]) => { kept.add(e.ex[0]); return [pat, e.n, e.ex[0]] }))
}
log(`accepted ${accepted.length}; kept ${kept.size} (up to ${PER_LEVEL} per entry and level)`)

// stored number: sentences are grouped by their rarest word, so the examples of one word sit in
// the same file or the next one and a word page fetches few files
const homeOf = (i) => { let best = -1, n = Infinity; for (const wi of accepted[i].links) { const t = perEntry.get(wi).total; if (t < n) { n = t; best = wi } } return best }
const home = new Map([...kept].map((i) => [i, homeOf(i)]))
const keptList = [...kept].sort((x, y) => home.get(x) - home.get(y) || accepted[y].lv - accepted[x].lv || accepted[x].chars - accepted[y].chars || x - y)
const numOf = new Map(keptList.map((i, n) => [i, n]))

// ---------------------------------------------------------------- write
fs.rmSync(OUT, { recursive: true, force: true })
for (const d of ['s', 'w', 'x', 'u']) fs.mkdirSync(path.join(OUT, d), { recursive: true })
const rfd = fs.openSync(PASS1, 'r')
const readRec = (a) => { const b = Buffer.alloc(a.len); fs.readSync(rfd, b, 0, a.len, a.off); return b.toString('utf8') }
let bytes = 0
for (const i of keptList) bytes += accepted[i].len
const S_SHARDS = Math.max(1, Math.ceil(bytes / SHARD_BYTES))
/** Sentences per file: file = floor(n / PER_FILE). */
const PER_FILE = Math.ceil(keptList.length / S_SHARDS)
const sParts = Array.from({ length: S_SHARDS }, () => [])
keptList.forEach((i, n) => sParts[Math.floor(n / PER_FILE)].push(`"${n}":${readRec(accepted[i])}`))
sParts.forEach((p, k) => fs.writeFileSync(path.join(OUT, 's', `${k}.json`), `{${p.join(',')}}`))

const wParts = Array.from({ length: W_SHARDS }, () => ({}))
for (const [wi, e] of perEntry) {
  const id = words[wi].id
  wParts[Number(id) % W_SHARDS][id] = [e.total, ...e.by.map((l) => l.map((i) => numOf.get(i)))]
}
wParts.forEach((p, k) => fs.writeFileSync(path.join(OUT, 'w', `${k}.json`), JSON.stringify(p)))

const uParts = Array.from({ length: W_SHARDS }, () => ({}))
for (const [wi, top] of usageTop) { const id = words[wi].id; uParts[Number(id) % W_SHARDS][id] = top.map(([pat, n, i]) => [pat, n, numOf.get(i)]) }
uParts.forEach((p, k) => fs.writeFileSync(path.join(OUT, 'u', `${k}.json`), JSON.stringify(p)))

const xParts = Array.from({ length: X_SHARDS }, () => ({}))
for (const i of keptList) {
  const h = hash(accepted[i].key)
  const part = xParts[h % X_SHARDS], k = h.toString(36), n = numOf.get(i)
  part[k] = part[k] === undefined ? n : [].concat(part[k], n)
}
xParts.forEach((p, k) => fs.writeFileSync(path.join(OUT, 'x', `${k}.json`), JSON.stringify(p)))
const usedWorks = {}
for (const i of keptList) if (accepted[i].src === 'a') { const r = JSON.parse(readRec(accepted[i])).r; usedWorks[r] = works[r] }
fs.writeFileSync(path.join(OUT, 'works.json'), JSON.stringify(usedWorks))

// ---------------------------------------------------------------- meta + coverage
const count = (list, key) => { const o = {}; for (const i of list) o[key(accepted[i])] = (o[key(accepted[i])] ?? 0) + 1; return o }
const cover = (ids) => {
  const n = ids.map((wi) => perEntry.get(wi)?.total ?? 0)
  return { entries: ids.length, with1: n.filter((x) => x >= 1).length, with5: n.filter((x) => x >= 5).length, with20: n.filter((x) => x >= 20).length }
}
const all = words.map((_, i) => i)
const meta = {
  v: 1,
  built: new Date().toISOString(),
  layout: { s: S_SHARDS, per: PER_FILE, w: W_SHARDS, x: X_SHARDS, perLevel: PER_LEVEL },
  sentences: kept.size,
  accepted: accepted.length,
  bySource: count(keptList, (a) => a.src),
  byLevel: count(keptList, (a) => `n${a.lv}`),
  noEnglish: keptList.filter((i) => accepted[i].noEn).length,
  gate: stats,
  coverage: {
    all: cover(all),
    ...Object.fromEntries([5, 4, 3, 2, 1].map((l) => [`n${l}`, cover(all.filter((i) => jlptOf.get(i) === l))])),
    common: cover(all.filter((i) => common(i) >= 4)),
  },
}
fs.writeFileSync(path.join(OUT, 'meta.json'), JSON.stringify(meta))
fs.copyFileSync(path.join(ROOT, 'scripts', 'lib', 'DATA-LICENSE.txt'), path.join(OUT, 'LICENSE.txt'))

if (AUDIT) {
  // a fixed-seed random sample, one line each, for a read-through
  let seed = 20261212
  const rnd = () => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return seed / 2 ** 32 }
  const pool = [...keptList]
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]] }
  const pick = pool.slice(0, 300)
  const NAME = { t: 'tatoeba', k: 'kftt', a: 'aozora', c: 'commonvoice' }
  fs.writeFileSync(AUDIT, pick.map((i) => {
    const r = JSON.parse(readRec(accepted[i]))
    const segs = r.g.filter((g) => g.role !== 'mark').map((g) => `${g.jp}${g.reading ? `/${g.reading}` : ''}${g.en ? `/${g.en}` : ''}`).join(' | ')
    return `${NAME[r.c]}\tN${r.l}\t${r.g.map((g) => g.jp).join('')}\t${segs}\t${r.e ?? '(no English)'}`
  }).join('\n') + '\n')
  log(`audit sample: ${AUDIT}`)
}
fs.closeSync(rfd)
fs.rmSync(PASS1, { force: true })

const size = listFiles(OUT).reduce((n, f) => n + fs.statSync(f).size, 0)
log(`bank: ${kept.size} sentences in ${S_SHARDS} files, ${(size / 1048576).toFixed(1)} MB`)
log('gate', JSON.stringify(stats))
log('levels', JSON.stringify(meta.byLevel), 'sources', JSON.stringify(meta.bySource))
log('coverage', JSON.stringify(meta.coverage))
