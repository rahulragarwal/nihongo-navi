import { useRef, useState, type ReactNode } from 'react'
import { BOX, toD, type Pt } from '../../lib/strokes'

/**
 * A square drawing surface in KanjiVG units (109×109). Works with mouse, touch and pen
 * (pointer events); the page doesn't scroll while drawing. `children` are drawn
 * underneath the live stroke (grid, guide, finished strokes). Calls `onStroke` with
 * each finished stroke.
 */
export function DrawPad({ onStroke, children, label, disabled = false, className = '' }: {
  onStroke: (pts: Pt[]) => void
  children?: ReactNode
  label: string
  disabled?: boolean
  className?: string
}) {
  const ref = useRef<SVGSVGElement>(null)
  const [live, setLive] = useState<Pt[] | null>(null)
  const pointer = useRef<number | null>(null)
  // Points also live in a ref so pointerup always sees the latest ones.
  const pts = useRef<Pt[]>([])

  const at = (e: { clientX: number; clientY: number }): Pt => {
    const r = ref.current!.getBoundingClientRect()
    return { x: ((e.clientX - r.left) / r.width) * BOX, y: ((e.clientY - r.top) / r.height) * BOX }
  }

  const down = (e: React.PointerEvent<SVGSVGElement>) => {
    if (disabled || pointer.current !== null || (e.pointerType === 'mouse' && e.button !== 0)) return
    e.preventDefault()
    pointer.current = e.pointerId
    e.currentTarget.setPointerCapture(e.pointerId)
    pts.current = [at(e)]
    setLive(pts.current)
  }
  const move = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.pointerId !== pointer.current) return
    e.preventDefault()
    // Coalesced events give smoother lines from pens and fast fingers.
    const evs = e.nativeEvent.getCoalescedEvents?.() ?? []
    pts.current = [...pts.current, ...(evs.length ? evs.map(at) : [at(e)])]
    setLive(pts.current)
  }
  const up = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.pointerId !== pointer.current) return
    pointer.current = null
    const p = pts.current
    pts.current = []
    setLive(null)
    if (p.length) onStroke(p.length === 1 ? [p[0], { x: p[0].x + 0.5, y: p[0].y + 0.5 }] : p)
  }

  return (
    <svg ref={ref} viewBox={`0 0 ${BOX} ${BOX}`} role="img" aria-label={label}
      className={`block aspect-square w-full touch-none select-none rounded-2xl border border-line bg-card ${disabled ? '' : 'cursor-crosshair'} ${className}`}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
      onContextMenu={(e) => e.preventDefault()}>
      {/* Grid: centre cross and dashed quarters, like Japanese practice paper */}
      <path d={`M${BOX / 2} 0V${BOX}M0 ${BOX / 2}H${BOX}`} className="stroke-line" strokeWidth={0.6} strokeDasharray="2.5 2.5" fill="none" />
      <path d={`M0 0L${BOX} ${BOX}M${BOX} 0L0 ${BOX}`} className="stroke-line" strokeWidth={0.3} strokeDasharray="1.5 3" fill="none" opacity={0.7} />
      {children}
      {live && <path d={toD(live)} className="stroke-ink" strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" />}
    </svg>
  )
}
