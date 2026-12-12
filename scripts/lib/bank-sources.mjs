// Sources for the sentence bank (scripts/build-bank.mjs). Everything is cached in scripts/.cache
// and only ever read as text. Licences were checked on each source's own page on 2026-12-12:
//
//   Tatoeba              CC BY 2.0 FR (tatoeba.org/en/terms_of_use, section 6.2); some sentences CC0
//   Kyoto Free Translation Task (KFTT), from NICT's Japanese-English Bilingual Corpus of
//                        Wikipedia's Kyoto Articles: CC BY-SA 3.0 (README.txt inside kftt-data-1.0.tar.gz)
//   Aozora Bunko         works whose copyright has expired may be copied, redistributed and adapted
//                        freely, paid or free, without permission (aozora.gr.jp/guide/kijyunn.html);
//                        Aozora asks that the work, author and Aozora be credited
//   Mozilla Common Voice sentence text in server/data is CC0 (README.md of common-voice/common-voice)
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import AdmZip from 'adm-zip'
import { CACHE, download } from './download.mjs'

const UA = { 'User-Agent': 'nihongo-navi-build-data', Accept: '*/*' }

/** CSV with quoted fields → rows of strings. */
export function parseCsv(text) {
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

// ---------------------------------------------------------------- Kyoto Free Translation Task
/** @returns {{ ja: string, en: string } | null} paths of the aligned training files */
export async function fetchKftt() {
  try {
    const tgz = await download('https://www.phontron.com/kftt/download/kftt-data-1.0.tar.gz', 'kftt-data-1.0.tar.gz')
    const dir = path.join(CACHE, 'kftt.d')
    const ja = path.join(dir, 'kftt-data-1.0', 'data', 'orig', 'kyoto-train.ja')
    const en = path.join(dir, 'kftt-data-1.0', 'data', 'orig', 'kyoto-train.en')
    if (!fs.existsSync(ja) || !fs.existsSync(en)) {
      // only the two files needed are pulled out of the archive
      const buf = zlib.gunzipSync(fs.readFileSync(tgz))
      let off = 0
      while (off + 512 <= buf.length) {
        const h = buf.subarray(off, off + 512)
        if (h.every((b) => b === 0)) break
        const name = h.subarray(0, 100).toString('utf8').replace(/\0.*$/s, '')
        const size = parseInt(h.subarray(124, 136).toString('utf8').trim() || '0', 8)
        if (/data\/orig\/kyoto-train\.(ja|en)$/.test(name) || /README\.txt$/.test(name)) {
          const out = path.join(dir, 'kftt-data-1.0', ...name.split('/').slice(1))
          if (!out.startsWith(dir + path.sep)) throw new Error(`unsafe archive path: ${name}`)
          fs.mkdirSync(path.dirname(out), { recursive: true })
          fs.writeFileSync(out, buf.subarray(off + 512, off + 512 + size))
        }
        off += 512 + Math.ceil(size / 512) * 512
      }
    }
    return fs.existsSync(ja) && fs.existsSync(en) ? { ja, en } : null
  } catch (e) {
    console.warn(`  !! KFTT unavailable: ${e.message}`)
    return null
  }
}

// ---------------------------------------------------------------- Mozilla Common Voice
export async function fetchCommonVoice() {
  const out = []
  for (const f of ['sentence-collector', 'yumie-text-1']) {
    try {
      out.push(await download(`https://raw.githubusercontent.com/common-voice/common-voice/main/server/data/ja/${f}.txt`, `cv-ja-${f}.txt`))
    } catch (e) {
      console.warn(`  !! Common Voice ${f} unavailable: ${e.message}`)
    }
  }
  return out
}

// ---------------------------------------------------------------- JLPT vocabulary N2 / N1
export async function fetchJlptVocabAll() {
  const base = 'https://raw.githubusercontent.com/jamsinclair/open-anki-jlpt-decks/main/src/'
  const out = {}
  for (const n of [5, 4, 3, 2, 1]) {
    try { out[n] = await download(`${base}n${n}.csv`, `jlpt-vocab-n${n}.csv`) } catch (e) { console.warn(`  !! JLPT N${n} list unavailable: ${e.message}`) }
  }
  return out
}

// ---------------------------------------------------------------- Aozora Bunko
/** Authors whose public-domain works in modern spelling are read; children's writers first. */
export const AOZORA_AUTHORS = [
  '小川未明', '新美南吉', '宮沢賢治', '楠山正雄', '竹久夢二', '夏目漱石', '芥川竜之介', '太宰治', '坂口安吾', '寺田寅彦',
  '中谷宇吉郎', '山本周五郎', '野村胡堂', '岡本綺堂', '海野十三', '吉川英治', '江戸川乱歩', '夢野久作', '久生十蘭', '岡本かの子',
  '宮本百合子', '豊島与志雄', '田中貢太郎', '北大路魯山人', '国枝史郎', '菊池寛', '織田作之助', '小酒井不木', '和辻哲郎', '森鴎外',
  '谷崎潤一郎', '横光利一', '国木田独歩', '島崎藤村', '有島武郎', '堀辰雄', '林芙美子', '梶井基次郎', '中島敦', '伊丹万作',
  '三木清', '佐々木邦', '原民喜', '柳田国男', '牧逸馬', '小山清', '山川方夫',
]
const AOZORA_PER_AUTHOR = 120

/**
 * Works to read: copyright expired for both the work and every person on it, written (not
 * translated) by one of AOZORA_AUTHORS, in 新字新仮名.
 * @returns {Promise<{ id: string, title: string, author: string, url: string, card: string }[]>}
 */
export async function aozoraWorks() {
  const zip = await download('https://www.aozora.gr.jp/index_pages/list_person_all_extended_utf8.zip', 'aozora-list.zip')
  const csv = new AdmZip(zip).getEntries()[0].getData().toString('utf8').replace(/^﻿/, '')
  const byWork = new Map()
  for (const r of parseCsv(csv).slice(1)) {
    const a = byWork.get(r[0]) ?? []
    a.push(r)
    byWork.set(r[0], a)
  }
  const want = new Set(AOZORA_AUTHORS)
  const perAuthor = new Map()
  const out = []
  for (const [id, rs] of byWork) {
    const r = rs[0]
    const author = r[15] + r[16]
    if (!want.has(author) || rs.length !== 1) continue
    if (r[23] !== '著者' || r[26] !== 'なし' || r[10] !== 'なし' || r[9] !== '新字新仮名') continue
    if (!/^https:\/\/www\.aozora\.gr\.jp\/cards\/\d+\/files\/[\w.]+\.zip$/.test(r[45])) continue
    const n = perAuthor.get(author) ?? 0
    if (n >= AOZORA_PER_AUTHOR) continue
    perAuthor.set(author, n + 1)
    out.push({ id, title: r[1], author: `${r[15]} ${r[16]}`.trim(), url: r[45], card: r[13] })
  }
  return out
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/** Download the works' zip files into scripts/.cache/aozora (a few at a time, politely). */
export async function fetchAozora(works, log = () => {}) {
  const dir = path.join(CACHE, 'aozora')
  fs.mkdirSync(dir, { recursive: true })
  let next = 0, got = 0, failed = 0
  async function worker() {
    while (next < works.length) {
      const w = works[next++]
      const dest = path.join(dir, `${w.id}.zip`)
      if (fs.existsSync(dest) && fs.statSync(dest).size > 0) continue
      try {
        const res = await fetch(w.url, { headers: UA, redirect: 'follow' })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        fs.writeFileSync(dest, Buffer.from(await res.arrayBuffer()))
        got++
        if (got % 200 === 0) log(`Aozora: ${got} works downloaded`)
      } catch {
        failed++
      }
      await sleep(150)
    }
  }
  await Promise.all(Array.from({ length: 3 }, worker))
  if (got || failed) log(`Aozora: ${got} downloaded, ${failed} failed`)
  return dir
}

const sjis = new TextDecoder('shift_jis')

/** Plain body text of one Aozora work (ruby, notes and the header / colophon removed), or null. */
export function aozoraText(zipFile, keepRuby = false) {
  let raw
  try {
    const e = new AdmZip(zipFile).getEntries().find((x) => /\.txt$/i.test(x.entryName))
    if (!e) return null
    raw = sjis.decode(e.getData())
  } catch {
    return null
  }
  let t = raw.replace(/\r/g, '')
  // header: title, author, then a block of notes between two rules of dashes
  const rule = /^-{20,}$/m
  const a = rule.exec(t)
  if (a) {
    const rest = t.slice(a.index + a[0].length)
    const b = rule.exec(rest)
    if (b) t = rest.slice(b.index + b[0].length)
  } else t = t.split('\n').slice(2).join('\n')
  const end = t.search(/^底本[：:]/m)
  if (end >= 0) t = t.slice(0, end)
  // with keepRuby the furigana marks stay in (bank-witness.mjs readRuby takes them out again)
  if (!keepRuby) t = t.replace(/《[^》\n]*》/g, '').replace(/｜/g, '')
  return t
    .replace(/［＃[^］\n]*］/g, '') // editors' notes
}

/** Sentences of a body text; anything with odd characters or unbalanced quotes is left out later by the gate. */
export function splitSentences(text) {
  const out = []
  for (const line of text.split('\n')) {
    let s = line.trim().replace(/^[　\s]+/, '')
    if (!s) continue
    // a whole spoken line: 「……」 → its inside
    if (/^「[^「」]*」$/.test(s)) s = s.slice(1, -1)
    let cur = ''
    let depth = 0
    for (const ch of s) {
      cur += ch
      if (ch === '「' || ch === '『' || ch === '（') depth++
      else if (ch === '」' || ch === '』' || ch === '）') depth = Math.max(0, depth - 1)
      else if ((ch === '。' || ch === '！' || ch === '？') && depth === 0) { out.push(cur); cur = '' }
    }
    if (cur.trim()) out.push(cur)
  }
  return out.map((x) => x.trim()).filter(Boolean)
}
