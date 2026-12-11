import { useEffect, useMemo, useRef, useState } from 'react'
import { play } from '../../lib/sfx'
import { allStrokes, recognise, toD, type Pt } from '../../lib/strokes'
import { DrawPad } from './DrawPad'

/**
 * Draw a kanji or kana to search for it. Recognition is offline and approximate:
 * the strokes are compared with KanjiVG stroke data for every character we have.
 */
export function DrawSearch({ onPick, onClose }: { onPick: (char: string) => void; onClose: () => void }) {
  const panel = useRef<HTMLDivElement>(null)
  const [data, setData] = useState<Map<string, string[]> | null>(null)
  const [strokes, setStrokes] = useState<Pt[][]>([])
  // Latest onClose without re-running the open effect when the parent re-renders.
  const close = useRef(onClose)
  useEffect(() => { close.current = onClose })

  // Lazy-load stroke data when opened; focus the panel; Escape closes.
  useEffect(() => {
    let live = true
    allStrokes().then((d) => { if (live) setData(d) })
    panel.current?.focus()
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); close.current() } }
    window.addEventListener('keydown', onKey)
    return () => { live = false; window.removeEventListener('keydown', onKey) }
  }, [])

  const candidates = useMemo(() => (data && strokes.length ? recognise(strokes, data, 10) : []), [data, strokes])

  // Keep keyboard focus inside the panel (focus trap-lite).
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== 'Tab' || !panel.current) return
    const els = [...panel.current.querySelectorAll<HTMLElement>('button:not([disabled])')]
    if (!els.length) return
    const first = els[0], last = els[els.length - 1]
    if (e.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) { e.preventDefault(); last.focus() }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-2 sm:items-center sm:p-4" onPointerDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div ref={panel} role="dialog" aria-modal="true" aria-labelledby="draw-search-title" tabIndex={-1} onKeyDown={onKeyDown}
        className="w-full max-w-md rounded-2xl border border-line bg-card p-4 shadow-xl outline-none">
        <div className="flex items-center justify-between gap-2">
          <h2 id="draw-search-title" className="font-bold text-ink">Draw a character</h2>
          <button onClick={onClose} aria-label="Close" className="grid h-11 w-11 place-items-center rounded-full border border-line hover:border-ink sm:h-9 sm:w-9">✕</button>
        </div>
        <p className="mt-1 text-sm text-muted">Draw a kanji or kana, one stroke at a time. Stroke order doesn't need to be perfect.</p>

        <div className="mx-auto mt-3 w-full max-w-[300px]">
          <DrawPad label="Drawing area" onStroke={(s) => setStrokes((x) => [...x, s])}>
            {strokes.map((s, i) => (
              <path key={i} d={toD(s)} className="stroke-ink" strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            ))}
          </DrawPad>
        </div>

        <div className="mt-2 flex items-center justify-center gap-2 text-sm">
          <button onClick={() => setStrokes((x) => x.slice(0, -1))} disabled={!strokes.length} className="min-h-11 rounded-full border border-line bg-card px-4 py-2 hover:border-ink disabled:opacity-50">↶ Undo</button>
          <button onClick={() => setStrokes([])} disabled={!strokes.length} className="min-h-11 rounded-full border border-line bg-card px-4 py-2 hover:border-ink disabled:opacity-50">Clear</button>
          <span className="text-muted">{strokes.length} stroke{strokes.length === 1 ? '' : 's'}</span>
        </div>

        <div className="mt-3 min-h-14" aria-live="polite">
          {!data ? <p className="text-sm text-muted">Loading stroke data…</p>
            : !strokes.length ? <p className="text-sm text-muted">Matches will appear here as you draw.</p>
            : (
              <ul className="grid grid-cols-5 gap-1.5" aria-label="Best matches">
                {candidates.map((c) => (
                  <li key={c}>
                    <button lang="ja" onClick={() => { play('tap'); onPick(c) }}
                      className="grid aspect-square w-full min-h-11 place-items-center rounded-xl border border-line bg-card font-display text-2xl font-bold text-ink hover:border-ink">
                      {c}
                    </button>
                  </li>
                ))}
              </ul>
            )}
        </div>
      </div>
    </div>
  )
}
