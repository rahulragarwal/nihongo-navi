#!/usr/bin/env node
// Static SEO pages for the most common words, written into dist/ after `vite build`:
//   dist/w/<romaji>-<jmdict id>.html   one small page per word (title, meta, OG, JSON-LD)
//   dist/w/index.html                  list of all word pages
//   dist/sitemap-words.xml             sitemap for the pages (listed in robots.txt)
// Usage: npm run build && node scripts/build-pages.mjs [--limit 3000]
// Run by scripts/deploy.mjs. Reads public/data/words and public/data/sentences.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { toRomaji } from 'wanakana'

const ROOT = join(import.meta.dirname, '..')
const DATA = join(ROOT, 'public', 'data')
const DIST = join(ROOT, 'dist')
const OUT = join(DIST, 'w')
const SITE = 'https://rahulragarwal.github.io'
const BASE = '/nihongo-navi/'
const LIMIT = Number(process.argv[process.argv.indexOf('--limit') + 1]) || 3000
const RELATED = 10
const today = new Date().toISOString().slice(0, 10)

if (!existsSync(join(DIST, 'index.html'))) { console.error('build-pages: run `npm run build` first'); process.exit(1) }

// ---------------------------------------------------------------- data
const byId = new Map()
for (const f of readdirSync(join(DATA, 'words')).filter((n) => n !== 'index.json')) {
  const shard = JSON.parse(readFileSync(join(DATA, 'words', f), 'utf8'))
  for (const list of Object.values(shard)) for (const e of list) byId.set(e.id, e)
}
const sentences = {}
for (const f of readdirSync(join(DATA, 'sentences'))) Object.assign(sentences, JSON.parse(readFileSync(join(DATA, 'sentences', f), 'utf8')))

/** Headword as shown in the app: kanji unless the word is usually written in kana. */
const jpOf = (e) => (e.kanji.length && !e.usuallyKana ? e.kanji[0] : e.kana[0])
const romajiOf = (e) => toRomaji(e.kana[0]).replace(/-/g, '')
const slugOf = (e) => `${romajiOf(e).toLowerCase().replace(/[^a-z0-9]+/g, '') || 'word'}-${e.id}`
const urlOf = (e) => `${BASE}w/${slugOf(e)}.html`

// Most common first; within a level prefer words with example sentences, then shorter ones.
const words = [...byId.values()]
  .filter((e) => e.common >= 4 && e.kana.length && e.senses.length)
  .sort((a, b) => b.common - a.common || Number(b.sentences.length > 0) - Number(a.sentences.length > 0) ||
    jpOf(a).length - jpOf(b).length || +a.id - +b.id)
  .slice(0, LIMIT)
const rank = new Map(words.map((e, i) => [e.id, i]))

// ---------------------------------------------------------------- related words
const KANJI = /[㐀-鿿豈-﫿]/u
const byChar = new Map()
const byGloss = new Map()
const headGloss = (e) => e.senses[0].gloss[0].toLowerCase().replace(/\([^)]*\)/g, '').replace(/^(to|a|an|the) /, '').trim()
for (const e of words) {
  for (const ch of new Set([...(e.kanji[0] ?? '')].filter((c) => KANJI.test(c)))) (byChar.get(ch) ?? byChar.set(ch, []).get(ch)).push(e)
  const g = headGloss(e)
  ;(byGloss.get(g) ?? byGloss.set(g, []).get(g)).push(e)
}
function related(e) {
  const out = new Map()
  const add = (x) => { if (x.id !== e.id && out.size < RELATED) out.set(x.id, x) }
  // 1. words sharing a kanji (up to 6), 2. same meaning, 3. same part of speech nearby in the list
  const chars = [...new Set([...(e.kanji[0] ?? '')].filter((c) => KANJI.test(c)))]
  const shared = chars.flatMap((c) => byChar.get(c) ?? []).filter((x) => x.id !== e.id)
  for (const x of [...new Set(shared)].sort((a, b) => rank.get(a.id) - rank.get(b.id)).slice(0, 6)) add(x)
  for (const x of byGloss.get(headGloss(e)) ?? []) add(x)
  const i = rank.get(e.id)
  for (let d = 1; out.size < RELATED && d < words.length; d++) {
    for (const j of [i - d, i + d]) { const x = words[j]; if (x && x.pos === e.pos) add(x) }
    if (d > 400) break
  }
  for (let d = 1; out.size < RELATED && d < words.length; d++) { add(words[(i + d) % words.length]) }
  return [...out.values()]
}

// ---------------------------------------------------------------- html
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const meaning = (e, n = 3) => e.senses[0].gloss.slice(0, n).join('; ')
const commonLabel = (c) => (c >= 5 ? 'Very common' : 'Common')
const registerLabel = (r) => (r < 34 ? 'everyday talk' : r > 66 ? 'formal / written' : 'neutral')
const clip = (s, n) => (s.length <= n ? s : `${s.slice(0, n - 1).replace(/\s+\S*$/, '')}…`)

const CSS = `:root{color-scheme:light dark;--p:#fafaf9;--c:#fff;--l:#e7e5e4;--i:#1c1917;--m:#78716c}
@media(prefers-color-scheme:dark){:root{--p:#0c0a09;--c:#1c1917;--l:#292524;--i:#f5f5f4;--m:#a8a29e}}
*{box-sizing:border-box}body{margin:0;background:var(--p);color:var(--i);font:16px/1.6 system-ui,sans-serif}
main{max-width:44rem;margin:0 auto;padding:1rem}a{color:inherit}nav{font-size:.875rem;color:var(--m)}
.card{background:var(--c);border:1px solid var(--l);border-radius:1rem;padding:1rem;margin:1rem 0}
.jp{font-family:"Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif}h1{font-size:3rem;line-height:1.2;margin:.25rem 0}
.m{color:var(--m)}.pill{display:inline-block;border:1px solid var(--l);border-radius:999px;padding:.1rem .6rem;font-size:.8rem;margin:.1rem .2rem .1rem 0}
.btn{display:inline-block;background:var(--i);color:var(--c);border-radius:999px;padding:.6rem 1.2rem;text-decoration:none;font-weight:600}
ol{padding-left:1.25rem}ul.r{list-style:none;padding:0;display:flex;flex-wrap:wrap;gap:.5rem}ul.r a{display:block;border:1px solid var(--l);border-radius:999px;padding:.35rem .8rem;text-decoration:none;background:var(--c)}
rt{font-size:.6em;color:var(--m)}footer{font-size:.8rem;color:var(--m);margin:2rem 0}`

const head = ({ title, desc, url, jsonld }) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${url}"><link rel="icon" type="image/svg+xml" href="${BASE}favicon.svg">
<meta property="og:type" content="website"><meta property="og:site_name" content="Nihongo Navi">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}${url}"><meta property="og:image" content="${SITE}${BASE}og.png">
<meta name="twitter:card" content="summary">
${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>\n` : ''}<style>${CSS}</style></head>`

const footer = `<footer>Nihongo Navi is a free Japanese learning app: no sign-up, works offline. Dictionary data: <a href="https://www.edrdg.org/jmdict/j_jmdict.html">JMdict</a> (EDRDG, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>), with readings and short meanings adjusted by Nihongo Navi; example sentences: <a href="https://tatoeba.org">Tatoeba</a> contributors (<a href="https://creativecommons.org/licenses/by/2.0/fr/">CC BY 2.0 FR</a>). This page's dictionary content is shared under CC BY-SA 4.0. <a href="${BASE}data/LICENSE.txt">Data licences</a> · <a href="${BASE}#/credits">Credits</a></footer>`

/** A Tatoeba sentence from the built data, with furigana where the data has readings. */
function sentenceHtml(s) {
  const jp = s.segs.map((g) => (g.reading && g.reading !== g.jp && KANJI.test(g.jp)
    ? `<ruby>${esc(g.jp)}<rt>${esc(g.reading)}</rt></ruby>` : esc(g.jp))).join('')
  // CC BY 2.0 FR: credit the sentence and its translation on Tatoeba
  const src = s.src === 'tatoeba' || /^\d+$/.test(s.id)
    ? ` <a class="m" href="https://tatoeba.org/en/sentences/show/${esc(s.id)}">Tatoeba #${esc(s.id)}</a>${s.by ? ` <span class="m">by ${esc(s.by)}</span>` : ''}`
    : ''
  return `<li><span class="jp" lang="ja">${jp}</span><br><span class="m">${esc(s.enText)}</span>${src}</li>`
}

function wordPage(e) {
  const jp = jpOf(e)
  const reading = e.kana[0]
  const romaji = romajiOf(e)
  const en = meaning(e)
  const url = urlOf(e)
  const sameAsReading = jp === reading
  const title = `${jp} (${sameAsReading ? '' : `${reading}, `}${romaji}) – meaning: ${clip(en, 60)} | Nihongo Navi`
  const exs = e.sentences.map((id) => sentences[id]).filter(Boolean).slice(0, 2)
  const desc = clip(`${jp}${sameAsReading ? '' : ` (${reading})`}, romaji ${romaji}: ${e.pos}. Meaning: ${e.senses.map((s) => s.gloss[0]).slice(0, 4).join('; ')}.${exs[0] ? ` Example: ${exs[0].segs.map((g) => g.jp).join('')} – ${exs[0].enText}` : ''}`, 158)
  const jsonld = {
    '@context': 'https://schema.org', '@type': 'DefinedTerm', name: jp,
    alternateName: [...new Set([...e.kanji, ...e.kana, romaji])].filter((x) => x !== jp),
    description: e.senses.map((s) => s.gloss.join(', ')).join('; '),
    inLanguage: 'ja', url: `${SITE}${url}`,
    inDefinedTermSet: { '@type': 'DefinedTermSet', name: 'Nihongo Navi Japanese–English dictionary', url: `${SITE}${BASE}w/` },
  }
  const writings = [...e.kanji.filter((k) => k !== jp), ...e.kana.filter((k) => k !== reading && k !== jp)]
  const senses = e.senses.map((s) => `<li>${esc(s.gloss.join('; '))}${s.pos.length ? ` <span class="m">(${esc(s.pos.join(', '))})</span>` : ''}${s.misc.length ? ` <span class="m">– ${esc(s.misc.join(', '))}</span>` : ''}</li>`).join('')
  const rel = related(e).map((x) => `<li><a href="${urlOf(x)}"><span class="jp" lang="ja">${esc(jpOf(x))}</span> <span class="m">${esc(clip(x.senses[0].gloss[0], 28))}</span></a></li>`).join('')
  return `${head({ title, desc, url, jsonld })}
<body><main>
<nav><a href="${BASE}">Nihongo Navi</a> › <a href="${BASE}w/">Common words</a> › <span lang="ja">${esc(jp)}</span></nav>
<div class="card">
<h1 class="jp" lang="ja">${sameAsReading ? esc(jp) : `<ruby>${esc(jp)}<rt>${esc(reading)}</rt></ruby>`}</h1>
<p><span lang="ja">${esc(reading)}</span> · <b>${esc(romaji)}</b></p>
<p><span class="pill">${esc(e.pos)}</span><span class="pill">${commonLabel(e.common)}</span><span class="pill">${registerLabel(e.register)}</span>${e.accent?.length ? `<span class="pill">pitch accent ${e.accent.join(', ')}</span>` : ''}</p>
${writings.length ? `<p class="m">Also written: <span lang="ja">${esc(writings.join('、'))}</span></p>` : ''}
<h2>Meaning of ${esc(jp)}</h2><ol>${senses}</ol>
${exs.length ? `<h2>Example${exs.length > 1 ? 's' : ''}</h2><ul>${exs.map(sentenceHtml).join('')}</ul>` : ''}
<p><a class="btn" href="${BASE}#/word/${encodeURIComponent(jp)}">Open in the app</a></p>
<p class="m">See conjugations, colour-coded sentences, audio and flashcards in Nihongo Navi.</p>
</div>
<h2>Related words</h2><ul class="r">${rel}</ul>
${footer}
</main></body></html>
`
}

function indexPage() {
  const url = `${BASE}w/`
  const title = `${words.length.toLocaleString('en')} common Japanese words with meanings, readings and romaji | Nihongo Navi`
  const desc = 'The most common Japanese words with hiragana readings, romaji, English meanings and example sentences. Free, no sign-up.'
  const items = words.map((e) => `<li><a href="${urlOf(e)}"><span class="jp" lang="ja">${esc(jpOf(e))}</span></a> <span class="m">${esc(romajiOf(e))} – ${esc(clip(e.senses[0].gloss[0], 40))}</span></li>`).join('\n')
  return `${head({ title, desc, url })}
<body><main>
<nav><a href="${BASE}">Nihongo Navi</a> › Common words</nav>
<h1 style="font-size:2rem">Common Japanese words</h1>
<p>${words.length.toLocaleString('en')} of the most common words, most common first. <a class="btn" href="${BASE}">Open the app</a></p>
<ol>${items}</ol>
${footer}
</main></body></html>
`
}

// ---------------------------------------------------------------- write
rmSync(OUT, { recursive: true, force: true })
mkdirSync(OUT, { recursive: true })
let bytes = 0
const write = (file, text) => { writeFileSync(file, text); bytes += Buffer.byteLength(text) }
const slugs = new Set()
for (const e of words) {
  const slug = slugOf(e)
  if (slugs.has(slug)) throw new Error(`duplicate slug ${slug}`)
  slugs.add(slug)
  write(join(OUT, `${slug}.html`), wordPage(e))
}
write(join(OUT, 'index.html'), indexPage())

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${SITE}${BASE}w/</loc><lastmod>${today}</lastmod></url>
${words.map((e) => `  <url><loc>${SITE}${urlOf(e)}</loc><lastmod>${today}</lastmod></url>`).join('\n')}
</urlset>
`
writeFileSync(join(DIST, 'sitemap-words.xml'), sitemap)
console.log(`build-pages: ${words.length} word pages + index in dist/w (${(bytes / 1024 / 1024).toFixed(1)} MB, avg ${(bytes / (words.length + 1) / 1024).toFixed(1)} KB); sitemap-words.xml ${(sitemap.length / 1024).toFixed(0)} KB`)
