// English → Japanese index for searching in English ("station", "where is the station").
// Reads the word shards in public/data/words and writes public/data/en/<letter>.json:
//   { "station": [["駅", "えき", 52], …], "to eat": … }  best matches first.
// Run after build-data: node scripts/build-english.mjs
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const WORDS = 'public/data/words'
const OUT = 'public/data/en'

/** "to eat (food)" → "eat"; "the station" → "station". */
export function normGloss(g) {
  let t = g.toLowerCase()
  // Innermost brackets first, so nested ones go too: "dog (Canis (lupus) familiaris)" → "dog"
  while (/\([^()]*\)/.test(t)) t = t.replace(/\([^()]*\)/g, ' ')
  return t
    .replace(/[“”"!?.]/g, '')
    .replace(/^(to|a|an|the) /, '')
    .replace(/\s+/g, ' ')
    .trim()
}

const index = new Map()
const add = (key, jp, kana, score) => {
  if (!key || key.length > 40) return
  let list = index.get(key)
  if (!list) index.set(key, (list = new Map()))
  const k = `${jp}|${kana}`
  if ((list.get(k)?.[2] ?? -1) < score) list.set(k, [jp, kana, score])
}

for (const file of readdirSync(WORDS).filter((f) => f !== 'index.json')) {
  const shard = JSON.parse(readFileSync(join(WORDS, file), 'utf8'))
  for (const entries of Object.values(shard)) {
    for (const e of entries) {
      const jp = e.kanji[0] && !e.usuallyKana ? e.kanji[0] : e.kana[0]
      e.senses.slice(0, 3).forEach((s, si) => {
        s.gloss.slice(0, 4).forEach((g, gi) => {
          const key = normGloss(g)
          // Common words, first senses and first glosses rank higher; one-gloss senses are exact.
          const score = e.common * 10 - si * 8 - gi * 2 + (s.gloss.length === 1 ? 2 : 0)
          add(key, jp, e.kana[0], score)
          // "railway station" is also found by its last word, "station", a little lower.
          const words = key.split(' ')
          if (words.length === 2 && !/^(of|in|on|at|to|for|with)$/.test(words[0])) add(words[1], jp, e.kana[0], score - 5)
        })
      })
    }
  }
}

rmSync(OUT, { recursive: true, force: true })
mkdirSync(OUT, { recursive: true })
const shards = {}
for (const [key, list] of index) {
  const c = /^[a-z]/.test(key) ? key[0] : '_'
  ;(shards[c] ??= {})[key] = [...list.values()].sort((a, b) => b[2] - a[2]).slice(0, 6)
}
let total = 0
for (const [c, data] of Object.entries(shards)) {
  const text = JSON.stringify(data)
  total += text.length
  writeFileSync(join(OUT, `${c}.json`), text)
}
console.log(`English index: ${index.size} phrases, ${(total / 1e6).toFixed(1)} MB in ${Object.keys(shards).length} files`)
