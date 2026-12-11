#!/usr/bin/env node
// After `vite build` (runs automatically as npm "postbuild"):
//  1. dist/sw.js: fills in the precache list (every JS/CSS chunk in dist/assets except the huge
//     optional ones: web-llm > 2 MB and tesseract), a few small core data files, and a BUILD id.
//  2. dist/data/offline.json: the "Save for offline" packs with file lists and sizes
//     (read by src/lib/offline.ts).
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'

const DIST = join(import.meta.dirname, '..', 'dist')
const BASE = '/nihongo-navi/'
if (!existsSync(join(DIST, 'index.html'))) { console.error('build-sw: run vite build first'); process.exit(1) }

// ---------------------------------------------------------------- 1. service worker
const html = readFileSync(join(DIST, 'index.html'), 'utf8')
const entry = [...html.matchAll(/(?:src|href)="([^"]+)"/g)]
  .map((m) => m[1])
  .filter((u) => u.startsWith(`${BASE}assets/`))
  .map((u) => `./${u.slice(BASE.length)}`)
// Every lazy route chunk too, so all routes work offline after the first visit and an open tab can
// still load its chunks after a deploy. Skipped: anything over 2 MB (web-llm) and tesseract.js.
const BIG = 2 * 1024 * 1024
const skipped = []
const chunks = readdirSync(join(DIST, 'assets')).filter((n) => /\.(js|css)$/.test(n)).filter((n) => {
  const p = join(DIST, 'assets', n)
  const skip = statSync(p).size > BIG || (n.endsWith('.js') && readFileSync(p, 'utf8').includes('tesseract.js-core'))
  if (skip) skipped.push(n)
  return !skip
}).map((n) => `./assets/${n}`)
const assets = [...new Set([...entry, ...chunks])]
const build = createHash('sha256').update(html + assets.join()).digest('hex').slice(0, 10)
// Small data files the flashcards and kana pages need; precached into the data cache (best effort).
const CORE_DATA = ['meta.json', 'kanji.json', 'strokes-kana.json', 'vocab-n5.json', 'words/index.json'].filter((n) => existsSync(join(DIST, 'data', n))).map((n) => `./data/${n}`)
const swPath = join(DIST, 'sw.js')
let sw = readFileSync(swPath, 'utf8')
if (!/^const BUILD = /m.test(sw) || !/^const ASSETS = /m.test(sw) || !/^const CORE_DATA = /m.test(sw)) { console.error('build-sw: placeholders not found in dist/sw.js'); process.exit(1) }
sw = sw.replace(/^const BUILD = .*$/m, `const BUILD = '${build}'`)
  .replace(/^const ASSETS = .*$/m, `const ASSETS = ${JSON.stringify(assets)}`)
  .replace(/^const CORE_DATA = .*$/m, `const CORE_DATA = ${JSON.stringify(CORE_DATA)}`)
writeFileSync(swPath, sw)
const shellBytes = assets.reduce((n, a) => n + statSync(join(DIST, a)).size, 0)
console.log(`sw.js: build ${build}, precaches ${assets.length} assets (${(shellBytes / 1024).toFixed(0)} KB) + index, icons, ${CORE_DATA.length} core data files; skipped ${skipped.join(', ') || 'none'}`)

// ---------------------------------------------------------------- 2. offline packs
const DATA = join(DIST, 'data')
const files = []
const walk = (dir) => readdirSync(dir).forEach((n) => {
  const p = join(dir, n)
  if (statSync(p).isDirectory()) walk(p)
  else if (n.endsWith('.json') && n !== 'files.json' && n !== 'offline.json') {
    files.push({ path: relative(DATA, p).split('\\').join('/'), size: statSync(p).size })
  }
})
if (existsSync(DATA)) walk(DATA)

/** First matching pack wins; anything unmatched goes to the dictionary pack. */
const PACKS = [
  { id: 'kanji', label: 'Kanji N5–N2 and kana strokes', note: 'Kanji cards, stroke order, kanji search by parts', optional: false,
    test: (f) => /^(kanji(-n[23]|-index|-parts)?|strokes-kana)\.json$/.test(f) },
  { id: 'kanji-extra', label: 'Kanji N1 and words per kanji', note: 'The hardest kanji level and word lists for every kanji', optional: true,
    test: (f) => f === 'kanji-n1.json' || f.startsWith('kanji-words/') },
  { id: 'dictionary', label: 'Dictionary and example sentences', note: 'Word look-ups, English search, example sentences', optional: false,
    test: () => true },
]
const packs = PACKS.map((p) => ({ id: p.id, label: p.label, note: p.note, optional: p.optional, bytes: 0, files: [] }))
for (const f of files) {
  const i = PACKS.findIndex((p) => p.test(f.path))
  packs[i].files.push(f.path)
  packs[i].bytes += f.size
}
// Dictionary first in the list.
packs.sort((a, b) => (a.id === 'dictionary' ? -1 : b.id === 'dictionary' ? 1 : 0))
if (existsSync(DATA)) writeFileSync(join(DATA, 'offline.json'), JSON.stringify({ built: build, packs }))
for (const p of packs) console.log(`  offline pack ${p.id}: ${p.files.length} files, ${(p.bytes / 1024 / 1024).toFixed(1)} MB`)
