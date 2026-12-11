#!/usr/bin/env node
// Builds the offline dictionary served from public/data/.
//   npm run build:data   (this script, then build-strokes.mjs and build-english.mjs)
// Running this file alone wipes public/data, including strokes-kana.json and en/,
// which the two follow-up scripts recreate; use the npm script to rebuild everything.
// Downloads are cached in scripts/.cache/ (delete it to refresh sources).
// Output format: see the types in src/lib/dictionary.ts.
import fs from 'node:fs'
import path from 'node:path'
import readline from 'node:readline'
import { readZip } from './lib/download.mjs'
import { fetchJmdict, fetchJmdictPriority, fetchTatoeba, fetchKanjium, fetchKanjiVG, fetchKradzip, fetchJlptNew, fetchTatoebaDetails, fetchTatoebaTags, fetchJlptVocab } from './lib/sources.mjs'
import { buildKanjiExtras } from './lib/kanji-extra.mjs'
import { convertWord } from './lib/jmdict.mjs'
import { toHira } from './lib/kana.mjs'
import { loadTokenizer, segment } from './lib/segment.mjs'
import { makeReader } from './lib/readings.mjs'
import { isUnsuitable, isBadTag } from './lib/sentence-filter.mjs'

const ROOT = path.resolve(import.meta.dirname, '..')
const OUT = path.join(ROOT, 'public', 'data')

/** Sentence budget: per-entry count by commonness (index = common 1..5). */
const SENTENCES_PER_ENTRY = [0, 0, 0, 1, 2, 4]
const MAX_SENTENCE_CHARS = 22
/** N5/N4 words prefer sentences up to this length. */
const EASY_SENTENCE_CHARS = 16
const MIN_SENTENCE_CHARS = 4
/** Must match the fallback in src/lib/dictionary.ts; also written to words/index.json. */
const SENTENCE_SHARDS = 512
/** Kanji writing → reading index, split by first character. */
const FORM_SHARDS = 64
/** Word shards: one file per first kana, split by second kana above this size. */
const WORD_SHARD_BYTES = 64 * 1024

const t0 = Date.now()
const log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s]`, ...a)

async function eachLine(file, fn) {
  const rl = readline.createInterface({ input: fs.createReadStream(file, 'utf8'), crlfDelay: Infinity })
  for await (const line of rl) if (line) fn(line)
}

// ---------------------------------------------------------------- sources
log('fetching sources (cached in scripts/.cache)…')
const [jm, pri, tat, accentsFile, kvg, krad, jlptNew, tatDetails, tatTags, jlptVocab] = await Promise.all([
  fetchJmdict(),
  fetchJmdictPriority(),
  fetchTatoeba(),
  fetchKanjium(),
  fetchKanjiVG(),
  fetchKradzip(),
  fetchJlptNew(),
  fetchTatoebaDetails(),
  fetchTatoebaTags(),
  fetchJlptVocab(),
])
if (!jm) {
  console.error('JMdict is required; aborting.')
  process.exit(1)
}
const status = {
  jmdict: jm ? `ok (${jm.tag})` : 'FAILED',
  jmdictPriority: pri ? 'ok' : 'FAILED (commonness falls back to JMdict common flag + Tatoeba counts)',
  tatoeba: tat ? 'ok' : 'FAILED (no example sentences)',
  kanjium: accentsFile ? 'ok' : 'FAILED (no pitch accent)',
  kanjivg: kvg ? `ok (${kvg.tag})` : 'FAILED (no stroke paths)',
  kradfile: krad ? 'ok' : 'FAILED (no kanji parts picker)',
  jlptNew: jlptNew ? 'ok' : 'FAILED (N3/N2 approximated from old JLPT levels)',
  tatoebaAuthors: tatDetails ? 'ok' : 'FAILED (sentences carry their Tatoeba id only)',
  tatoebaTags: tatTags ? 'ok' : 'FAILED (sentences tagged for correction are not skipped)',
  jlptVocab: jlptVocab ? 'ok' : 'FAILED (no vocab-n5.json; no N5/N4 preference for sentences)',
}

// ---------------------------------------------------------------- JMdict
const jmdict = JSON.parse(fs.readFileSync(jm.jmdict, 'utf8'))
const words = jmdict.words
log(`JMdict common entries: ${words.length}`)

/** writing (kanji or kana, incl. search-only) → word indices */
const byWriting = new Map()
words.forEach((w, i) => {
  for (const x of [...w.kanji, ...w.kana]) {
    const a = byWriting.get(x.text) ?? []
    if (!a.includes(i)) a.push(i)
    byWriting.set(x.text, a)
  }
})

// ---------------------------------------------------------------- pitch accent
const accents = new Map()
if (accentsFile) {
  await eachLine(accentsFile, (line) => {
    const [w, r, a] = line.split('\t')
    if (!a) return
    const nums = a.split(',').map((x) => parseInt(x.replace(/[^\d]/g, ''), 10)).filter((n) => Number.isFinite(n))
    if (nums.length && !accents.has(`${w}\t${r}`)) accents.set(`${w}\t${r}`, nums)
  })
  log(`kanjium accents: ${accents.size}`)
}

// ---------------------------------------------------------------- Tatoeba
const jpnText = new Map() // sentence id → text
const engText = new Map() // eng id → text
const jpnToEng = new Map() // jpn id → eng ids (links)
const candidates = new Map() // word index → [{ sid, eng, good }]
const tatoebaCount = new Map() // word index → number of index lines
const badTagged = new Set() // jpn/eng sentence ids with a "needs correction"-type tag
const author = new Map() // sentence id → Tatoeba username (CC BY attribution)
if (tat) {
  await eachLine(tat.jpn, (line) => {
    const [id, , text] = line.split('\t')
    if (text && text.length >= MIN_SENTENCE_CHARS && text.length <= MAX_SENTENCE_CHARS) jpnText.set(id, text)
  })
  const wantEng = new Set()
  await eachLine(tat.links, (line) => {
    const [j, e] = line.split('\t')
    if (!jpnText.has(j)) return
    const a = jpnToEng.get(j) ?? []
    a.push(e)
    jpnToEng.set(j, a)
    wantEng.add(e)
  })
  await eachLine(tat.eng, (line) => {
    const [id, , text] = line.split('\t')
    if (wantEng.has(id)) engText.set(id, text)
  })
  log(`Tatoeba: ${jpnText.size} short jpn sentences, ${engText.size} linked eng sentences`)
  if (tatTags) {
    let n = 0
    await eachLine(tatTags, (line) => {
      const [id, tag] = line.split('\t')
      if ((jpnText.has(id) || engText.has(id)) && isBadTag(tag ?? '')) {
        badTagged.add(id)
        n++
      }
    })
    log(`Tatoeba tags: ${badTagged.size} sentences tagged for correction / unnatural / dialect / vulgar`)
  }
  if (tatDetails) {
    const read = (file, keep) =>
      eachLine(file, (line) => {
        const [id, , , user] = line.split('\t')
        if (keep.has(id) && user && user !== '\\N') author.set(id, user)
      })
    await read(tatDetails.jpn, jpnText)
    await read(tatDetails.eng, engText)
    log(`Tatoeba authors: ${author.size}`)
  }

  // B-line token: headword(reading)[sense]{form-in-sentence}~
  const TOKEN = /^([^([{~]+)(?:\(([^)]*)\))?(?:\[(\d+)\])?(?:\{([^}]*)\})?(~)?$/
  await eachLine(tat.indices, (line) => {
    const [sid, meaningId, bline] = line.split('\t')
    if (!bline) return
    const seen = new Set()
    const usable = jpnText.has(sid)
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
      tatoebaCount.set(wi, (tatoebaCount.get(wi) ?? 0) + 1)
      if (!usable) continue
      const eng = engText.has(meaningId) ? meaningId : jpnToEng.get(sid)?.find((e) => engText.has(e))
      if (!eng) continue
      const a = candidates.get(wi) ?? []
      a.push({ sid, eng, good: !!m[5] })
      candidates.set(wi, a)
    }
  })
  log(`Tatoeba index: sentences for ${candidates.size} entries`)
}

// ---------------------------------------------------------------- convert entries
const entries = words.map((w, i) => {
  const firstKana = w.kana[0].text
  const firstKanji = w.kanji.find((k) => !k.tags.includes('sK'))?.text
  const accent =
    (firstKanji && accents.get(`${firstKanji}\t${firstKana}`)) ||
    accents.get(`${firstKana}\t${firstKana}`) ||
    accents.get(`${firstKana}\t${toHira(firstKana)}`) ||
    accents.get(`${firstKana}\t`) || // katakana words have an empty reading column
    undefined
  return convertWord(w, { pri: pri?.get(w.id), tatoebaCount: tatoebaCount.get(i) ?? 0, accent })
})

const hasKanjiChar = (s) => /[㐀-鿿々]/.test(s)

/** "to eat (food); to live on" → "to eat"; at most ~40 characters. */
function shortMeaning(g) {
  let t = g.replace(/\s*\([^)]*\)/g, '').replace(/\s+/g, ' ').trim()
  if (t.length > 40) t = t.slice(0, t.lastIndexOf(',', 40) > 8 ? t.lastIndexOf(',', 40) : 40).trim()
  return t
}

/** tie-break inside the same commonness: Tatoeba usage */
const usage = new Map(entries.map((e, i) => [e.id, tatoebaCount.get(i) ?? 0]))
const byCommon = (a, b) => b.common - a.common || usage.get(b.id) - usage.get(a.id)

// ---------------------------------------------------------------- JLPT vocabulary
/** CSV with quoted fields → rows of strings. */
function parseCsv(text) {
  const rows = []
  let row = [], cell = '', q = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++ }
      else if (c === '"') q = false
      else cell += c
    } else if (c === '"') q = true
    else if (c === ',') { row.push(cell); cell = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      row.push(cell); rows.push(row); row = []; cell = ''
    } else cell += c
  }
  if (cell || row.length) { row.push(cell); rows.push(row) }
  return rows
}
/** JLPT level (5, 4, 3) → [{ writings, readings, meaning, wi }] matched to JMdict words (wi = word index or -1). */
const jlpt = {}
/** word index → easiest JLPT level it is listed under */
const jlptOf = new Map()
if (jlptVocab) {
  for (const level of [5, 4, 3]) {
    const rows = parseCsv(fs.readFileSync(jlptVocab[level], 'utf8')).slice(1).filter((r) => r[0])
    jlpt[level] = rows.map(([expr, reading, meaning]) => {
      // ～円 (suffix), お～ (prefix): match the bare word, remember which side the ～ was on
      const affix = /^[～〜]/.test(expr) || /^[～〜]/.test(reading) ? 'suffix' : /[～〜]$/.test(expr) || /[～〜]$/.test(reading) ? 'prefix' : undefined
      const split = (x) => x.split(/[;；]\s*/).map((y) => y.replace(/[～〜]/g, '').trim()).filter(Boolean)
      const writings = split(expr || reading)
      const readings = split(reading || expr)
      const cand = new Set(writings.flatMap((w) => byWriting.get(w) ?? []))
      // same writing + one of the readings; else same writing; else reading alone (kana words)
      const withReading = [...cand].filter((i) => words[i].kana.some((k) => readings.includes(k.text)))
      let ids = withReading.length ? withReading : [...cand]
      if (!ids.length) ids = readings.flatMap((r) => byWriting.get(r) ?? []).filter((i) => !words[i].kanji.length || words[i].kana.some((k) => readings.includes(k.text)))
      const wi = ids.sort((x, y) => (tatoebaCount.get(y) ?? 0) - (tatoebaCount.get(x) ?? 0))[0] ?? -1
      if (wi >= 0 && !jlptOf.has(wi)) jlptOf.set(wi, level)
      return { writings, readings, meaning, wi, affix }
    })
    log(`JLPT N${level} vocab: ${rows.length} words, ${jlpt[level].filter((x) => x.wi >= 0).length} matched to JMdict`)
  }
}
/** Lemmas (writings and kana) of N5 + N4 vocabulary, to rate how easy a sentence is. */
const easyLemmas = new Set()
for (const [wi, level] of jlptOf) {
  if (level < 4) continue
  for (const x of [...words[wi].kanji, ...words[wi].kana]) easyLemmas.add(x.text)
}

// ---------------------------------------------------------------- choose + render sentences
const sentenceOut = new Map() // sid → Sentence & { id, enText }
const readingStats = { rendered: 0, dropped: 0, unsuitable: 0, tagged: 0 }
if (tat) {
  log('loading kuromoji…')
  const tokenizer = await loadTokenizer()
  const reader = makeReader({
    words,
    byWriting,
    common: (i) => entries[i].common,
    usage: (i) => tatoebaCount.get(i) ?? 0,
  })
  const rendered = new Map() // sid → object | null
  const render = (sid, eng) => {
    if (rendered.has(sid)) return rendered.get(sid)
    let r = null
    try {
      const s = segment(tokenizer, jpnText.get(sid), reader)
      readingStats.rendered++
      if (s && s.bad.length) readingStats.dropped++
      else if (s && s.segs.length <= 18) {
        const enText = engText.get(eng)
        // share of content words that are N5/N4 vocabulary (1 = all easy)
        const content = s.tokens.filter((t) => !['助詞', '助動詞', '記号'].includes(t.pos) && t.pos_detail_1 !== '非自立' && t.pos_detail_1 !== '接尾')
        const easy = content.length ? content.filter((t) => easyLemmas.has(t.basic_form) || easyLemmas.has(t.surface_form)).length / content.length : 1
        r = {
          id: sid,
          segs: s.segs,
          en: [enText],
          enText,
          scenes: s.polite ? ['office', 'school'] : ['friends', 'family'],
          spokenScenes: ['friends', 'family'],
          shuffle: false,
          src: 'tatoeba',
          enId: eng,
        }
        if (author.has(sid)) r.by = author.get(sid)
        if (author.has(eng)) r.enBy = author.get(eng)
        Object.defineProperty(r, 'rank', { value: { easy, unverified: s.unverified }, enumerable: false })
      }
    } catch {
      r = null
    }
    rendered.set(sid, r)
    return r
  }
  const order = entries.map((_, i) => i).sort((a, b) => byCommon(entries[a], entries[b]))
  for (const i of order) {
    const want = SENTENCES_PER_ENTRY[entries[i].common]
    const cands = candidates.get(i)
    if (!want || !cands) continue
    const e = entries[i]
    const beginner = (jlptOf.get(i) ?? 0) >= 4
    const writings = [...e.kanji, ...e.kana]
    const len = (c) => jpnText.get(c.sid).length
    const usable = cands.filter((c) => {
      if (badTagged.has(c.sid) || badTagged.has(c.eng)) { readingStats.tagged++; return false }
      if (isUnsuitable(jpnText.get(c.sid), engText.get(c.eng) ?? '', writings)) { readingStats.unsuitable++; return false }
      return true
    })
    // cheap order first: checked examples, sentences other words already use, short ones (short ≤ 16 chars for N5/N4 words)
    usable.sort(
      (a, b) =>
        Number(b.good) - Number(a.good) ||
        Number(sentenceOut.has(b.sid)) - Number(sentenceOut.has(a.sid)) ||
        (beginner ? Number(len(a) > EASY_SENTENCE_CHARS) - Number(len(b) > EASY_SENTENCE_CHARS) : 0) ||
        len(a) - len(b) ||
        +a.sid - +b.sid,
    )
    // then render a few and prefer fully checked readings and (for N5/N4 words) easy vocabulary
    const pool = []
    for (const c of usable) {
      if (pool.length >= want * 6) break
      // less common words only get a sentence that Tatoeba marks as a good example, or one already chosen
      if (e.common <= 3 && !c.good && !sentenceOut.has(c.sid)) break
      const r = render(c.sid, c.eng)
      if (r) pool.push({ c, r })
    }
    const key = ({ c, r }) =>
      (c.good ? 4 : 0) + (sentenceOut.has(c.sid) ? 1 : 0) - Math.min(r.rank.unverified, 2) * 1.5 +
      (beginner ? r.rank.easy * 4 - Math.max(0, len(c) - EASY_SENTENCE_CHARS) * 0.3 : -len(c) * 0.05)
    pool.sort((a, b) => key(b) - key(a))
    for (const { c, r } of pool.slice(0, want)) {
      sentenceOut.set(c.sid, r)
      e.sentences.push(c.sid)
    }
  }
  log(`rendered sentences: ${sentenceOut.size} (${readingStats.rendered} tried, ${readingStats.dropped} dropped for readings that JMdict contradicts, ${readingStats.unsuitable} unsuitable, ${readingStats.tagged} tagged on Tatoeba)`)
}

// ---------------------------------------------------------------- write
// Wipes everything; strokes-kana.json and en/ come back via npm run build:data (see header).
fs.rmSync(OUT, { recursive: true, force: true })
fs.mkdirSync(path.join(OUT, 'words'), { recursive: true })
fs.mkdirSync(path.join(OUT, 'sentences'), { recursive: true })
const writeJson = (rel, data) => fs.writeFileSync(path.join(OUT, rel), JSON.stringify(data))

// words/<hex>.json : hiragana reading key → entries (common first), one file per first kana.
// A first kana with more than WORD_SHARD_BYTES of entries is split, in key order, into
// words/<hex>-<n>.json; words/index.json lists the key (without its first kana) each part
// after the first starts at (see src/lib/dictionary.ts).
const shards = new Map()
for (const e of entries) {
  for (const k of new Set(e.kana.map(toHira))) {
    const hex = k.codePointAt(0).toString(16)
    const shard = shards.get(hex) ?? {}
    ;(shard[k] ??= []).push(e)
    shards.set(hex, shard)
  }
}
const wordSplit = {} // first-kana hex → rest of the first key of parts 1, 2…
let wordFiles = 0
for (const [hex, shard] of shards) {
  for (const k in shard) shard[k].sort(byCommon)
  const size = (o) => Buffer.byteLength(JSON.stringify(o))
  if (size(shard) <= WORD_SHARD_BYTES * 1.25) {
    writeJson(`words/${hex}.json`, shard)
    wordFiles++
    continue
  }
  // pack keys into parts in plain string order (the order JS compares strings in the browser)
  const parts = [{ start: '', data: {}, bytes: 0 }]
  for (const k of Object.keys(shard).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))) {
    const b = size({ [k]: shard[k] })
    const cur = parts.at(-1)
    if (cur.bytes && cur.bytes + b > WORD_SHARD_BYTES) parts.push({ start: k.slice(1), data: {}, bytes: 0 })
    parts.at(-1).data[k] = shard[k]
    parts.at(-1).bytes += b
  }
  parts.forEach((p, n) => writeJson(`words/${hex}-${n}.json`, p.data))
  wordFiles += parts.length
  wordSplit[hex] = parts.slice(1).map((p) => p.start)
}

// forms/<n>.json : kanji writing → hiragana key of its most common entry, n = first character % FORM_SHARDS
const forms = {}
const formCommon = {}
for (const e of entries) {
  for (const k of e.kanji) {
    if (formCommon[k] === undefined || byCommon(e, formCommon[k]) < 0) {
      forms[k] = toHira(e.kana[0])
      formCommon[k] = e
    }
  }
}
fs.mkdirSync(path.join(OUT, 'forms'), { recursive: true })
const fshards = Array.from({ length: FORM_SHARDS }, () => ({}))
for (const [k, v] of Object.entries(forms)) fshards[k.codePointAt(0) % FORM_SHARDS][k] = v
fshards.forEach((f, i) => writeJson(`forms/${i}.json`, f))

// sentences/<id % SENTENCE_SHARDS>.json
const sshards = Array.from({ length: SENTENCE_SHARDS }, () => ({}))
for (const [sid, s] of sentenceOut) sshards[+sid % SENTENCE_SHARDS][sid] = s
sshards.forEach((s, i) => writeJson(`sentences/${i}.json`, s))

// words/index.json : layout of the shards above (read first by src/lib/dictionary.ts)
writeJson('words/index.json', { v: 2, sentenceShards: SENTENCE_SHARDS, formShards: FORM_SHARDS, split: wordSplit })

// vocab-n5.json : JLPT N5 word list for flashcards, matched to JMdict
if (jlpt[5]) {
  const seen = new Set()
  const vocab = []
  for (const x of jlpt[5]) {
    const e = x.wi >= 0 ? entries[x.wi] : null
    const key = e ? e.id : x.writings[0]
    if (seen.has(key)) continue
    seen.add(key)
    const kana = e?.kana.find((k) => x.readings.includes(k)) ?? x.readings[0]
    const kanjiWriting = e?.kanji[0] ?? x.writings.find((w) => hasKanjiChar(w))
    const v = { id: e?.id ?? null, kana }
    if (kanjiWriting) v.kanji = kanjiWriting
    if (x.affix) v.affix = x.affix
    v.uk = e ? e.usuallyKana || !kanjiWriting : !kanjiWriting
    v.en = shortMeaning(e ? e.senses[0].gloss.slice(0, 2).join(', ') : x.meaning)
    if (e) v.pos = e.pos
    vocab.push(v)
  }
  writeJson('vocab-n5.json', vocab)
  log(`vocab-n5.json: ${vocab.length} words (${vocab.filter((v) => !v.id).length} without a JMdict match)`)
}

// LICENSE.txt : licences of the sources the files above are derived from
fs.copyFileSync(path.join(import.meta.dirname, 'lib', 'DATA-LICENSE.txt'), path.join(OUT, 'LICENSE.txt'))

// kanji.json : JLPT N5 + N4 (old JLPT levels 4 and 3)
const kanjidic = JSON.parse(fs.readFileSync(jm.kanjidic, 'utf8'))
const kanjiChars = kanjidic.characters.filter((c) => c.misc.jlptLevel === 4 || c.misc.jlptLevel === 3)
const strokePaths = new Map()
if (kvg) {
  const wanted = new Set(kanjiChars.map((c) => `kanji/${c.literal.codePointAt(0).toString(16).padStart(5, '0')}.svg`))
  const files = readZip(kvg.zip, (name) => wanted.has(name))
  for (const [name, svg] of files) {
    const hex = name.slice(6, 11)
    const paths = [...svg.matchAll(/<path\b[^>]*\bid="kvg:[0-9a-f]+-s(\d+)"[^>]*\bd="([^"]+)"/g)]
      .map((m) => [+m[1], m[2]])
      .sort((a, b) => a[0] - b[0])
      .map((x) => x[1])
    strokePaths.set(String.fromCodePoint(parseInt(hex, 16)), paths)
  }
}
const byCommonEntries = [...entries].sort(byCommon)
const kanji = kanjiChars
  .map((c) => {
    const group = c.readingMeaning?.groups ?? []
    const readings = group.flatMap((g) => g.readings)
    const k = {
      k: c.literal,
      meaning: group.flatMap((g) => g.meanings.filter((m) => m.lang === 'en').map((m) => m.value)),
      on: readings.filter((r) => r.type === 'ja_on').map((r) => r.value),
      kun: readings.filter((r) => r.type === 'ja_kun').map((r) => r.value),
      strokes: c.misc.strokeCounts[0],
      jlpt: c.misc.jlptLevel === 4 ? 5 : 4,
    }
    if (c.misc.grade) k.grade = c.misc.grade
    if (c.misc.frequency) k.freq = c.misc.frequency
    k.paths = strokePaths.get(c.literal) ?? []
    k.words = byCommonEntries
      .filter((e) => e.kanji[0]?.includes(c.literal) && !e.usuallyKana && e.kanji[0].length <= 4)
      .slice(0, 3)
      .map((e) => ({ w: e.kanji[0], r: e.kana[0], en: e.senses[0]?.gloss[0] ?? '' }))
    return k
  })
  .sort((a, b) => b.jlpt - a.jlpt || (a.freq ?? 9999) - (b.freq ?? 9999))
writeJson('kanji.json', kanji)

// kanji-n3/n2/n1.json, kanji-index.json, kanji-parts.json, kanji-words/*.json (see lib/kanji-extra.mjs)
const kanjiExtra = buildKanjiExtras({ kanjidicFile: jm.kanjidic, kvgZip: kvg?.zip ?? null, kradZip: krad, jlptNewFile: jlptNew, entries: byCommonEntries, outDir: OUT })
log('kanji extras', kanjiExtra)

writeJson('meta.json', {
  built: new Date().toISOString(),
  sources: status,
  counts: { entries: entries.length, sentences: sentenceOut.size, sentencesDropped: readingStats, kanji: kanji.length, kanjiExtra, forms: Object.keys(forms).length },
})

// ---------------------------------------------------------------- report
let total = 0
let biggest = ['', 0]
const walk = (d) => {
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, f.name)
    if (f.isDirectory()) walk(p)
    else {
      const s = fs.statSync(p).size
      total += s
      if (s > biggest[1]) biggest = [path.relative(OUT, p), s]
    }
  }
}
walk(OUT)
const mb = (n) => (n / 1024 / 1024).toFixed(2) + ' MB'
log(`entries ${entries.length}, word files ${wordFiles} (split: ${Object.keys(wordSplit).length} kana), forms ${Object.keys(forms).length}, sentences ${sentenceOut.size}, kanji ${kanji.length} (with paths: ${kanji.filter((k) => k.paths.length).length})`)
log(`public/data total ${mb(total)}; largest file ${biggest[0]} ${mb(biggest[1])}`)
for (const [k, v] of Object.entries(status)) log(`  ${k}: ${v}`)
if (biggest[1] > 1.5 * 1024 * 1024) console.warn('  !! a file exceeds 1.5 MB')
