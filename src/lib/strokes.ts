// Stroke data (KanjiVG paths, 109×109 box) for kana and kanji, plus the small bits of
// geometry used to check a hand-drawn stroke and to recognise a drawn character.
// Everything runs offline in the browser.
import { loadKanji } from './dictionary'

export type Pt = { x: number; y: number }

/** KanjiVG drawing box. */
export const BOX = 109

const BASE = `${import.meta.env.BASE_URL}data/`

/** Optional extra kanji files (same shape as kanji.json); missing ones are ignored. */
const EXTRA_KANJI = ['kanji-n3.json', 'kanji-n2.json', 'kanji-n1.json']

async function fetchJson<T>(file: string): Promise<T | null> {
  try {
    const r = await fetch(BASE + file)
    // The dev server may answer a missing file with index.html, so check the type too.
    if (!r.ok || !(r.headers.get('content-type') ?? '').includes('json')) return null
    return (await r.json()) as T
  } catch {
    return null
  }
}

let all: Promise<Map<string, string[]>> | null = null

/**
 * Small handicap per character for draw-to-search, so common characters win ties:
 * kana and N5 kanji 0, then a little more per JLPT level; small and obsolete kana more.
 */
const prior = new Map<string, number>()
const RARE_KANA = 'ぁぃぅぇぉっゃゅょゎゕゖゐゑァィゥェォッャュョヮヵヶヰヱヷヸヹヺゝゞヽヾ'

/** Every character we have stroke paths for: kana first, then kanji. Loaded once. */
export function allStrokes(): Promise<Map<string, string[]>> {
  all ??= (async () => {
    const map = new Map<string, string[]>()
    const [kana, kanji, ...extra] = await Promise.all([
      fetchJson<Record<string, string[]>>('strokes-kana.json'),
      loadKanji(),
      ...EXTRA_KANJI.map((f) => fetchJson<{ k: string; paths?: string[] }[]>(f)),
    ])
    for (const [c, p] of Object.entries(kana ?? {})) {
      if (!p.length) continue
      map.set(c, p)
      prior.set(c, RARE_KANA.includes(c) ? 0.03 : 0)
    }
    for (const list of [kanji, ...extra]) {
      if (!Array.isArray(list)) continue
      for (const k of list as { k: string; paths?: string[]; jlpt?: number }[]) {
        if (!k.paths?.length || map.has(k.k)) continue
        map.set(k.k, k.paths)
        prior.set(k.k, 0.012 * (5 - (k.jlpt ?? 1)))
      }
    }
    return map
  })()
  return all
}

/** Stroke paths for one character, or null when we have none. */
export async function strokesFor(char: string): Promise<string[] | null> {
  return (await allStrokes()).get(char) ?? null
}

// ---------- SVG path → points ----------

const NUM = /[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g

/** Flatten an SVG path `d` (M/L/H/V/C/S/Q/T/Z, absolute or relative) into a polyline. */
export function pathPoints(d: string): Pt[] {
  const out: Pt[] = []
  let x = 0, y = 0, sx = 0, sy = 0
  let cx = 0, cy = 0 // last control point, for S/T reflection
  let prev = ''
  const cubic = (x1: number, y1: number, x2: number, y2: number, ex: number, ey: number) => {
    for (let i = 1; i <= 8; i++) {
      const t = i / 8, u = 1 - t
      out.push({
        x: u * u * u * x + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * ex,
        y: u * u * u * y + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * ey,
      })
    }
    cx = x2; cy = y2; x = ex; y = ey
  }
  const quad = (x1: number, y1: number, ex: number, ey: number) => {
    cubic(x + (2 / 3) * (x1 - x), y + (2 / 3) * (y1 - y), ex + (2 / 3) * (x1 - ex), ey + (2 / 3) * (y1 - ey), ex, ey)
    cx = x1; cy = y1
  }
  for (const m of d.matchAll(/([MmLlHhVvCcSsQqTtZz])([^MmLlHhVvCcSsQqTtZz]*)/g)) {
    const cmd = m[1]
    const n = (m[2].match(NUM) ?? []).map(Number)
    const rel = cmd === cmd.toLowerCase()
    const C = cmd.toUpperCase()
    const ox = () => (rel ? x : 0), oy = () => (rel ? y : 0)
    let i = 0
    do {
      if (C === 'M') {
        x = n[i] + ox(); y = n[i + 1] + oy(); i += 2
        if (i === 2) { sx = x; sy = y }
        out.push({ x, y })
      } else if (C === 'L') { x = n[i] + ox(); y = n[i + 1] + oy(); i += 2; out.push({ x, y }) }
      else if (C === 'H') { x = n[i] + ox(); i += 1; out.push({ x, y }) }
      else if (C === 'V') { y = n[i] + oy(); i += 1; out.push({ x, y }) }
      else if (C === 'C') { const a = ox(), b = oy(); cubic(n[i] + a, n[i + 1] + b, n[i + 2] + a, n[i + 3] + b, n[i + 4] + a, n[i + 5] + b); i += 6 }
      else if (C === 'S') {
        const a = ox(), b = oy()
        const reflect = /[CcSs]/.test(prev)
        cubic(reflect ? 2 * x - cx : x, reflect ? 2 * y - cy : y, n[i] + a, n[i + 1] + b, n[i + 2] + a, n[i + 3] + b); i += 4
      } else if (C === 'Q') { const a = ox(), b = oy(); quad(n[i] + a, n[i + 1] + b, n[i + 2] + a, n[i + 3] + b); i += 4 }
      else if (C === 'T') {
        const reflect = /[QqTt]/.test(prev)
        quad(reflect ? 2 * x - cx : x, reflect ? 2 * y - cy : y, n[i] + ox(), n[i + 1] + oy()); i += 2
      } else if (C === 'Z') { x = sx; y = sy; out.push({ x, y }); break }
      prev = cmd
    } while (i < n.length && i > 0)
    prev = cmd
  }
  return out
}

// ---------- polyline helpers ----------

/** Polyline points → SVG path `d`. */
export const toD = (pts: Pt[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join('')

const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y)

export function length(pts: Pt[]): number {
  let L = 0
  for (let i = 1; i < pts.length; i++) L += dist(pts[i - 1], pts[i])
  return L
}

/** n points evenly spaced along the polyline. */
export function resample(pts: Pt[], n: number): Pt[] {
  if (pts.length === 0) return []
  const L = length(pts)
  if (L === 0) return Array.from({ length: n }, () => ({ ...pts[0] }))
  const step = L / (n - 1)
  const out: Pt[] = [{ ...pts[0] }]
  let acc = 0
  let a = pts[0]
  for (let i = 1; i < pts.length && out.length < n; i++) {
    let b = pts[i]
    let d = dist(a, b)
    while (acc + d >= step && out.length < n) {
      const t = (step - acc) / d
      const p = { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) }
      out.push(p)
      a = p; d = dist(a, b); acc = 0
      b = pts[i]
    }
    acc += d
    a = b
  }
  while (out.length < n) out.push({ ...pts[pts.length - 1] })
  return out
}

const meanDist = (a: Pt[], b: Pt[]) => a.reduce((s, p, i) => s + dist(p, b[i]), 0) / a.length

// ---------- checking one stroke (writing practice) ----------

export type StrokeCheck = { ok: boolean; reason?: 'direction' | 'start' | 'shape' }

const N = 32

/**
 * Compare a drawn stroke with the expected KanjiVG stroke, both in the 109 box.
 * Lenient on purpose: beginners' strokes wobble. Checks the direction (start→end),
 * where it starts, and the average distance between the two shapes. `laterD` are the
 * strokes still to come: if the drawing clearly matches one of those better, it is wrong.
 */
export function checkStroke(drawn: Pt[], expectedD: string, laterD: string[] = []): StrokeCheck {
  const exp = resample(pathPoints(expectedD), N)
  const got = resample(drawn, N)
  if (got.length < 2) return { ok: false, reason: 'shape' }
  const expLen = length(exp)
  // Short strokes (dots, ticks) get a bit more slack.
  const slack = expLen < 20 ? 1.35 : 1
  const fwd = meanDist(got, exp)
  const back = meanDist([...got].reverse(), exp)
  if (back < fwd * 0.7 && fwd > 10) return { ok: false, reason: 'direction' }
  const ev = { x: exp[N - 1].x - exp[0].x, y: exp[N - 1].y - exp[0].y }
  const gv = { x: got[N - 1].x - got[0].x, y: got[N - 1].y - got[0].y }
  const el = Math.hypot(ev.x, ev.y), gl = Math.hypot(gv.x, gv.y)
  // Closed-ish strokes (start≈end) have no clear direction vector; skip the angle test for them.
  if (el > 12 && gl > 6 && (ev.x * gv.x + ev.y * gv.y) / (el * gl) < 0.2) return { ok: false, reason: 'direction' }
  if (dist(got[0], exp[0]) > 24 * slack) return { ok: false, reason: 'start' }
  if (fwd > 15 * slack) return { ok: false, reason: 'shape' }
  for (const d of laterD) if (meanDist(got, resample(pathPoints(d), N)) < fwd * 0.75) return { ok: false, reason: 'shape' }
  return { ok: true }
}

// ---------- recognising a whole drawn character (draw-to-search) ----------

const M = 10 // points per stroke for recognition

type Shape = { norm: Pt[][]; abs: Pt[][] }

/** Strokes resampled, both in absolute 0..1 box units and normalised to their own bounding box. */
function shape(strokes: Pt[][]): Shape {
  const rs = strokes.map((s) => resample(s, M))
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
  for (const s of rs) for (const p of s) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y) }
  const size = Math.max(x1 - x0, y1 - y0, 8)
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2
  return {
    norm: rs.map((s) => s.map((p) => ({ x: (p.x - mx) / size, y: (p.y - my) / size }))),
    abs: rs.map((s) => s.map((p) => ({ x: p.x / BOX, y: p.y / BOX }))),
  }
}

const shapeCache = new Map<string, Shape>()
function templateShape(char: string, paths: string[]): Shape {
  let s = shapeCache.get(char)
  if (!s) { s = shape(paths.map(pathPoints)); shapeCache.set(char, s) }
  return s
}

/** Cost of matching drawn stroke i to template stroke j (lower is better). */
function strokeCost(d: Shape, t: Shape, i: number, j: number): number {
  const fwd = 0.7 * meanDist(d.norm[i], t.norm[j]) + 0.3 * meanDist(d.abs[i], t.abs[j])
  const rev = [...d.norm[i]].reverse()
  const back = 0.7 * meanDist(rev, t.norm[j]) + 0.3 * meanDist([...d.abs[i]].reverse(), t.abs[j]) + 0.12
  return Math.min(fwd, back)
}

/**
 * Best-matching characters for strokes drawn in the 109 box.
 * Candidates have the same stroke count or one more/less; strokes are paired greedily
 * by shape and position (so stroke order doesn't have to be perfect).
 */
export function recognise(drawn: Pt[][], data: Map<string, string[]>, limit = 10): string[] {
  const strokes = drawn.filter((s) => s.length > 0)
  const n = strokes.length
  if (!n) return []
  const d = shape(strokes)
  const scored: [string, number][] = []
  for (const [char, paths] of data) {
    const m = paths.length
    const diff = Math.abs(m - n)
    if (diff > 1) continue
    const t = templateShape(char, paths)
    // All pair costs, with a small bias towards the expected order.
    const pairs: [number, number, number][] = []
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      pairs.push([strokeCost(d, t, i, j) + 0.04 * Math.abs(i / n - j / m), i, j])
    }
    pairs.sort((a, b) => a[0] - b[0])
    const usedI = new Set<number>(), usedJ = new Set<number>()
    let cost = 0
    for (const [c, i, j] of pairs) {
      if (usedI.has(i) || usedJ.has(j)) continue
      usedI.add(i); usedJ.add(j); cost += c
      if (usedI.size === Math.min(n, m)) break
    }
    cost += diff * 0.35
    scored.push([char, cost / Math.max(n, m) + diff * 0.05 + (prior.get(char) ?? 0)])
  }
  scored.sort((a, b) => a[1] - b[1])
  return scored.slice(0, limit).map((s) => s[0])
}
