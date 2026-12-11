// 蛍 Fireflies: a summer night over rice fields. Faint stars, a low hill, paddies holding
// a little sky light, rice stalks in the foreground, and fireflies wandering and glowing.
import { useState } from 'react'
import { countFor, glowSprite, rand, useCanvas, type Painter } from './loop'
import { ricePath, ridgePath } from './shapes'

type Fly = { x: number; y: number; a: number; v: number; turn: number; period: number; ph: number; r: number }
type Star = { x: number; y: number; r: number; a: number; s: number; ph: number }

function fireflyPainter(): Painter {
  let W = 0, H = 0
  let flies: Fly[] = []
  let stars: Star[] = []
  const glow = glowSprite(64, [[0, 'rgba(250,255,190,1)'], [0.12, 'rgba(232,246,120,0.85)'], [0.4, 'rgba(190,230,80,0.25)'], [1, 'rgba(170,220,60,0)']])
  const make = (): Fly => ({
    x: rand(0.02, 0.98) * W,
    // Most hover low over the fields; a few climb higher.
    y: H * (1 - Math.random() ** 1.7 * 0.7) - H * 0.04,
    a: rand(0, 6.3), v: rand(7, 16), turn: 0,
    period: rand(2.2, 4.8), ph: rand(0, 6.3), r: rand(11, 20),
  })
  return {
    resize(w, h) {
      W = w; H = h
      const n = countFor(w, h, 26000, 14, 42)
      while (flies.length < n) flies.push(make())
      flies = flies.slice(0, n)
      const ns = countFor(w, h, 6000, 40, 140)
      while (stars.length < ns) stars.push({ x: Math.random(), y: Math.random() ** 1.6 * 0.6, r: rand(0.3, 1), a: rand(0.2, 0.6), s: rand(0.4, 1.4), ph: rand(0, 6.3) })
      stars = stars.slice(0, ns)
    },
    draw(ctx, t, dt) {
      ctx.fillStyle = '#e9f0ff'
      for (const s of stars) {
        ctx.globalAlpha = s.a * (0.6 + 0.4 * Math.sin(t * s.s + s.ph))
        ctx.fillRect(s.x * W, s.y * H, s.r * 1.4, s.r * 1.4)
      }
      ctx.globalCompositeOperation = 'lighter'
      for (const f of flies) {
        // Wander: the heading drifts a little each frame; steer back inside the field.
        f.turn += (Math.random() - 0.5) * dt * 3
        f.turn *= 0.96
        f.a = Math.atan2(Math.sin(f.a + f.turn * dt * 2), Math.cos(f.a + f.turn * dt * 2))
        if (f.y < H * 0.3) f.a += (Math.PI / 2 - f.a) * dt * 0.4
        if (f.y > H * 0.98) f.a += (-Math.PI / 2 - f.a) * dt * 0.4
        f.x += Math.cos(f.a) * f.v * dt
        f.y += Math.sin(f.a) * f.v * dt * 0.6
        if (f.x < -20) f.x = W + 20
        if (f.x > W + 20) f.x = -20
        // Glow pulse: a slow swell to a bright flash, then a quiet ember.
        const k = Math.max(0, Math.sin(((t + f.ph * f.period) / f.period) * Math.PI * 2))
        const b = 0.22 + 0.78 * k ** 2
        const r = f.r * (0.6 + 0.5 * b)
        ctx.globalAlpha = b
        ctx.drawImage(glow, f.x - r, f.y - r, r * 2, r * 2)
      }
      ctx.globalCompositeOperation = 'source-over'
      ctx.globalAlpha = 1
    },
  }
}

const HILL = ridgePath(5, 170, 38)
const RICE_BACK = ricePath(9, 260, 40, 120)
const RICE_FRONT = ricePath(21, 90, 10, 120)

export function Fireflies({ animate }: { animate: boolean }) {
  const [painter] = useState(fireflyPainter)
  const canvas = useCanvas(painter, animate)
  return (
    <div className={`nn-scene nn-fireflies ${animate ? '' : 'nn-still'}`}>
      <div className="nn-sky" />
      <div className="nn-moon" />
      <svg className="nn-hill" viewBox="0 0 1200 300" preserveAspectRatio="none"><path d={HILL} /></svg>
      <div className="nn-paddies" />
      <svg className="nn-rice nn-rice-back" viewBox="0 0 1200 120" preserveAspectRatio="none"><path d={RICE_BACK} /></svg>
      <canvas ref={canvas} className="nn-canvas" />
      <svg className="nn-rice nn-rice-front" viewBox="0 0 1200 120" preserveAspectRatio="none"><path d={RICE_FRONT} /></svg>
    </div>
  )
}
