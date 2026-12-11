// Download + extraction helpers for build-data. Everything downloaded is treated
// as untrusted data: it is only ever read/parsed, never executed.
import fs from 'node:fs'
import path from 'node:path'
import { pipeline } from 'node:stream/promises'
import { Readable } from 'node:stream'
import zlib from 'node:zlib'
import AdmZip from 'adm-zip'
import unbzip2 from 'unbzip2-stream'

export const CACHE = path.resolve(import.meta.dirname, '..', '.cache')
fs.mkdirSync(CACHE, { recursive: true })

const UA = { 'User-Agent': 'nihongo-navi-build-data', Accept: '*/*' }

export async function getJson(url) {
  const res = await fetch(url, { headers: { ...UA, Accept: 'application/vnd.github+json' } })
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`)
  return res.json()
}

/** Download url to scripts/.cache/<name> unless it is already there. */
export async function download(url, name) {
  const dest = path.join(CACHE, name)
  if (fs.existsSync(dest) && fs.statSync(dest).size > 0) return dest
  console.log(`  downloading ${url}`)
  const res = await fetch(url, { headers: UA, redirect: 'follow' })
  if (!res.ok || !res.body) throw new Error(`${url}: HTTP ${res.status}`)
  const tmp = dest + '.part'
  await pipeline(Readable.fromWeb(res.body), fs.createWriteStream(tmp))
  fs.renameSync(tmp, dest)
  return dest
}

/** Safe-join: refuse archive entries that escape the target folder. */
function inside(dir, rel) {
  const p = path.resolve(dir, rel)
  if (!p.startsWith(path.resolve(dir) + path.sep)) throw new Error(`unsafe archive path: ${rel}`)
  return p
}

/** Extract a .tgz / .tar.bz2 into its own folder (once). Returns the folder.
 *  Minimal ustar/pax reader: only regular files are written, paths are checked
 *  to stay inside the folder, links/devices are ignored. */
export async function extractTar(file, kind /* 'gz' | 'bz2' */) {
  const dir = file.replace(/\.(tgz|tar\.bz2|tar\.gz)$/, '') + '.d'
  const done = path.join(dir, '.done')
  if (fs.existsSync(done)) return dir
  fs.rmSync(dir, { recursive: true, force: true })
  fs.mkdirSync(dir, { recursive: true })
  // (collected via events: unbzip2-stream closes early under stream.pipeline)
  const buf = await new Promise((resolve, reject) => {
    const chunks = []
    const s = fs.createReadStream(file).on('error', reject).pipe(kind === 'bz2' ? unbzip2() : zlib.createGunzip())
    s.on('data', (c) => chunks.push(c)).on('end', () => resolve(Buffer.concat(chunks))).on('error', reject)
  })
  let off = 0
  let longName = null
  while (off + 512 <= buf.length) {
    const h = buf.subarray(off, off + 512)
    if (h.every((b) => b === 0)) break
    const str = (a, b) => h.subarray(a, b).toString('utf8').replace(/\0.*$/s, '')
    const size = parseInt(str(124, 136).trim() || '0', 8)
    const type = String.fromCharCode(h[156] || 48)
    const prefix = str(345, 500)
    const name = longName ?? (prefix ? prefix + '/' : '') + str(0, 100)
    longName = null
    const body = buf.subarray(off + 512, off + 512 + size)
    off += 512 + Math.ceil(size / 512) * 512
    if (type === 'L') { longName = body.toString('utf8').replace(/\0.*$/s, ''); continue }
    if (type === 'x') {
      const m = /\d+ path=([^\n]*)\n/.exec(body.toString('utf8'))
      if (m) longName = m[1]
      continue
    }
    if (type !== '0' && type !== '7') continue
    const out = inside(dir, name)
    fs.mkdirSync(path.dirname(out), { recursive: true })
    fs.writeFileSync(out, body)
  }
  fs.writeFileSync(done, '')
  return dir
}

/** Decompress a single .bz2 file next to itself (once). */
export async function bunzip(file) {
  const out = file.replace(/\.bz2$/, '')
  if (fs.existsSync(out) && fs.statSync(out).size > 0) return out
  const tmp = out + '.part'
  await pipeline(fs.createReadStream(file), unbzip2(), fs.createWriteStream(tmp))
  fs.renameSync(tmp, out)
  return out
}

/** Read zip entries matching a predicate without writing them to disk. */
export function readZip(file, want) {
  const zip = new AdmZip(file)
  const out = new Map()
  for (const e of zip.getEntries()) {
    if (e.isDirectory) continue
    if (want(e.entryName)) out.set(e.entryName, e.getData().toString('utf8'))
  }
  return out
}

export function listFiles(dir) {
  const out = []
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) out.push(...listFiles(p))
    else out.push(p)
  }
  return out
}
