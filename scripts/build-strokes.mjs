// Build public/data/strokes-kana.json: KanjiVG stroke paths for every hiragana and
// katakana (small ones included), as { char: string[] } with paths in stroke order.
//
// Source: KanjiVG (c) Ulrich Apel, CC BY-SA 3.0, https://github.com/KanjiVG/kanjivg
// Downloads the release zip into scripts/.cache (shared with build-data); if the
// release cannot be reached, falls back to individual SVGs from raw.githubusercontent.
// Downloaded files are only parsed as text, never executed.
import fs from 'node:fs'
import path from 'node:path'
import { download, readZip, CACHE } from './lib/download.mjs'
import { fetchKanjiVG } from './lib/sources.mjs'

const OUT = path.resolve(import.meta.dirname, '..', 'public', 'data', 'strokes-kana.json')

/** All kana code points we want: ぁ–ゖ, ゝゞ, ァ–ヺ, ーヽヾ. */
const CODES = []
const range = (a, b) => { for (let c = a; c <= b; c++) CODES.push(c) }
range(0x3041, 0x3096)
range(0x309d, 0x309e)
range(0x30a1, 0x30fa)
range(0x30fc, 0x30fe)

const hex = (c) => c.toString(16).padStart(5, '0')

/** Stroke `d` values of a KanjiVG SVG, sorted by stroke number. */
function pathsOf(svg) {
  return [...svg.matchAll(/<path\b[^>]*\bid="kvg:[0-9a-f]+-s(\d+)"[^>]*\bd="([^"]+)"/g)]
    .map((m) => [+m[1], m[2]])
    .sort((a, b) => a[0] - b[0])
    .map((x) => x[1])
}

const out = {}
const kvg = await fetchKanjiVG()
if (kvg) {
  const wanted = new Map(CODES.map((c) => [`kanji/${hex(c)}.svg`, c]))
  for (const [name, svg] of readZip(kvg.zip, (n) => wanted.has(n))) {
    const p = pathsOf(svg)
    if (p.length) out[String.fromCodePoint(wanted.get(name))] = p
  }
  console.log(`KanjiVG ${kvg.tag}: ${Object.keys(out).length} kana from zip`)
} else {
  // Fallback: one SVG per character, cached in scripts/.cache/kvg-svg/
  fs.mkdirSync(path.join(CACHE, 'kvg-svg'), { recursive: true })
  for (const c of CODES) {
    try {
      const f = await download(`https://raw.githubusercontent.com/KanjiVG/kanjivg/master/kanji/${hex(c)}.svg`, `kvg-svg/${hex(c)}.svg`)
      const p = pathsOf(fs.readFileSync(f, 'utf8'))
      if (p.length) out[String.fromCodePoint(c)] = p
    } catch {
      // Not every code point has an SVG (e.g. some rare small kana); skip.
    }
  }
  console.log(`raw SVGs: ${Object.keys(out).length} kana`)
}

const missing = CODES.map((c) => String.fromCodePoint(c)).filter((ch) => !out[ch])
if (missing.length) console.log(`no strokes for: ${missing.join(' ')}`)
// Trim number precision a little to keep the file small.
for (const k of Object.keys(out)) out[k] = out[k].map((d) => d.replace(/(\.\d{2})\d+/g, '$1'))
fs.writeFileSync(OUT, JSON.stringify(out))
console.log(`wrote ${path.relative(process.cwd(), OUT)} (${(fs.statSync(OUT).size / 1024).toFixed(1)} KB)`)
