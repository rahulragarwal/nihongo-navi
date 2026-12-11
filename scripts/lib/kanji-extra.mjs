// Extra kanji data for the Kanji explorer and the N3–N1 decks.
//
// Writes (into public/data/):
//   kanji-n3.json, kanji-n2.json, kanji-n1.json   same shape as kanji.json, loaded on demand
//   kanji-index.json   [k, jlpt, meaning, on, kun, strokes][] for every JLPT kanji (light grid/filter data)
//   kanji-parts.json   { radicals: [key, display, strokes][], kanji: { 漢: 'key key …' } } (KRADFILE/RADKFILE, EDRDG)
//   kanji-words/<cp % 32>.json   kanji → [writing, reading, gloss, common][] (≤ 30, most common first)
//
// JLPT levels: kanji.json keeps the old-JLPT 4/3 sets (N5/N4). Everything else uses the
// "new" JLPT lists (Jonathan Waller, tanos.co.uk, via davidluzgouveia/kanji-data). If that list
// is unavailable we fall back to KANJIDIC's old levels: old 1 → N1, old 2 split into N3 (school
// grade ≤ 3 or frequency rank ≤ 600) and N2 (the rest).
import fs from 'node:fs'
import path from 'node:path'
import AdmZip from 'adm-zip'
import { readZip } from './download.mjs'

export const WORD_SHARDS = 32
const MAX_WORDS = 30

/** RADKFILE substitutes some radicals with a similar-looking JIS kanji; show the real form. */
const RADICAL_DISPLAY = {
  化: '亻', 个: '𠆢', 并: '丷', 刈: '刂', 乞: '𠂉', 込: '辶', 尚: '⺌', 忙: '忄', 扎: '扌', 汁: '氵', 犯: '犭',
  艾: '艹', 邦: '阝', 阡: '阝', 老: '耂', 杰: '灬', 礼: '礻', 疔: '疒', 禹: '禸', 初: '衤', 買: '罒', 滴: '啇',
}

/** Parse kradzip.zip (EUC-JP text files) → { radicals, krad: Map<kanji, keys[]> }. */
export function parseKradzip(zipFile) {
  const zip = new AdmZip(zipFile)
  const dec = (name) => {
    const e = zip.getEntry(name)
    return e ? new TextDecoder('euc-jp').decode(e.getData()) : ''
  }
  const radicals = []
  for (const line of dec('radkfilex').split('\n')) {
    if (!line.startsWith('$')) continue
    const [, key, strokes] = line.trim().split(/\s+/)
    radicals.push([key, RADICAL_DISPLAY[key] ?? key, +strokes])
  }
  const krad = new Map()
  for (const file of ['kradfile', 'kradfile2']) {
    for (const line of dec(file).split('\n')) {
      if (!line || line.startsWith('#')) continue
      const [k, rest] = line.split(' : ')
      if (k && rest && !krad.has(k.trim())) krad.set(k.trim(), rest.trim().split(/\s+/))
    }
  }
  return { radicals, krad }
}

/** Stroke paths from the KanjiVG zip for the given characters. */
export function strokePathsFor(kvgZip, chars) {
  const out = new Map()
  if (!kvgZip) return out
  const name = (c) => `kanji/${c.codePointAt(0).toString(16).padStart(5, '0')}.svg`
  const wanted = new Set([...chars].map(name))
  for (const [file, svg] of readZip(kvgZip, (n) => wanted.has(n))) {
    const paths = [...svg.matchAll(/<path\b[^>]*\bid="kvg:[0-9a-f]+-s(\d+)"[^>]*\bd="([^"]+)"/g)]
      .map((m) => [+m[1], m[2]])
      .sort((a, b) => a[0] - b[0])
      .map((x) => x[1].replace(/(\.\d)\d+/g, '$1')) // 0.1 precision is plenty at 109×109
    out.set(String.fromCodePoint(parseInt(file.slice(6, 11), 16)), paths)
  }
  return out
}

/**
 * @param {object} o
 * @param {string} o.kanjidicFile  jmdict-simplified kanjidic2 JSON
 * @param {string|null} o.kvgZip   KanjiVG main zip
 * @param {string|null} o.kradZip  EDRDG kradzip.zip
 * @param {string|null} o.jlptNewFile  davidluzgouveia/kanji-data kanji.json
 * @param {any[]} o.entries  converted dictionary entries, most common first
 * @param {string} o.outDir  public/data
 */
export function buildKanjiExtras({ kanjidicFile, kvgZip, kradZip, jlptNewFile, entries, outDir }) {
  const writeJson = (rel, data) => {
    fs.mkdirSync(path.dirname(path.join(outDir, rel)), { recursive: true })
    fs.writeFileSync(path.join(outDir, rel), JSON.stringify(data))
  }
  const kanjidic = JSON.parse(fs.readFileSync(kanjidicFile, 'utf8'))
  const jlptNew = jlptNewFile ? JSON.parse(fs.readFileSync(jlptNewFile, 'utf8')) : null

  // Level for every JLPT kanji. Base N5/N4 = old 4/3, exactly as kanji.json.
  const levelOf = new Map()
  for (const c of kanjidic.characters) {
    const old = c.misc.jlptLevel
    if (old === 4) { levelOf.set(c.literal, 5); continue }
    if (old === 3) { levelOf.set(c.literal, 4); continue }
    const nw = jlptNew?.[c.literal]?.jlpt_new
    let lvl = null
    if (jlptNew) {
      if (nw) lvl = Math.min(nw, 3) // new-N5/N4 kanji missing from the old lists go to N3
      else if (old === 1) lvl = 1
      else if (old === 2) lvl = 2
    } else if (old === 1) lvl = 1
    else if (old === 2) lvl = (c.misc.grade && c.misc.grade <= 3) || (c.misc.frequency && c.misc.frequency <= 600) ? 3 : 2
    if (lvl) levelOf.set(c.literal, lvl)
  }

  const chars = kanjidic.characters.filter((c) => levelOf.has(c.literal))
  const extra = chars.filter((c) => levelOf.get(c.literal) <= 3)
  const paths = strokePathsFor(kvgZip, extra.map((c) => c.literal))

  const info = (c) => {
    const groups = c.readingMeaning?.groups ?? []
    const readings = groups.flatMap((g) => g.readings)
    return {
      meaning: groups.flatMap((g) => g.meanings.filter((m) => m.lang === 'en').map((m) => m.value)).slice(0, 6),
      on: readings.filter((r) => r.type === 'ja_on').map((r) => r.value),
      kun: readings.filter((r) => r.type === 'ja_kun').map((r) => r.value),
    }
  }

  // Index entries by the kanji they're written with (entries are already most-common-first).
  const byChar = new Map()
  for (const e of entries) {
    const seen = new Set()
    for (const w of e.kanji) for (const ch of w) {
      if (seen.has(ch) || !levelOf.has(ch)) continue
      seen.add(ch)
      const a = byChar.get(ch) ?? []
      a.push(e)
      byChar.set(ch, a)
    }
  }

  // N3 / N2 / N1 deck files.
  const counts = {}
  for (const n of [3, 2, 1]) {
    const list = extra
      .filter((c) => levelOf.get(c.literal) === n)
      .map((c) => {
        const k = { k: c.literal, ...info(c), strokes: c.misc.strokeCounts[0], jlpt: n }
        if (c.misc.grade) k.grade = c.misc.grade
        if (c.misc.frequency) k.freq = c.misc.frequency
        k.paths = paths.get(c.literal) ?? []
        k.words = (byChar.get(c.literal) ?? [])
          .filter((e) => e.kanji[0]?.includes(c.literal) && !e.usuallyKana && e.kanji[0].length <= 4)
          .slice(0, 3)
          .map((e) => ({ w: e.kanji[0], r: e.kana[0], en: e.senses[0]?.gloss[0] ?? '' }))
        return k
      })
      .sort((a, b) => (a.freq ?? 9999) - (b.freq ?? 9999))
    writeJson(`kanji-n${n}.json`, list)
    counts[`n${n}`] = list.length
    counts[`n${n}Paths`] = list.filter((k) => k.paths.length).length
  }

  // Light index of every JLPT kanji (N5 → N1, then by frequency).
  const index = chars
    .map((c) => {
      const i = info(c)
      return [c.literal, levelOf.get(c.literal), i.meaning.slice(0, 3).join(', '), i.on.join('・'), i.kun.slice(0, 4).join('・'), c.misc.strokeCounts[0], c.misc.frequency ?? 9999]
    })
    .sort((a, b) => b[1] - a[1] || a[6] - b[6])
    .map((r) => r.slice(0, 6))
  writeJson('kanji-index.json', index)
  counts.index = index.length

  // Components (KRADFILE) + radical list (RADKFILE).
  if (kradZip) {
    const { radicals, krad } = parseKradzip(kradZip)
    const kanji = {}
    for (const c of chars) if (krad.has(c.literal)) kanji[c.literal] = krad.get(c.literal).join(' ')
    // Keep only radicals that occur in our kanji, so the picker isn't full of dead buttons.
    const used = new Set(Object.values(kanji).flatMap((s) => s.split(' ')))
    writeJson('kanji-parts.json', { radicals: radicals.filter((r) => used.has(r[0])), kanji })
    counts.parts = Object.keys(kanji).length
  }

  // Words per kanji, sharded by code point.
  const shards = Array.from({ length: WORD_SHARDS }, () => ({}))
  for (const c of chars) {
    const list = (byChar.get(c.literal) ?? []).slice(0, MAX_WORDS).map((e) => {
      const w = e.kanji.find((x) => x.includes(c.literal))
      return [w, e.kana[0], e.senses[0]?.gloss[0] ?? '', e.common]
    })
    if (list.length) shards[c.literal.codePointAt(0) % WORD_SHARDS][c.literal] = list
  }
  shards.forEach((s, i) => writeJson(`kanji-words/${i}.json`, s))

  return counts
}
