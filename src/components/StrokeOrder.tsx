import { useEffect, useState } from 'react'

/** Animated stroke order from KanjiVG paths (viewBox 0 0 109 109). */
export function StrokeOrder({ paths, size = 140 }: { paths: string[]; size?: number }) {
  const [shown, setShown] = useState(paths.length)
  const [playing, setPlaying] = useState(false)

  const animating = playing && shown < paths.length
  useEffect(() => {
    if (!animating) return
    const t = setTimeout(() => setShown((n) => n + 1), 550)
    return () => clearTimeout(t)
  }, [animating, shown])

  const play = () => { setShown(0); setPlaying(true) }

  return (
    <div className="inline-flex flex-col items-center gap-2">
      <svg viewBox="0 0 109 109" width={size} height={size} className="rounded-xl border border-line bg-paper" role="img" aria-label="Stroke order">
        <path d="M54.5 0V109M0 54.5H109" className="stroke-line" strokeDasharray="3 3" fill="none" />
        {paths.map((d, i) => (
          <path key={i} d={d} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth={4}
            className={i < shown ? (i === shown - 1 && animating ? 'stroke-r-particle' : 'stroke-ink') : 'stroke-line'}
            pathLength={1} strokeDasharray={1}
            style={{ strokeDashoffset: i < shown ? 0 : i === shown && animating ? 1 : 0, transition: i === shown - 1 && animating ? 'stroke-dashoffset 0.5s ease' : 'none' }} />
        ))}
      </svg>
      <div className="flex items-center gap-1.5 text-xs">
        <button onClick={play} className="min-h-11 rounded-full border border-line px-3 py-1 hover:border-ink sm:min-h-0">▶ Play</button>
        <button onClick={() => { setPlaying(false); setShown((n) => (n >= paths.length ? 1 : n + 1)) }} className="min-h-11 rounded-full border border-line px-3 py-1 hover:border-ink sm:min-h-0">
          Step {Math.min(shown, paths.length)}/{paths.length}
        </button>
      </div>
    </div>
  )
}
