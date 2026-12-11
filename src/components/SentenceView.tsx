import { useEffect, useState } from 'react'
import { ROLES } from '../data/roles'
import { furigana } from '../lib/furigana'
import { soundOf } from '../lib/romaji'
import { analyze, type Analysis } from '../lib/sentence'
import { Speak } from './Speak'

/** A typed sentence, word by word: Japanese, sound, meaning and role. */
export function SentenceView({ input }: { input: string }) {
  const [res, setRes] = useState<{ input: string; a: Analysis } | null>(null)
  useEffect(() => {
    let live = true
    analyze(input).then((a) => { if (live) setRes({ input, a }) })
    return () => { live = false }
  }, [input])
  const a = res?.input === input ? res.a : null

  if (!a) return <p className="rounded-2xl border border-line bg-card p-6 text-muted">Reading your sentence…</p>

  return (
    <section className="rounded-2xl border border-line bg-card p-4 sm:p-6">
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-xs font-bold tracking-widest text-muted uppercase">Your sentence, word by word</h2>
        <Speak text={a.jp} size="sm" />
      </div>

      <p lang="ja" className="mt-3 font-display text-3xl leading-[2] font-extrabold sm:text-4xl">
        {a.words.map((w, i) => (
          <span key={i} className={`${ROLES[w.role].text} ${w.kind === 'particle' ? 'rounded-md bg-r-particle/12 px-0.5' : ''}`}>
            {furigana(w.jp, w.reading).map((p, j) => (p.rt ? <ruby key={j}>{p.text}<rt>{p.rt}</rt></ruby> : <span key={j}>{p.text}</span>))}
          </span>
        ))}
        <span className="text-r-mark">{a.jp.at(-1)}</span>
      </p>

      <ol className="mt-4 flex flex-wrap gap-2">
        {a.words.map((w, i) => {
          const r = ROLES[w.role]
          const color = r.text.split(' ')[0]
          const body = (
            <>
              <span lang="ja" className={`font-display text-xl font-extrabold ${color}`}>{w.jp}</span>
              <span className="text-xs font-medium text-ink">{soundOf(w.jp, w.reading, w.role === 'particle' ? 'particle' : undefined) || w.typed}</span>
              <span className="max-w-40 text-xs leading-snug text-muted">{w.gloss}</span>
              <span className={`mt-auto pt-1 text-[10px] font-bold tracking-wide uppercase ${color}`}>{w.kind === 'particle' ? 'particle' : r.label}</span>
              {w.baseJp && <span className="text-[11px] text-muted">from <span lang="ja" className="font-display text-ink">{w.baseJp}</span></span>}
            </>
          )
          return (
            <li key={i}>
              {w.kind === 'word' && w.entry ? (
                <a href={`#/word/${encodeURIComponent(w.entry.kana[0])}`} title="Look up this word"
                  className="flex h-full min-w-16 flex-col gap-0.5 rounded-xl border border-line px-3 py-2 hover:border-ink">{body}</a>
              ) : (
                <div className={`flex h-full min-w-16 flex-col gap-0.5 rounded-xl border px-3 py-2 ${w.kind === 'unknown' ? 'border-dashed border-line' : 'border-line'}`}>{body}</div>
              )}
            </li>
          )
        })}
      </ol>

      {a.notes.length > 0 && (
        <ul className="mt-4 space-y-1 rounded-xl bg-faint px-3 py-2 text-sm">
          {a.notes.map((n) => <li key={n}>{n}</li>)}
        </ul>
      )}
      <p className="mt-3 text-xs text-muted">
        Built word by word from the dictionary, so check the meaning against a full translation. Tap a word to look it up.
      </p>
    </section>
  )
}
