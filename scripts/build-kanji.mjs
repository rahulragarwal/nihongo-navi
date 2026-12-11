#!/usr/bin/env node
// Adds the extra kanji files (N3–N1 decks, index, parts, words per kanji) to an
// existing public/data without rebuilding the whole dictionary:
//   node scripts/build-kanji.mjs
// (npm run build:data does the same as part of the full build.)
import fs from 'node:fs'
import path from 'node:path'
import { fetchJmdict, fetchKanjiVG, fetchKradzip, fetchJlptNew } from './lib/sources.mjs'
import { buildKanjiExtras } from './lib/kanji-extra.mjs'

const OUT = path.resolve(import.meta.dirname, '..', 'public', 'data')
const [jm, kvg, krad, jlpt] = await Promise.all([fetchJmdict(), fetchKanjiVG(), fetchKradzip(), fetchJlptNew()])
if (!jm) { console.error('KANJIDIC is required; aborting.'); process.exit(1) }

// Dictionary entries from the built word shards (deduplicated), most common first.
const seen = new Map()
for (const f of fs.readdirSync(path.join(OUT, 'words'))) {
  const shard = JSON.parse(fs.readFileSync(path.join(OUT, 'words', f), 'utf8'))
  for (const list of Object.values(shard)) for (const e of list) seen.set(e.id, e)
}
const entries = [...seen.values()].sort((a, b) => b.common - a.common || Math.min(...a.kanji.map((k) => k.length), 9) - Math.min(...b.kanji.map((k) => k.length), 9))

const counts = buildKanjiExtras({ kanjidicFile: jm.kanjidic, kvgZip: kvg?.zip ?? null, kradZip: krad, jlptNewFile: jlpt, entries, outDir: OUT })
console.log('kanji extras:', counts, jlpt ? '(new JLPT lists)' : '(old JLPT levels, approximated)')
