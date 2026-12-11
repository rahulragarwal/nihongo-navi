import { useEffect, useState } from 'react'
import { Card } from '../practice/ui'
import { play } from '../../lib/sfx'
import { LAST_SET, SETS, bestScores, kanaSections, setChars, type SetKey } from './sets'
import { WritePractice } from './WritePractice'

/** #/write: pick a set and a character. #/write/<char>: practice writing it. */
export function Write({ arg }: { arg: string }) {
  const char = [...arg.trim()][0] ?? ''
  if (char) return <WritePractice key={char} char={char} />
  return <Picker />
}

function Picker() {
  const [set, setSet] = useState<SetKey>(() => (sessionStorage.getItem(LAST_SET) as SetKey | null) ?? 'hiragana')
  const [chars, setChars_] = useState<string[] | null>(null)
  const [best] = useState(bestScores)
  const kana = set === 'hiragana' || set === 'katakana' ? kanaSections(set) : null

  const cell = (c: string) => (
    <a href={`#/write/${encodeURIComponent(c)}`} lang="ja" title={best[c] !== undefined ? `Best: ${best[c]}%` : undefined}
      onClick={() => play('tap')}
      className="relative grid aspect-square min-h-11 place-items-center rounded-xl border border-line bg-card font-display text-2xl font-bold text-ink hover:border-ink">
      {c}
      {best[c] !== undefined && (
        <span aria-label={`best ${best[c]}%`} className={`absolute top-1 right-1 h-1.5 w-1.5 rounded-full ${best[c] >= 80 ? 'bg-r-action' : 'bg-r-object'}`} />
      )}
    </a>
  )

  useEffect(() => {
    let live = true
    sessionStorage.setItem(LAST_SET, set)
    setChars(set).then((c) => { if (live) setChars_(c) })
    return () => { live = false }
  }, [set])

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-ink">Writing practice <span lang="ja" className="text-lg text-muted">書く練習</span></h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          Pick a character, then draw it stroke by stroke with your finger, pen or mouse. Each stroke is checked as you go:
          the right order, the right direction, the right place.
        </p>
      </div>
      <div role="tablist" aria-label="Character set" className="flex flex-wrap gap-2">
        {SETS.map((s) => (
          <button key={s.key} role="tab" aria-selected={set === s.key}
            onClick={() => { play('tap'); setChars_(null); setSet(s.key) }}
            className={set === s.key ? 'min-h-11 rounded-full bg-ink px-4 py-2 text-card' : 'min-h-11 rounded-full border border-line bg-card px-4 py-2 hover:border-ink'}>
            {s.title} <span lang="ja" className="text-sm opacity-70">{s.jp}</span>
          </button>
        ))}
      </div>
      <Card>
        {kana ? (
          // Kana as a gojūon chart: rows of 5, gaps where a sound doesn't exist.
          <div className="max-w-md space-y-5">
            {kana.map((sec) => (
              <section key={sec.title}>
                <h3 className="mb-2 text-xs font-bold tracking-widest text-muted uppercase">{sec.title}</h3>
                <div className="space-y-1.5">
                  {sec.rows.map((row, ri) => (
                    <ul key={ri} className="grid grid-cols-5 gap-1.5">
                      {row.map((c, ci) => <li key={ci} aria-hidden={c ? undefined : true}>{c && cell(c)}</li>)}
                    </ul>
                  ))}
                </div>
              </section>
            ))}
          </div>
        ) : !chars ? <p className="text-sm text-muted">Loading…</p> : (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(3.25rem,1fr))] gap-1.5">
            {chars.map((c) => <li key={c}>{cell(c)}</li>)}
          </ul>
        )}
      </Card>
      <p className="text-xs text-muted">A dot marks characters you've written before (green: 80% or better). Stroke data: KanjiVG, CC BY-SA 3.0.</p>
    </div>
  )
}

