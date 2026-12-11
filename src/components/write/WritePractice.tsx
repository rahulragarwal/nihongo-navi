import { useEffect, useState } from 'react'
import { Card } from '../practice/ui'
import { Speak } from '../Speak'
import { play } from '../../lib/sfx'
import { getRaw, setRaw } from '../../lib/storage'
import { speak } from '../../lib/speech'
import { award } from '../../lib/progress'
import { XpTag } from '../today/Xp'
import { checkStroke, pathPoints, strokesFor, toD, type Pt, type StrokeCheck } from '../../lib/strokes'
import { DrawPad } from './DrawPad'
import { LAST_SET, charInfo, saveScore, setChars, setOf, type CharInfo } from './sets'

type Mode = 'trace' | 'memory'
type Done = { pts: Pt[]; firstTry: boolean; auto: boolean }

const MODE_KEY = 'nihongo-navi:write-mode'
const MISSES_BEFORE_HELP = 3

const reduceMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

const TIPS: Record<NonNullable<StrokeCheck['reason']>, string> = {
  direction: 'Other way round: strokes usually go top → bottom and left → right.',
  start: 'Start nearer the right spot. Watch where the blue stroke begins.',
  shape: 'Not quite that stroke. Watch the blue one, then try again.',
}

/** A KanjiVG stroke drawn on, or shown at once when motion is reduced. */
function Animated({ d, className }: { d: string; className: string }) {
  const still = reduceMotion()
  return (
    <path d={d} className={className} strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round"
      pathLength={1} strokeDasharray={1} strokeDashoffset={still ? 0 : 1}>
      {!still && <animate attributeName="stroke-dashoffset" values="1;0" dur="0.7s" fill="freeze" />}
    </path>
  )
}

export function WritePractice({ char }: { char: string }) {
  const [paths, setPaths] = useState<string[] | null | undefined>(undefined) // undefined = loading
  const [info, setInfo] = useState<CharInfo | null>(null)
  const [nav, setNav] = useState<{ prev?: string; next?: string; pos: string }>({ pos: '' })
  const [mode, setModeState] = useState<Mode>(() => (getRaw(MODE_KEY) as Mode | null) ?? 'trace')

  const [done, setDone] = useState<Done[]>([])
  const [xp, setXp] = useState<number | null>(null)
  const [misses, setMisses] = useState(0) // on the current stroke
  const [wrong, setWrong] = useState<Pt[] | null>(null) // last wrong attempt, shown in red
  const [show, setShow] = useState<{ i: number; key: number } | null>(null) // stroke being demonstrated
  const [msg, setMsg] = useState('')
  const [hinted, setHinted] = useState(false) // hint used on the current stroke

  useEffect(() => {
    let live = true
    void (async () => {
      const [p, i, set] = await Promise.all([strokesFor(char), charInfo(char), setOf(char)])
      if (!live) return
      setPaths(p)
      setInfo(i)
      if (set) {
        sessionStorage.setItem(LAST_SET, set)
        const list = await setChars(set)
        const at = list.indexOf(char)
        if (live) setNav({ prev: list[at - 1], next: list[at + 1], pos: `${at + 1} of ${list.length}` })
      }
    })()
    return () => { live = false }
  }, [char])

  const total = paths?.length ?? 0
  const idx = done.length
  const finished = total > 0 && idx >= total
  const score = done.filter((d) => d.firstTry).length
  const pct = total ? Math.round((score / total) * 100) : 0

  const reset = () => { setXp(null); setDone([]); setMisses(0); setWrong(null); setShow(null); setMsg(''); setHinted(false) }
  const setMode = (m: Mode) => { setRaw(MODE_KEY, m); setModeState(m); reset() }

  const accept = (d: Done) => {
    const next = [...done, d]
    setDone(next); setMisses(0); setHinted(false); setWrong(null); setShow(null)
    if (next.length === total) {
      const right = next.filter((x) => x.firstTry).length
      const p = Math.round((right / total) * 100)
      play('level')
      // Paid by how well it went: mostly first-try strokes = full, some = small, all drawn for you = nothing.
      setXp(award('write', p >= 70 ? 'right' : right > 0 ? 'wrong' : 'reveal'))
      saveScore(char, p)
      if (info) speak(info.say)
      setMsg(p === 100 ? 'Perfect! 完璧！' : p >= 70 ? 'Nice work! よくできました！' : 'Done! Try it once more to make it stick.')
    } else {
      setMsg(`Stroke ${next.length + 1} of ${total}`)
    }
  }

  const onStroke = (pts: Pt[]) => {
    if (!paths || finished) return
    const res = checkStroke(pts, paths[idx], paths.slice(idx + 1))
    if (res.ok) {
      play('correct')
      accept({ pts, firstTry: misses === 0 && !hinted, auto: false })
      return
    }
    play('wrong')
    const m = misses + 1
    setMisses(m)
    if (m >= MISSES_BEFORE_HELP) {
      // Fill it in after a few tries so nobody gets stuck.
      accept({ pts: pathPoints(paths[idx]), firstTry: false, auto: true })
      if (idx + 1 < total) setMsg(`I've drawn that one for you. Stroke ${idx + 2} of ${total}`)
      return
    }
    setWrong(pts)
    setShow({ i: idx, key: Date.now() })
    setMsg(TIPS[res.reason ?? 'shape'])
  }

  const hint = () => {
    if (!paths || finished) return
    play('tap')
    setHinted(true)
    setWrong(null)
    setShow({ i: idx, key: Date.now() })
    setMsg(`Watch stroke ${idx + 1}, then draw it.`)
  }
  const undo = () => {
    if (!idx) return
    setDone(done.slice(0, -1)); setMisses(0); setHinted(false); setWrong(null); setShow(null)
    setMsg(`Stroke ${idx} of ${total}`)
  }

  const go = (c?: string) => c && (window.location.hash = `#/write/${encodeURIComponent(c)}`)
  const hideChar = mode === 'memory' && !finished

  if (paths === null) {
    return (
      <Card>
        <p>We don't have stroke data for <span lang="ja" className="font-display text-xl font-bold">{char}</span> yet.</p>
        <a href="#/write" className="mt-3 inline-block rounded-full border border-line bg-card px-4 py-2 hover:border-ink">← All characters</a>
      </Card>
    )
  }

  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <a href="#/write" className="inline-flex min-h-11 items-center rounded-full border border-line bg-card px-4 py-2 text-sm hover:border-ink">← All characters</a>
        <div role="radiogroup" aria-label="Mode" className="inline-flex rounded-full border border-line bg-card p-1 text-sm">
          {(['trace', 'memory'] as const).map((m) => (
            <button key={m} role="radio" aria-checked={mode === m} onClick={() => { play('tap'); setMode(m) }}
              className={`min-h-9 rounded-full px-3 ${mode === m ? 'bg-ink text-card' : 'hover:bg-faint'}`}>
              {m === 'trace' ? 'Trace' : 'From memory'}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-[minmax(0,360px)_1fr] md:items-start">
        {/* Drawing area */}
        <div className="mx-auto w-full max-w-[360px]">
          <DrawPad onStroke={onStroke} disabled={!paths || finished} label={`Writing area for ${hideChar ? 'the character' : char}`}>
            {paths && mode === 'trace' && paths.map((d, i) => (
              <path key={i} d={d} className="stroke-line" strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            ))}
            {/* Where the next stroke starts (trace mode) */}
            {paths && mode === 'trace' && !finished && (() => {
              const p = pathPoints(paths[idx])[0]
              return p ? <circle cx={p.x} cy={p.y} r={2.6} className="fill-r-topic" opacity={0.6} /> : null
            })()}
            {done.map((d, i) => (
              <path key={i} d={d.auto ? paths![i] : toD(d.pts)} strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round"
                className={d.auto ? 'stroke-muted' : 'stroke-r-action'} />
            ))}
            {wrong && <path d={toD(wrong)} className="stroke-r-particle" strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={0.75} />}
            {show && paths && <Animated key={show.key} d={paths[show.i]} className="stroke-r-topic" />}
          </DrawPad>
          <div className="mt-2 flex flex-wrap justify-center gap-2 text-sm">
            <button onClick={hint} disabled={finished || !paths} className="min-h-11 rounded-full border border-line bg-card px-4 py-2 hover:border-ink disabled:opacity-50">💡 Hint</button>
            <button onClick={undo} disabled={!idx} className="min-h-11 rounded-full border border-line bg-card px-4 py-2 hover:border-ink disabled:opacity-50">↶ Undo</button>
            <button onClick={() => { play('tap'); reset() }} disabled={!idx && !wrong} className="min-h-11 rounded-full border border-line bg-card px-4 py-2 hover:border-ink disabled:opacity-50">Clear</button>
          </div>
        </div>

        {/* Character info, status and score */}
        <div className="space-y-3">
          <Card>
            <div className="flex items-start gap-4">
              <span lang="ja" aria-hidden={hideChar} className="grid h-20 w-20 shrink-0 place-items-center rounded-xl border border-line bg-paper font-display text-5xl font-bold text-ink">
                {hideChar ? '?' : char}
              </span>
              <div className="min-w-0 flex-1">
                {info && (
                  <>
                    <p className="text-xs font-bold tracking-widest text-muted uppercase">{info.kind}{total ? ` · ${total} stroke${total > 1 ? 's' : ''}` : ''}</p>
                    <p className="mt-0.5 text-lg font-bold text-ink">{info.kind === 'kanji' ? info.meaning : `“${info.meaning}”`}</p>
                    {info.kind === 'kanji' && (
                      <p lang="ja" className="mt-0.5 text-sm text-muted">
                        {info.kun.length > 0 && <span>kun: <span className="text-ink">{info.kun.join('、')}</span></span>}
                        {info.kun.length > 0 && info.on.length > 0 && ' · '}
                        {info.on.length > 0 && <span>on: <span className="text-ink">{info.on.join('、')}</span></span>}
                      </p>
                    )}
                    <div className="mt-2 flex flex-wrap items-center gap-2"><Speak text={info.say} />
                      {info.kind === 'kanji' && !hideChar && <a href={`#/kanji/${encodeURIComponent(char)}`} className="text-sm text-muted underline underline-offset-2 hover:text-ink">Kanji details</a>}
                    </div>
                  </>
                )}
              </div>
            </div>
            {mode === 'memory' && !finished && info && (
              <p className="mt-3 text-sm text-muted">Write the {info.kind} for <b className="text-ink">{info.meaning}</b> from memory. Use 💡 Hint if you get stuck.</p>
            )}
          </Card>

          {!finished ? (
            <p aria-live="polite" className="min-h-6 text-sm text-ink">
              {paths === undefined ? 'Loading…' : msg || `Stroke 1 of ${total}. ${mode === 'trace' ? 'Start at the blue dot.' : ''}`}
            </p>
          ) : (
            <Card>
              <p className="text-xs font-bold tracking-widest text-muted uppercase">Finished</p>
              <p className="mt-1 text-3xl font-bold">{score} / {total} <span className="text-base font-normal text-muted">strokes right first time ({pct}%)</span></p>
              <p aria-live="polite" className="mt-1 text-muted">{msg} {finished && <XpTag xp={xp} />}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button onClick={() => { play('tap'); reset() }} className="min-h-11 rounded-full border border-line bg-card px-4 py-2 hover:border-ink">Again</button>
                {nav.next && <button autoFocus onClick={() => go(nav.next)} className="min-h-11 rounded-full bg-ink px-4 py-2 text-card">Next: <span lang="ja">{nav.next}</span> →</button>}
              </div>
            </Card>
          )}

          <div className="flex items-center justify-between gap-2 text-sm">
            <button onClick={() => go(nav.prev)} disabled={!nav.prev} className="min-h-11 rounded-full border border-line bg-card px-4 py-2 hover:border-ink disabled:opacity-40">
              ← <span lang="ja">{nav.prev ?? ''}</span>
            </button>
            <span className="text-muted">{nav.pos}</span>
            <button onClick={() => go(nav.next)} disabled={!nav.next} className="min-h-11 rounded-full border border-line bg-card px-4 py-2 hover:border-ink disabled:opacity-40">
              <span lang="ja">{nav.next ?? ''}</span> →
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
