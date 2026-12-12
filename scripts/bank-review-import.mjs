#!/usr/bin/env node
// Turns a reviewer's verdicts on the batches written by bank-review-export.mjs into
// scripts/lib/bank-reviewed.txt: one line per sentence that was read and not flagged
// (a hash of the text, as build-bank.mjs computes it). build-bank.mjs then stores a
// sentence that has no English translation only if it is on that list.
//   node scripts/bank-review-import.mjs <verdicts.jsonl>
// verdicts.jsonl: lines of { "result": { "linesRead": n, "bad": [{ "n": sentence number, "word", "why" }] }, "label": "b0001.tsv" }
// (the journal of the review run; lines without a result are ignored).
import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '..')
const DIR = path.join(ROOT, 'scripts', '.cache', 'review')
const OUT = path.join(ROOT, 'scripts', 'lib', 'bank-reviewed.txt')
const norm = (s) => s.normalize('NFKC').replace(/[\s、。！？!?「」『』…（）().,・〜~]/g, '')
function hash(s) {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) }
  return h >>> 0
}

const lines = fs.readFileSync(process.argv[2], 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l))
const labelOf = new Map(lines.filter((l) => l.type === 'started').map((l) => [l.agentId, l.label]))
const passed = new Set(), flagged = []
let batches = 0, read = 0, stray = 0, short = 0
const seenBatch = new Set()
for (const l of lines) {
  const r = l.result
  const label = l.label ?? labelOf.get(l.agentId)
  if (!r || !Array.isArray(r.bad) || !label || seenBatch.has(label)) continue
  const file = path.join(DIR, label)
  if (!fs.existsSync(file)) continue
  const rows = fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map((x) => x.split('\t'))
  // a reviewer that did not read the whole batch has not reviewed it
  if (r.linesRead < rows.length - 2) { short++; continue }
  seenBatch.add(label)
  batches++
  const mine = new Map(rows.map((x) => [Number(x[0]), x]))
  const bad = new Map()
  // A reviewer sometimes gives the line of the file (1 … 150) in place of the sentence number. The word it
  // names says which sentence it meant; when that does not settle it, both candidates count as flagged.
  const has = (x, b) => !!x && String(b.word ?? '').split(/[/|\s]+/).filter(Boolean).some((w) => x[1].includes(w))
  for (const b of r.bad) {
    const byNumber = mine.get(b.n), byLine = rows[b.n - 1]
    const picks = has(byNumber, b) && !has(byLine, b) ? [byNumber] : has(byLine, b) && !has(byNumber, b) ? [byLine] : [byNumber, byLine].filter(Boolean)
    if (!picks.length) stray++
    for (const x of picks) bad.set(Number(x[0]), b)
  }
  for (const [n, x] of mine) {
    read++
    if (bad.has(n)) { flagged.push(`${x[1]}\t${bad.get(n).word}\t${bad.get(n).why}`); continue }
    const key = norm(x[1])
    passed.add(hash(key).toString(36) + key.length.toString(36))
  }
}
fs.writeFileSync(OUT, [...passed].sort().join('\n') + '\n')
fs.writeFileSync(path.join(DIR, 'flagged.tsv'), flagged.join('\n') + '\n')
const all = fs.readdirSync(DIR).filter((f) => /^b\d+\.tsv$/.test(f))
const missing = all.filter((f) => !seenBatch.has(f))
console.log(`${batches} of ${all.length} batches; ${read} sentences read, ${flagged.length} flagged (${(100 * flagged.length / Math.max(1, read)).toFixed(1)}%), ${passed.size} passed`)
console.log(`${short} batches not read in full, ${stray} verdicts with a number outside their batch`)
if (missing.length) console.log(`not reviewed: ${missing.length} batches (${missing.slice(0, 12).join(' ')}${missing.length > 12 ? ' …' : ''}); their sentences are not on the list`)
