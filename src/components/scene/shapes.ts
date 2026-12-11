// Seeded SVG paths for the scenes, so silhouettes are original and the same every visit.

/** Small deterministic random generator (mulberry32). */
export function seeded(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const f1 = (n: number) => Math.round(n * 10) / 10

/**
 * A rolling mountain ridge in a 1200 × 300 box: a few overlapping sine swells plus
 * small jitter. `base` is the mean height of the skyline from the top, `amp` its swing.
 */
export function ridgePath(seed: number, base: number, amp: number): string {
  const r = seeded(seed)
  const waves = [0, 1, 2, 3].map((i) => ({ f: (i + 1) * (0.8 + r() * 0.9) * 0.0042, p: r() * 6.28, a: amp / (i * 0.9 + 1) }))
  let d = 'M0 300 '
  for (let x = 0; x <= 1200; x += 15) {
    let y = base
    for (const w of waves) y -= Math.sin(x * w.f + w.p) * w.a * 0.55
    y += (r() - 0.5) * amp * 0.08
    d += `L${x} ${f1(Math.max(8, Math.min(292, y)))} `
  }
  return d + 'L1200 300Z'
}

/** One tile of a smooth wave, `w` wide and `h` tall, crest `amp` around `mid`; tiles seamlessly. */
export function wavePath(w: number, h: number, mid: number, amp: number, humps = 2, seed = 1): string {
  const r = seeded(seed)
  const k = (Math.PI * 2 * humps) / w
  const p2 = r() * 6.28
  let d = `M0 ${h} `
  for (let x = 0; x <= w; x += 10) {
    const y = mid - Math.sin(x * k) * amp - Math.sin(x * k * 2 + p2) * amp * 0.25
    d += `L${x} ${f1(y)} `
  }
  return d + `L${w} ${h}Z`
}

/** The crest line only (for foam), same shape as wavePath. */
export function crestPath(w: number, mid: number, amp: number, humps = 2, seed = 1): string {
  const r = seeded(seed)
  const k = (Math.PI * 2 * humps) / w
  const p2 = r() * 6.28
  let d = ''
  for (let x = 0; x <= w; x += 10) {
    const y = mid - Math.sin(x * k) * amp - Math.sin(x * k * 2 + p2) * amp * 0.25
    d += `${x ? 'L' : 'M'}${x} ${f1(y)} `
  }
  return d
}

/** Rice stalks along the bottom of a 1200-wide box: thin leaning curves of varied height. */
export function ricePath(seed: number, count: number, top: number, bottom: number): string {
  const r = seeded(seed)
  let d = ''
  for (let i = 0; i < count; i++) {
    const x = r() * 1200
    const h = top + r() * (bottom - top) * 0.6
    const lean = (r() - 0.35) * 18
    d += `M${f1(x)} ${bottom} Q${f1(x + lean * 0.3)} ${f1((h + bottom) / 2)} ${f1(x + lean)} ${f1(h)} `
  }
  return d
}
