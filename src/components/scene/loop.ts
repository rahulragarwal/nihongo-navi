// One <canvas> per scene for the small moving things (stars, bubbles, snow…).
// Capped at 30 fps, sized for the device pixel ratio (less on phones), paused while the
// tab is hidden, and a single still frame when animation is off.
import { useEffect, useRef } from 'react'

export type Painter = {
  /** The canvas is now w × h CSS pixels: add or drop particles to suit. */
  resize(w: number, h: number): void
  /** Draw one frame. t: seconds since start; dt: seconds since the last frame (0 for a still frame). */
  draw(ctx: CanvasRenderingContext2D, t: number, dt: number): void
}

const FPS = 30

/** Fewer particles on small screens: `per` CSS px² per particle, clamped to [min, max]. */
export function countFor(w: number, h: number, per: number, min: number, max: number) {
  return Math.round(Math.min(max, Math.max(min, (w * h) / per)))
}

export const rand = (a: number, b: number) => a + Math.random() * (b - a)

/** A soft round sprite (radial gradient) drawn once and reused with drawImage. */
export function glowSprite(size: number, stops: [number, string][]): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')!
  const r = size / 2
  const grad = g.createRadialGradient(r, r, 0, r, r, r)
  for (const [at, col] of stops) grad.addColorStop(at, col)
  g.fillStyle = grad
  g.fillRect(0, 0, size, size)
  return c
}

/** A change in `redraw` repaints the still frame (only matters when not animating). */
export function useCanvas(painter: Painter | null, animate: boolean, redraw: unknown = 0) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx || !painter) return
    let w = 0, h = 0, raf = 0, last = 0, t = 0

    const size = () => {
      const nw = window.innerWidth, nh = window.innerHeight
      // Phones: 1.5× is plenty for soft particles and saves a lot of fill work.
      const dpr = Math.min(window.devicePixelRatio || 1, nw < 640 ? 1.5 : 2)
      canvas.width = Math.round(nw * dpr)
      canvas.height = Math.round(nh * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      w = nw; h = nh
      painter.resize(w, h)
    }
    const still = () => { ctx.clearRect(0, 0, w, h); painter.draw(ctx, t, 0) }

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      if (now - last < 1000 / FPS - 2) return
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0
      last = now
      t += dt
      ctx.clearRect(0, 0, w, h)
      painter.draw(ctx, t, dt)
    }
    const start = () => { if (!raf && !document.hidden) { last = 0; raf = requestAnimationFrame(frame) } }
    const stop = () => { cancelAnimationFrame(raf); raf = 0 }

    let pending = 0
    const onResize = () => {
      cancelAnimationFrame(pending)
      pending = requestAnimationFrame(() => { size(); if (!animate) still() })
    }
    const onVisible = () => (document.hidden ? stop() : start())

    size()
    if (animate) start()
    else {
      still()
      // Fonts (floating kana) may arrive after the first still frame.
      document.fonts?.ready.then(() => still(), () => {})
    }
    window.addEventListener('resize', onResize)
    if (animate) document.addEventListener('visibilitychange', onVisible)
    return () => {
      stop()
      cancelAnimationFrame(pending)
      window.removeEventListener('resize', onResize)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [painter, animate, redraw])
  return ref
}
