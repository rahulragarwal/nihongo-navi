// Regression suite for the sentence analyser: drives headless Chrome against the running dev server
// through the Chrome DevTools Protocol and checks every case in scripts/parse-cases.json.
//
//   npm run test:parse                 run the suite (dev server must be running)
//   node scripts/test-parse.mjs --probe "hon wo sansatsu kaimashita" dog   print raw results
//
// Uses the dev-only hook window.__nn (src/lib/devhook.ts). Env: NN_URL, CHROME.
import { spawn } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const PAGE = process.env.NN_URL ?? 'http://localhost:5173/nihongo-navi/#/word/test'
const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const PORT = 9300 + Math.floor(Math.random() * 500)
const args = process.argv.slice(2)
const probe = args[0] === '--probe' ? args.slice(1) : null
const only = !probe && args[0] ? args[0] : null

const profile = mkdtempSync(join(tmpdir(), 'nn-test-'))
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--no-first-run', '--disable-gpu', 'about:blank'], { stdio: 'ignore' })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function target() {
  for (let i = 0; i < 50; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()
      const page = list.find((t) => t.type === 'page')
      if (page) return page.webSocketDebuggerUrl
    } catch { /* not up yet */ }
    await sleep(200)
  }
  throw new Error('Chrome did not start')
}

let ws, seq = 0
const pending = new Map()
function send(method, params = {}) {
  const id = ++seq
  ws.send(JSON.stringify({ id, method, params }))
  return new Promise((resolve, reject) => pending.set(id, { resolve, reject }))
}
async function evaluate(expr) {
  const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
  return r.result.value
}

async function main() {
  ws = new WebSocket(await target())
  await new Promise((r) => ws.addEventListener('open', r, { once: true }))
  ws.addEventListener('message', (m) => {
    const msg = JSON.parse(m.data)
    if (msg.id && pending.has(msg.id)) {
      const p = pending.get(msg.id)
      pending.delete(msg.id)
      if (msg.error) p.reject(new Error(msg.error.message))
      else p.resolve(msg.result)
    }
  })
  await send('Page.enable')
  await send('Page.navigate', { url: PAGE })
  for (let i = 0; i < 100; i++) {
    if (await evaluate('!!window.__nn').catch(() => false)) break
    await sleep(200)
  }
  if (!(await evaluate('!!window.__nn'))) throw new Error('window.__nn missing: is the dev server running?')

  if (probe) {
    for (const q of probe) console.log(q, JSON.stringify(await evaluate(`window.__nn.run(${JSON.stringify(q)}, 'rules')`), null, 1))
    return
  }

  const cases = JSON.parse(readFileSync(new URL('./parse-cases.json', import.meta.url), 'utf8'))
  let pass = 0, total = 0
  const fails = []
  for (const c of cases) {
    if (only && !c.q?.includes(only) && !c.conj?.word?.includes(only)) continue
    total++
    try {
      const errs = await check(c)
      if (errs.length) fails.push(`${c.q ?? c.conj?.word ?? c.glossFor?.[0]}\n    ${errs.join('\n    ')}`)
      else pass++
    } catch (e) {
      fails.push(`${c.q}\n    threw: ${e.message}`)
    }
  }
  for (const f of fails) console.log('FAIL ' + f)
  console.log(`\n${pass}/${total} passed (${((pass / total) * 100).toFixed(1)}%)`)
  process.exitCode = pass / total >= 0.95 ? 0 : 1
}

async function check(c) {
  const errs = []
  const eq = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) errs.push(`${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`) }
  const has = (what, got, want) => { if (!String(got ?? '').toLowerCase().includes(want.toLowerCase())) errs.push(`${what}: ${JSON.stringify(got)} lacks "${want}"`) }
  if (c.conj) {
    const r = await evaluate(`window.__nn.conj(${JSON.stringify(c.conj.word)}${c.conj.type ? `, ${JSON.stringify(c.conj.type)}` : ''})`)
    if (c.conj.expectType) eq('type', r.type, c.conj.expectType)
    for (const [label, jp] of Object.entries(c.conj.has ?? {})) {
      const [l, pol] = label.split('|')
      const f = r.forms?.find((x) => x.label === l && !!x.polite === (pol === 'polite'))
      eq(`form ${label}`, f?.jp, jp)
    }
    for (const [label, en] of Object.entries(c.conj.en ?? {})) {
      const f = r.forms?.find((x) => x.label === label)
      has(`en ${label}`, f?.en, en)
    }
    return errs
  }
  if (c.glossFor) {
    // The hover gloss SentenceCard shows for a part of an example sentence
    const [jp, reading, want] = c.glossFor
    has(`glossFor ${jp}`, await evaluate(`window.__nn.glossFor(${JSON.stringify(jp)}, ${JSON.stringify(reading)})`), want)
    return errs
  }
  const r = await evaluate(`window.__nn.run(${JSON.stringify(c.q)}, 'rules')`)
  if (c.route) eq('route', r.route, c.route)
  if (r.route === 'sentence') {
    const ws = r.words
    const find = (jp) => ws.find((w) => w.jp === jp)
    if (c.seg) eq('seg', ws.map((w) => w.jp).join('|'), c.seg)
    if (c.jp) eq('jp', r.jp, c.jp)
    if (c.reading) eq('reading', ws.map((w) => w.reading).join(''), c.reading)
    for (const [jp, v] of Object.entries(c.readings ?? {})) eq(`reading ${jp}`, find(jp)?.reading, v)
    for (const [jp, v] of Object.entries(c.base ?? {})) eq(`base ${jp}`, find(jp)?.base, v)
    for (const [jp, v] of Object.entries(c.roles ?? {})) eq(`role ${jp}`, find(jp)?.role, v)
    for (const [jp, v] of Object.entries(c.gloss ?? {})) has(`gloss ${jp}`, find(jp)?.gloss, v)
    for (const [jp, v] of Object.entries(c.notGloss ?? {})) if (String(find(jp)?.gloss ?? '').toLowerCase().includes(v.toLowerCase())) errs.push(`gloss ${jp}: ${find(jp)?.gloss} should not contain "${v}"`)
    if (c.noShort) for (const w of ws) if (w.short && c.noShort.includes(w.jp)) errs.push(`short ${w.jp} → ${w.short} should not be shown`)
    for (const [jp, v] of Object.entries(c.short ?? {})) eq(`short ${jp}`, find(jp)?.short, v)
    for (const [level, v] of Object.entries(c.ways ?? {})) eq(`way ${level}`, r.ways.find((w) => w.level === level)?.jp, v)
    for (const [jp, v] of Object.entries(c.forms ?? {})) has(`forms ${jp}`, find(jp)?.forms, v)
    for (const [level, v] of Object.entries(c.wayReading ?? {})) has(`way reading ${level}`, r.ways.find((w) => w.level === level)?.reading, v)
    if (c.lit) has('word for word', r.lit, c.lit)
  } else if (r.route === 'english') {
    if (c.en) eq('sentence', r.sentence?.jp, c.en)
    if (c.first) eq('first', r.words[0]?.jp[0], c.first)
  } else {
    if (c.first) eq('first', r.entries[0]?.jp, c.first)
    if (c.firstGloss) has('first gloss', r.entries[0]?.gloss, c.firstGloss)
    if (c.viaBase) eq('via base', r.via?.base, c.viaBase)
  }
  return errs
}

main().catch((e) => { console.error(e); process.exitCode = 2 }).finally(async () => {
  try { ws?.close() } catch { /* ignore */ }
  chrome.kill()
  await sleep(300)
  try { rmSync(profile, { recursive: true, force: true }) } catch { /* Chrome may still hold files */ }
})
