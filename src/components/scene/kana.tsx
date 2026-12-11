// 漢字の空 Floating kana: a calm sky where characters drift slowly upward, turning and
// fading. They are the learner's own: kanji they are learning or know, and words they
// saved; common kana fill in until there are enough.
import { useMemo, useState } from 'react'
import { list as myWords } from '../../lib/mywords'
import { allStates } from '../../lib/srs'
import { countFor, rand, useCanvas, type Painter } from './loop'

const KANA = 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをんアイウエオカキクケコサシスセソナニヌネノ'
const KANJI = /[一-鿿]/

/** Characters and short words from the learner's data, with kana to fill in. */
function kanaPool(): string[] {
  const chars = new Set<string>()
  const words = new Set<string>()
  for (const [id, st] of Object.entries(allStates())) {
    if (id.startsWith('kj:') && st.reps > 0) chars.add(id.slice(3))
  }
  for (const w of myWords().slice(0, 80)) {
    const jp = w.jp.trim()
    if (jp.length >= 2 && jp.length <= 4) words.add(jp)
    for (const ch of jp) if (KANJI.test(ch)) chars.add(ch)
  }
  const pool = [...chars, ...words, ...words]
  // Plenty of the learner's own? Mix in a little kana. Few? Kana carries the sky.
  const kana = [...KANA]
  const want = pool.length >= 24 ? 6 : 30 - pool.length
  for (let i = 0; i < want; i++) pool.push(kana[Math.floor(Math.random() * kana.length)])
  return pool
}

type Glyph = { text: string; x: number; y: number; size: number; vy: number; rot: number; vr: number; a: number; ph: number }

function kanaPainter(pool: string[], color: string, font: string): Painter {
  let W = 0, H = 0
  let gl: Glyph[] = []
  const make = (anywhere: boolean): Glyph => {
    const text = pool[Math.floor(Math.random() * pool.length)]
    // Near ones are bigger, quicker and a little stronger; far ones small and faint.
    const depth = Math.random() ** 1.6
    const size = (text.length > 1 ? 15 : 20) + depth * (text.length > 1 ? 22 : 46)
    return {
      text, size,
      x: rand(0.03, 0.97) * W,
      y: anywhere ? rand(0, 1) * H : H + size + rand(0, H * 0.3),
      vy: -(6 + depth * 12),
      rot: rand(-0.5, 0.5), vr: rand(-0.06, 0.06),
      a: 0.12 + depth * 0.2,
      ph: rand(0, 6.3),
    }
  }
  return {
    resize(w, h) {
      W = w; H = h
      const n = countFor(w, h, 26000, 12, 38)
      while (gl.length < n) gl.push(make(true))
      gl = gl.slice(0, n)
    },
    draw(ctx, t, dt) {
      ctx.fillStyle = color
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      for (let i = 0; i < gl.length; i++) {
        let g = gl[i]
        g.y += g.vy * dt
        g.rot += g.vr * dt
        if (g.y < -g.size * 2) g = gl[i] = make(false)
        // Fade in near the bottom, out towards the top.
        const p = g.y / H
        const fade = Math.max(0, Math.min(1, (1 - p) / 0.15, (p + 0.05) / 0.45))
        if (fade <= 0) continue
        ctx.globalAlpha = g.a * fade
        ctx.save()
        ctx.translate(g.x + Math.sin(t * 0.25 + g.ph) * 6, g.y)
        ctx.rotate(g.rot)
        ctx.font = `600 ${Math.round(g.size)}px ${font}`
        ctx.fillText(g.text, 0, 0)
        ctx.restore()
      }
      ctx.globalAlpha = 1
    },
  }
}

export function Kana({ animate, dark }: { animate: boolean; dark: boolean }) {
  const [pool] = useState(kanaPool)
  // A new painter when light/dark changes, so the ink colour follows.
  const painter = useMemo(() => kanaPainter(pool, dark ? '#c9dcff' : '#2c5a92', '"Klee One", "Shippori Mincho", "Yu Mincho", serif'), [pool, dark])
  const canvas = useCanvas(painter, animate)
  return (
    <div className={`nn-scene nn-kana ${animate ? '' : 'nn-still'}`}>
      <div className="nn-sky" />
      <div className="nn-haze" />
      <div className="nn-streak" style={{ top: '18%', left: '-10%', width: '70%' }} />
      <div className="nn-streak" style={{ top: '46%', left: '40%', width: '80%', animationDelay: '-30s' }} />
      <div className="nn-streak" style={{ top: '72%', left: '-20%', width: '60%', animationDelay: '-60s' }} />
      <canvas ref={canvas} className="nn-canvas" />
    </div>
  )
}
