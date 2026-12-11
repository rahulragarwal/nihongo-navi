// 夜明け Dawn sky: the sky follows the learner's own clock. Night has stars and a moon,
// dawn and dusk a violet-to-peach glow with the sun rising or setting behind layered
// ridges, the day clear blue with slow clouds. Re-checked every minute; colours glide
// between key times, and the page switches to dark tokens after sunset.
import { useEffect, useState, type CSSProperties } from 'react'
import { reapplySettings } from '../../lib/settings'
import { sceneHour, skyDark } from '../../lib/sky'
import { countFor, rand, useCanvas, type Painter } from './loop'
import { ridgePath } from './shapes'

type Key = {
  h: number
  top: string; mid: string; bot: string
  far: string; near1: string; near: string
  glow: string; glowA: number
  stars: number; clouds: number; cloud: string
}

/*
  Key times. Light keys (6:00–18:44) keep every sky colour light enough for dark text;
  dark keys keep it deep enough for light text. The two jumps at 6:00 and 18:45 are
  smoothed by a CSS colour transition (scene.css).
*/
const KEYS: Key[] = [
  { h: 0, top: '#060b1e', mid: '#0d1736', bot: '#1f2f5c', far: '#121b38', near1: '#0c1329', near: '#070c1c', glow: '#7f95ff', glowA: 0.05, stars: 1, clouds: 0.1, cloud: '#26335c' },
  { h: 4.6, top: '#070c20', mid: '#0f1838', bot: '#1f2f5c', far: '#121b38', near1: '#0c1329', near: '#070c1c', glow: '#7f95ff', glowA: 0.05, stars: 1, clouds: 0.1, cloud: '#26335c' },
  { h: 5.5, top: '#131a40', mid: '#29295a', bot: '#4f3762', far: '#2a2a50', near1: '#1e1e3e', near: '#14142c', glow: '#e08a8a', glowA: 0.28, stars: 0.55, clouds: 0.22, cloud: '#5e4f82' },
  { h: 5.99, top: '#1a2149', mid: '#332f62', bot: '#573a66', far: '#302c55', near1: '#231f42', near: '#17152f', glow: '#f09a86', glowA: 0.36, stars: 0.35, clouds: 0.25, cloud: '#6f5a8c' },
  { h: 6, top: '#b9b8e6', mid: '#efc9d6', bot: '#fddcbc', far: '#e4d2e2', near1: '#d6c3d9', near: '#c8b5ce', glow: '#ffb27a', glowA: 0.55, stars: 0, clouds: 0.65, cloud: '#fde2dc' },
  { h: 7.5, top: '#b2d2f2', mid: '#d6e7f6', bot: '#f8eee0', far: '#d2dfee', near1: '#c0d1e6', near: '#adc3dc', glow: '#fff0c8', glowA: 0.4, stars: 0, clouds: 0.9, cloud: '#ffffff' },
  { h: 12, top: '#9fcaf0', mid: '#cbe4f7', bot: '#eef6fc', far: '#cfdeee', near1: '#bccfe4', near: '#a9c1da', glow: '#fffbe6', glowA: 0.32, stars: 0, clouds: 1, cloud: '#ffffff' },
  { h: 16.5, top: '#a7caec', mid: '#d8e4f2', bot: '#f8eada', far: '#d6deea', near1: '#c4d0e2', near: '#b1c0d8', glow: '#ffe1ad', glowA: 0.42, stars: 0, clouds: 0.9, cloud: '#fff6ea' },
  { h: 17.75, top: '#bdb6e2', mid: '#f1c6c6', bot: '#fdd5aa', far: '#e7cfd9', near1: '#d9c1d1', near: '#cab2c6', glow: '#ff9f6b', glowA: 0.6, stars: 0, clouds: 0.8, cloud: '#fbd0c6' },
  { h: 18.74, top: '#b4a9da', mid: '#e8b8c4', bot: '#f6c8a6', far: '#dcc4d6', near1: '#cfb6cc', near: '#c1a8c2', glow: '#ff8f6b', glowA: 0.5, stars: 0, clouds: 0.6, cloud: '#f2bcc0' },
  { h: 18.75, top: '#1a1d4a', mid: '#332e5e', bot: '#553861', far: '#2c2850', near1: '#201d40', near: '#151430', glow: '#c0607a', glowA: 0.34, stars: 0.4, clouds: 0.22, cloud: '#4c4070' },
  { h: 20, top: '#070c20', mid: '#0e1838', bot: '#1f2f5c', far: '#121b38', near1: '#0c1329', near: '#070c1c', glow: '#8aa0ff', glowA: 0.05, stars: 1, clouds: 0.12, cloud: '#26335c' },
  { h: 24, top: '#060b1e', mid: '#0d1736', bot: '#1f2f5c', far: '#121b38', near1: '#0c1329', near: '#070c1c', glow: '#7f95ff', glowA: 0.05, stars: 1, clouds: 0.1, cloud: '#26335c' },
]

const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
const mixHex = (a: string, b: string, f: number) => {
  const A = hex(a), B = hex(b)
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * f).toString(16).padStart(2, '0')).join('')
}
const lerp = (a: number, b: number, f: number) => a + (b - a) * f

/** The sky at an hour, interpolated between key times. */
function skyAt(h: number): Key {
  let i = KEYS.findIndex((k) => k.h > h)
  if (i <= 0) i = KEYS.length - 1
  const a = KEYS[i - 1], b = KEYS[i]
  const f = (h - a.h) / (b.h - a.h || 1)
  const out = { h } as Key
  for (const k of ['top', 'mid', 'bot', 'far', 'near1', 'near', 'glow', 'cloud'] as const) out[k] = mixHex(a[k], b[k], f)
  for (const k of ['glowA', 'stars', 'clouds'] as const) out[k] = lerp(a[k], b[k], f)
  return out
}

/** Position on a low arc across the sky: p = 0 rising at the left, 1 setting at the right. */
function arc(p: number, rise: number) {
  // `rise` < 1 climbs quickly and then stays high.
  return { x: 6 + 88 * p, y: 90 - 82 * Math.sin(Math.PI * Math.min(1, Math.max(0, p))) ** rise }
}

/* ---------- stars (canvas) ---------- */

type Star = { x: number; y: number; r: number; a: number; s: number; ph: number }

function starPainter(): Painter & { setLevel(n: number): void } {
  let W = 0, H = 0, level = 0
  let stars: Star[] = []
  let shoot: { x: number; y: number; vx: number; vy: number; life: number } | null = null
  let nextShoot = rand(12, 30)
  return {
    setLevel(n) { level = n },
    resize(w, h) {
      W = w; H = h
      const n = countFor(w, h, 2600, 90, 280)
      while (stars.length < n) stars.push({ x: Math.random(), y: Math.random() ** 1.4 * 0.85, r: rand(0.35, 1.35), a: rand(0.35, 1), s: rand(0.6, 2.2), ph: rand(0, 6.3) })
      stars = stars.slice(0, n)
    },
    draw(ctx, t, dt) {
      const k = level
      if (k <= 0.01) return
      ctx.fillStyle = '#fffaf0'
      for (const s of stars) {
        ctx.globalAlpha = k * s.a * (0.55 + 0.45 * Math.sin(t * s.s + s.ph))
        ctx.beginPath()
        ctx.arc(s.x * W, s.y * H, s.r, 0, 6.283)
        ctx.fill()
      }
      // Now and then, a shooting star (only in deep night, only when moving).
      if (dt > 0 && k > 0.8) {
        nextShoot -= dt
        if (!shoot && nextShoot <= 0) {
          shoot = { x: rand(0.15, 0.85) * W, y: rand(0.05, 0.35) * H, vx: rand(260, 380) * (Math.random() < 0.5 ? -1 : 1), vy: rand(90, 150), life: 1 }
          nextShoot = rand(25, 60)
        }
        if (shoot) {
          shoot.x += shoot.vx * dt; shoot.y += shoot.vy * dt; shoot.life -= dt * 1.4
          const g = ctx.createLinearGradient(shoot.x, shoot.y, shoot.x - shoot.vx * 0.25, shoot.y - shoot.vy * 0.25)
          g.addColorStop(0, `rgba(255,250,235,${0.8 * Math.max(0, shoot.life)})`)
          g.addColorStop(1, 'rgba(255,250,235,0)')
          ctx.globalAlpha = 1
          ctx.strokeStyle = g
          ctx.lineWidth = 1.3
          ctx.beginPath()
          ctx.moveTo(shoot.x, shoot.y)
          ctx.lineTo(shoot.x - shoot.vx * 0.25, shoot.y - shoot.vy * 0.25)
          ctx.stroke()
          if (shoot.life <= 0) shoot = null
        }
      }
      ctx.globalAlpha = 1
    },
  }
}

/* ---------- the scene ---------- */

const CLOUDS = [
  { top: 9, w: 300, x: 8, dur: 260, delay: -40 },
  { top: 22, w: 200, x: 62, dur: 210, delay: -150 },
  { top: 34, w: 380, x: 30, dur: 320, delay: -230 },
  { top: 15, w: 240, x: 82, dur: 240, delay: -95 },
  { top: 44, w: 180, x: 50, dur: 190, delay: -20 },
]

const RIDGES = [
  { key: 'far', d: ridgePath(11, 120, 70), h: '34vh', dur: 140 },
  { key: 'near1', d: ridgePath(23, 150, 55), h: '25vh', dur: 100 },
  { key: 'near', d: ridgePath(37, 175, 42), h: '16vh', dur: 70 },
] as const

export function Dawn({ animate }: { animate: boolean }) {
  const [hour, setHour] = useState(sceneHour)
  useEffect(() => {
    const tick = () => setHour(sceneHour())
    const id = setInterval(tick, 60_000)
    const vis = () => { if (!document.hidden) tick() }
    document.addEventListener('visibilitychange', vis)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', vis) }
  }, [])

  // Sunset and first light switch the page between dark and light tokens.
  const dark = skyDark(hour)
  useEffect(() => {
    if ((document.documentElement.dataset.mode === 'dark') !== dark) reapplySettings()
  }, [dark])

  const k = skyAt(hour)
  // One painter for the whole visit; each new minute only tells it how bright the stars are.
  const [painter] = useState(starPainter)
  useEffect(() => painter.setLevel(k.stars), [painter, k.stars])
  const canvas = useCanvas(painter, animate, animate ? 0 : k.stars.toFixed(2))

  // Sun from about 5:51 to 18:45, moon from 18:54 to 5:42.
  const sunP = (hour - 5.85) / 12.9
  const moonP = ((hour < 12 ? hour + 24 : hour) - 18.9) / 10.8
  // The sun rises slowly out of the ridges; the moon climbs fast and stays high, above most text.
  const sun = arc(sunP, 0.7), moon = arc(moonP, 0.35)
  const sunOn = sunP > 0 && sunP < 1
  const moonOn = moonP > 0 && moonP < 1

  const vars = {
    '--sky-top': k.top, '--sky-mid': k.mid, '--sky-bot': k.bot,
    '--ridge-far': k.far, '--ridge-near1': k.near1, '--ridge-near': k.near,
    '--sky-glow': `color-mix(in srgb, ${k.glow} ${Math.round(k.glowA * 100)}%, transparent)`,
    '--cloud-c': k.cloud, '--cloud-a': k.clouds.toFixed(3),
  } as CSSProperties

  return (
    <div className={`nn-scene nn-dawn ${animate ? '' : 'nn-still'}`} style={vars}>
      <div className="nn-sky" />
      {sunOn && <div className="nn-sunglow" style={{ left: `${sun.x}%`, top: `${sun.y}%` }} />}
      <canvas ref={canvas} className="nn-canvas" />
      {moonOn && <div className="nn-moon" style={{ left: `${moon.x}%`, top: `${moon.y}%`, opacity: Math.min(1, 0.25 + k.stars) }} />}
      {sunOn && <div className="nn-sun" style={{ left: `${sun.x}%`, top: `${sun.y}%` }} />}
      <div className="nn-clouds">
        {CLOUDS.map((c, i) => (
          <div key={i} className="nn-cloud" style={{ top: `${c.top}%`, width: c.w, height: c.w * 0.36, '--x': `${c.x}vw`, animationDuration: `${c.dur}s`, animationDelay: `${c.delay}s` } as CSSProperties} />
        ))}
      </div>
      {RIDGES.map((r, i) => (
        <svg key={r.key} className="nn-ridge" style={{ height: r.h, animationDuration: `${r.dur}s`, zIndex: i }} viewBox="0 0 1200 300" preserveAspectRatio="none">
          <path d={r.d} style={{ fill: `var(--ridge-${r.key})` }} />
        </svg>
      ))}
      <div className="nn-mist" />
    </div>
  )
}
