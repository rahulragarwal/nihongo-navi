// 海 Ocean: sea-glass water. Sunlight ripples (caustics) shimmer across the page, a few
// bubbles rise now and then, and three layers of waves roll along the bottom at different speeds.
import { useMemo } from 'react'
import { countFor, rand, useCanvas, type Painter } from './loop'
import { crestPath, wavePath } from './shapes'

type Bubble = { x: number; y: number; r: number; vy: number; ph: number; wait: number }

function bubblePainter(dark: boolean): Painter {
  let W = 0, H = 0
  let bs: Bubble[] = []
  const edge = dark ? 'rgba(170,240,230,' : 'rgba(255,255,255,'
  const make = (anywhere: boolean): Bubble => ({
    x: rand(0.02, 0.98) * W, y: anywhere ? rand(0.1, 1) * H : H + 10,
    r: Math.random() < 0.8 ? rand(1.6, 4) : rand(4, 8),
    vy: rand(16, 34), ph: rand(0, 6.3),
    // Bubbles come in occasional little trails, not a constant stream.
    wait: anywhere ? 0 : rand(0, 9),
  })
  return {
    resize(w, h) {
      W = w; H = h
      const n = countFor(w, h, 45000, 8, 22)
      while (bs.length < n) bs.push(make(true))
      bs = bs.slice(0, n)
    },
    draw(ctx, t, dt) {
      ctx.lineWidth = 1
      for (let i = 0; i < bs.length; i++) {
        const b = bs[i]
        if (b.wait > 0) { b.wait -= dt; continue }
        b.y -= b.vy * dt * (1 + b.r / 10)
        if (b.y < H * 0.04) { bs[i] = make(false); continue }
        const x = b.x + Math.sin(t * 1.3 + b.ph) * 3
        const fade = Math.min(1, (b.y - H * 0.04) / (H * 0.2))
        ctx.globalAlpha = (dark ? 0.55 : 0.85) * fade
        ctx.strokeStyle = edge + '0.9)'
        ctx.fillStyle = edge + '0.18)'
        ctx.beginPath()
        ctx.arc(x, b.y, b.r, 0, 6.283)
        ctx.fill()
        ctx.stroke()
        ctx.fillStyle = edge + '0.95)'
        ctx.beginPath()
        ctx.arc(x - b.r * 0.35, b.y - b.r * 0.35, Math.max(0.6, b.r * 0.25), 0, 6.283)
        ctx.fill()
      }
      ctx.globalAlpha = 1
    },
  }
}

const TILE = 800
const WAVES = [
  { h: 130, mid: 52, amp: 16, humps: 2, seed: 3, dur: 46, cls: 'nn-wave-back' },
  { h: 100, mid: 44, amp: 12, humps: 3, seed: 7, dur: 30, cls: 'nn-wave-mid' },
  { h: 70, mid: 30, amp: 9, humps: 2, seed: 11, dur: 19, cls: 'nn-wave-front' },
]

function waveImage(w: (typeof WAVES)[number]): string {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${TILE}' height='${w.h}' viewBox='0 0 ${TILE} ${w.h}'>`
    + `<path d='${wavePath(TILE, w.h, w.mid, w.amp, w.humps, w.seed)}' fill='black'/></svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}
function crestImage(w: (typeof WAVES)[number]): string {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${TILE}' height='${w.h}' viewBox='0 0 ${TILE} ${w.h}'>`
    + `<path d='${crestPath(TILE, w.mid, w.amp, w.humps, w.seed)}' fill='none' stroke='white' stroke-width='2' stroke-linecap='round'/></svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}

export function Ocean({ animate, dark }: { animate: boolean; dark: boolean }) {
  const painter = useMemo(() => bubblePainter(dark), [dark])
  const canvas = useCanvas(painter, animate)
  const waves = useMemo(() => WAVES.map((w) => ({ ...w, img: waveImage(w), crest: crestImage(w) })), [])
  return (
    <div className={`nn-scene nn-ocean ${animate ? '' : 'nn-still'}`}>
      <div className="nn-sky" />
      <div className="nn-rays" />
      <div className="nn-caustics" />
      <div className="nn-caustics nn-caustics-2" />
      <canvas ref={canvas} className="nn-canvas" />
      {waves.map((w) => (
        // Each wave is a repeating tile, masked and coloured by CSS, sliding one tile width per loop.
        <div key={w.seed} className={`nn-wave ${w.cls}`} style={{ height: w.h, animationDuration: `${w.dur}s` }}>
          <div className="nn-wave-fill" style={{ maskImage: w.img, WebkitMaskImage: w.img }} />
          <div className="nn-wave-foam" style={{ backgroundImage: w.crest }} />
        </div>
      ))}
    </div>
  )
}
