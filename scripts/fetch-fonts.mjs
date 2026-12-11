// Download the two default fonts (Shippori Mincho, Zen Kaku Gothic New; both SIL OFL 1.1) from
// Google Fonts into public/fonts so the app serves them itself: no third-party request on a visit.
// Run once: node scripts/fetch-fonts.mjs
import { mkdir, writeFile } from 'node:fs/promises'

const CSS_URL = 'https://fonts.googleapis.com/css2?family=Shippori+Mincho:wght@600;800&family=Zen+Kaku+Gothic+New:wght@400;500;700&display=swap'
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0 Safari/537.36'
const OUT = new URL('../public/fonts/', import.meta.url)

await mkdir(OUT, { recursive: true })
let css = await (await fetch(CSS_URL, { headers: { 'User-Agent': UA } })).text()
const urls = [...new Set([...css.matchAll(/url\((https:[^)]+)\)/g)].map((m) => m[1]))]
console.log(`${urls.length} font files`)
let bytes = 0
let next = 0
const names = new Map()
async function worker() {
  while (next < urls.length) {
    const i = next++
    const u = urls[i]
    const name = `f${i}.woff2`
    names.set(u, name)
    const buf = Buffer.from(await (await fetch(u, { headers: { 'User-Agent': UA } })).arrayBuffer())
    bytes += buf.length
    await writeFile(new URL(name, OUT), buf)
  }
}
await Promise.all(Array.from({ length: 12 }, worker))
for (const [u, name] of names) css = css.replaceAll(u, name)
await writeFile(new URL('fonts.css', OUT), '/* Shippori Mincho and Zen Kaku Gothic New, SIL Open Font License 1.1. See OFL.txt. */\n' + css)
console.log(`${(bytes / 1048576).toFixed(1)} MB`)
