// 雪 Snowfall: a quiet winter evening. Snow falls in three depths (small, slow and soft far
// away; larger and quicker up close), swaying with a light wind, over soft drifts and
// one glowing paper lantern.
import { useMemo } from 'react'
import { countFor, glowSprite, rand, useCanvas, type Painter } from './loop'
import { ridgePath } from './shapes'

type Flake = { x: number; y: number; z: number; r: number; vy: number; ph: number; sw: number }

function snowPainter(dark: boolean): Painter {
  let W = 0, H = 0
  let fl: Flake[] = []
  // A soft white dot; on the pale day sky a faint blue-grey rim keeps flakes visible.
  const sprite = glowSprite(32, dark
    ? [[0, 'rgba(255,255,255,1)'], [0.45, 'rgba(240,246,255,0.85)'], [1, 'rgba(230,240,255,0)']]
    : [[0, 'rgba(255,255,255,1)'], [0.5, 'rgba(255,255,255,0.95)'], [0.75, 'rgba(150,170,195,0.35)'], [1, 'rgba(150,170,195,0)']])
  const make = (anywhere: boolean): Flake => {
    const z = Math.random() // 0 far … 1 near
    return {
      x: rand(-0.05, 1.05) * W, y: anywhere ? rand(0, 1) * H : -10,
      z, r: 1.2 + z * z * 4.2, vy: 14 + z * 46, ph: rand(0, 6.3), sw: rand(0.4, 1.2),
    }
  }
  return {
    resize(w, h) {
      W = w; H = h
      const n = countFor(w, h, 5200, 50, 210)
      while (fl.length < n) fl.push(make(true))
      fl = fl.slice(0, n)
    },
    draw(ctx, t, dt) {
      // A gentle wind that rises and falls; near flakes feel it more.
      const wind = 7 * Math.sin(t * 0.07) + 4 * Math.sin(t * 0.19 + 1)
      for (let i = 0; i < fl.length; i++) {
        const f = fl[i]
        f.y += f.vy * dt
        f.x += (wind * (0.4 + f.z) + Math.sin(t * f.sw + f.ph) * 8 * f.z) * dt
        if (f.y > H + 10 || f.x < -40 || f.x > W + 40) { fl[i] = make(false); continue }
        const d = f.r * 2.2
        ctx.globalAlpha = 0.45 + f.z * 0.45
        ctx.drawImage(sprite, f.x - d / 2, f.y - d / 2, d, d)
      }
      ctx.globalAlpha = 1
    },
  }
}

const DRIFT_BACK = ridgePath(41, 150, 40)
const DRIFT_FRONT = ridgePath(53, 170, 30)

export function Snow({ animate, dark }: { animate: boolean; dark: boolean }) {
  const painter = useMemo(() => snowPainter(dark), [dark])
  const canvas = useCanvas(painter, animate)
  return (
    <div className={`nn-scene nn-snow ${animate ? '' : 'nn-still'}`}>
      <div className="nn-sky" />
      <svg className="nn-drift nn-drift-back" viewBox="0 0 1200 300" preserveAspectRatio="none"><path d={DRIFT_BACK} /></svg>
      <svg className="nn-drift nn-drift-front" viewBox="0 0 1200 300" preserveAspectRatio="none"><path d={DRIFT_FRONT} /></svg>
      <Lantern />
      <canvas ref={canvas} className="nn-canvas" />
    </div>
  )
}

/** A small chōchin paper lantern on a bamboo post, glowing warm. */
function Lantern() {
  return (
    <div className="nn-lantern">
      <div className="nn-lantern-glow" />
      <svg viewBox="0 0 80 190" className="nn-lantern-art">
        {/* post and arm */}
        <path d="M66 190V18M66 22H34" stroke="var(--post)" strokeWidth="4" strokeLinecap="round" fill="none" />
        <path d="M66 60v6M66 110v6M66 150v6" stroke="var(--post-joint)" strokeWidth="5" />
        <g className="nn-lantern-swing">
          <path d="M36 22v12" stroke="var(--post)" strokeWidth="1.5" />
          <rect x="27" y="33" width="18" height="6" rx="1.5" fill="#2a2420" />
          {/* paper body */}
          <path d="M22 41C14 54 14 82 22 96H50C58 82 58 54 50 41Z" fill="url(#nn-paper)" />
          <g stroke="rgba(150,70,30,0.35)" strokeWidth="0.8" fill="none">
            <path d="M18.5 50H53.5M16.5 59H55.5M16 68H56M16.5 77H55.5M18.5 86H53.5" />
          </g>
          <text x="36" y="76" textAnchor="middle" fontSize="20" fill="#b3341f" style={{ fontFamily: 'var(--font-display)' }}>雪</text>
          <rect x="27" y="96" width="18" height="6" rx="1.5" fill="#2a2420" />
          <path d="M36 102v8" stroke="#b3341f" strokeWidth="2" />
        </g>
        <defs>
          <radialGradient id="nn-paper" cx="0.5" cy="0.5" r="0.6">
            <stop offset="0" stopColor="#fff6dc" />
            <stop offset="0.6" stopColor="#ffd58e" />
            <stop offset="1" stopColor="#f2a35a" />
          </radialGradient>
        </defs>
      </svg>
    </div>
  )
}
