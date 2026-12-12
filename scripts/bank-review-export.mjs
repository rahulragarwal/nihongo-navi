#!/usr/bin/env node
// Writes the bank's sentences that have no English translation (Aozora, Common Voice) as numbered
// batches for a read-through by a reviewer (a person or a language model):
//   node scripts/bank-review-export.mjs [per-batch]
// Output: scripts/.cache/review/b0001.tsv … : sentence number, sentence, breakdown.
// The reviewer's verdicts go into scripts/lib/bank-reviewed.txt (see build-bank.mjs).
import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '..')
const BANK = path.join(ROOT, 'public', 'bank', 's')
const OUT = path.join(ROOT, 'scripts', '.cache', 'review')
const PER = Number(process.argv[2]) || 150

fs.rmSync(OUT, { recursive: true, force: true })
fs.mkdirSync(OUT, { recursive: true })
const lines = []
for (const f of fs.readdirSync(BANK).sort((a, b) => parseInt(a) - parseInt(b))) {
  const shard = JSON.parse(fs.readFileSync(path.join(BANK, f), 'utf8'))
  for (const [n, r] of Object.entries(shard)) {
    if (r.e) continue
    const words = r.g.filter((g) => g.role !== 'mark').map((g) => `${g.jp}${g.reading ? `/${g.reading}` : ''}${g.en ? `/${g.en}` : ''}`).join(' | ')
    lines.push(`${n}\t${r.g.map((g) => g.jp).join('')}\t${words}`)
  }
}
let b = 0
for (let i = 0; i < lines.length; i += PER) fs.writeFileSync(path.join(OUT, `b${String(++b).padStart(4, '0')}.tsv`), lines.slice(i, i + PER).join('\n') + '\n')
console.log(`${lines.length} sentences in ${b} batches of ${PER}: ${OUT}`)
