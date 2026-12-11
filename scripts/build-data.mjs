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
import { fetchJmdict, fetchJmdictPriority, fetchTatoeba, fetchKanjium, fetchKanjiVG, fetchKradzip, fetchJlptNew } from './lib/sources.mjs'
import { buildKanjiExtras } from './lib/kanji-extra.mjs'
import { convertWord } from './lib/jmdict.mjs'
import { toHira } from './lib/kana.mjs'
import { loadTokenizer, segment } from './lib/segment.mjs'

const ROOT = path.resolve(import.meta.dirname, '..')
const OUT = path.join(ROOT, 'public', 'data')

/** Sentence budget: per-entry count by commonness (index = common 1..5). */
const SENTENCES_PER_ENTRY = [0, 0, 0, 1, 2, 4]
const MAX_SENTENCE_CHARS = 22
const MIN_SENTENCE_CHARS = 4
const SENTENCE_SHARDS = 64

const t0 = Date.now()
const log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s]`, ...a)

async function eachLine(file, fn) {
  const rl = readline.createInterface({ input: fs.createReadStream(file, 'utf8'), crlfDelay: Infinity })
  for await (const line of rl) if (line) fn(line)
}

// ---------------------------------------------------------------- sources
log('fetching sources (cached in scripts/.cache)…')
const [jm, pri, tat, accentsFile, kvg, krad, jlptNew] = await Promise.all([
  fetchJmdict(),
  fetchJmdictPriority(),
  fetchTatoeba(),
  fetchKanjium(),
  fetchKanjiVG(),
  fetchKradzip(),
  fetchJlptNew(),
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

/** tie-break inside the same commonness: Tatoeba usage */
const usage = new Map(entries.map((e, i) => [e.id, tatoebaCount.get(i) ?? 0]))
const byCommon = (a, b) => b.common - a.common || usage.get(b.id) - usage.get(a.id)

// ---------------------------------------------------------------- choose + render sentences
const sentenceOut = new Map() // sid → Sentence & { id, enText }
if (tat) {
  log('loading kuromoji…')
  const tokenizer = await loadTokenizer()
  const rendered = new Map() // sid → object | null
  const render = (sid, eng) => {
    if (rendered.has(sid)) return rendered.get(sid)
    let r = null
    try {
      const s = segment(tokenizer, jpnText.get(sid))
      if (s && s.segs.length <= 18) {
        const enText = engText.get(eng)
        r = {
          id: sid,
          segs: s.segs,
          en: [enText],
          enText,
          scenes: s.polite ? ['office', 'school'] : ['friends', 'family'],
          spokenScenes: ['friends', 'family'],
          shuffle: false,
        }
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
    const len = (c) => jpnText.get(c.sid).length
    cands.sort(
      (a, b) =>
        Number(b.good) - Number(a.good) ||
        Number(sentenceOut.has(b.sid)) - Number(sentenceOut.has(a.sid)) ||
        len(a) - len(b) ||
        +a.sid - +b.sid,
    )
    for (const c of cands) {
      if (entries[i].sentences.length >= want) break
      // less common words only get a sentence that Tatoeba marks as a good example, or one already chosen
      if (entries[i].common <= 3 && !c.good && !sentenceOut.has(c.sid)) break
      const r = render(c.sid, c.eng)
      if (!r) continue
      sentenceOut.set(c.sid, r)
      entries[i].sentences.push(c.sid)
    }
  }
  log(`rendered sentences: ${sentenceOut.size}`)
}

// ---------------------------------------------------------------- write
// Wipes everything; strokes-kana.json and en/ come back via npm run build:data (see header).
fs.rmSync(OUT, { recursive: true, force: true })
fs.mkdirSync(path.join(OUT, 'words'), { recursive: true })
fs.mkdirSync(path.join(OUT, 'sentences'), { recursive: true })
const writeJson = (rel, data) => fs.writeFileSync(path.join(OUT, rel), JSON.stringify(data))

// words/<hex>.json : hiragana reading key → entries (common first)
const shards = new Map()
for (const e of entries) {
  for (const k of new Set(e.kana.map(toHira))) {
    const hex = k.codePointAt(0).toString(16)
    const shard = shards.get(hex) ?? {}
    ;(shard[k] ??= []).push(e)
    shards.set(hex, shard)
  }
}
for (const [hex, shard] of shards) {
  for (const k in shard) shard[k].sort(byCommon)
  writeJson(`words/${hex}.json`, shard)
}

// forms.json : kanji writing → hiragana key of its most common entry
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
writeJson('forms.json', forms)

// sentences/<id % 64>.json
const sshards = Array.from({ length: SENTENCE_SHARDS }, () => ({}))
for (const [sid, s] of sentenceOut) sshards[+sid % SENTENCE_SHARDS][sid] = s
sshards.forEach((s, i) => writeJson(`sentences/${i}.json`, s))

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
  counts: { entries: entries.length, sentences: sentenceOut.size, kanji: kanji.length, kanjiExtra, forms: Object.keys(forms).length },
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
log(`entries ${entries.length}, word shards ${shards.size}, forms ${Object.keys(forms).length}, sentences ${sentenceOut.size}, kanji ${kanji.length} (with paths: ${kanji.filter((k) => k.paths.length).length})`)
log(`public/data total ${mb(total)}; largest file ${biggest[0]} ${mb(biggest[1])}`)
for (const [k, v] of Object.entries(status)) log(`  ${k}: ${v}`)
if (biggest[1] > 1.5 * 1024 * 1024) console.warn('  !! a file exceeds 1.5 MB')
