import { useEffect, useMemo, useState } from 'react'
import { ROLES } from '../data/roles'
import { furigana } from '../lib/furigana'
import { soundOf } from '../lib/romaji'
import { analyze, type Analysis } from '../lib/sentence'
import { useSettings } from '../lib/settings'
import { variantsOf } from '../lib/variants'
import { SentenceCard, type Mode } from './SentenceCard'
import { Speak } from './Speak'

type Tab = 'words' | 'drop' | 'spoken' | 'ways'
const TABS: { key: Tab; label: string; hint: string }[] = [
  { key: 'words', label: 'Word by word', hint: 'Each word with its sound, meaning and job in the sentence' },
  { key: 'drop', label: 'What can go', hint: 'Parts you can leave out or shorten when speaking' },
  { key: 'spoken', label: 'Spoken', hint: 'How people actually say it casually' },
  { key: 'ways', label: 'Ways to say it', hint: 'The same sentence from most respectful to most casual' },
]

/** A typed sentence: word by word, what can be dropped, and other ways to say it. */
export function SentenceView({ input }: { input: string }) {
  const [res, setRes] = useState<{ input: string; a: Analysis } | null>(null)
  const [tab, setTab] = useState<Tab>('words')
  const [settings] = useSettings()
  useEffect(() => {
    let live = true
    analyze(input).then((a) => { if (live) setRes({ input, a }) })
    return () => { live = false }
  }, [input])
  const a = res?.input === input ? res.a : null
  const v = useMemo(() => (a ? variantsOf(a) : null), [a])

  if (!a || !v) return <p className="rounded-2xl border border-line bg-card p-6 text-muted">Reading your sentence…</p>

  const shorts = a.words.filter((w) => w.short)

  return (
    <>
      <section className="rounded-2xl border border-line bg-card p-4 sm:p-6">
        <div className="flex items-start justify-between gap-2">
          <h2 className="text-xs font-bold tracking-widest text-muted uppercase">Your sentence</h2>
          <Speak text={a.jp} size="sm" />
        </div>
        <p lang="ja" className="mt-3 font-display text-3xl leading-[2] font-extrabold sm:text-4xl">
          {a.words.map((w, i) => (
            <span key={i} className={`${ROLES[w.role].text}`}>
              {furigana(w.jp, w.reading).map((p, j) => (p.rt ? <ruby key={j}>{p.text}<rt>{p.rt}</rt></ruby> : <span key={j}>{p.text}</span>))}
            </span>
          ))}
          <span className="text-r-mark">{a.jp.at(-1)}</span>
        </p>
        {a.notes.length > 0 && (
          <ul className="mt-3 space-y-1 rounded-xl bg-faint px-3 py-2 text-sm">
            {a.notes.map((n) => <li key={n}>{n}</li>)}
          </ul>
        )}
      </section>

      <section>
        <div role="tablist" aria-label="Sentence view" className="flex flex-wrap rounded-2xl border border-line bg-card p-0.5 sm:inline-flex sm:flex-nowrap sm:rounded-full">
          {TABS.map((t) => (
            <button key={t.key} role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)}
              className={`shrink-0 rounded-full px-3 py-1 text-sm whitespace-nowrap transition ${tab === t.key ? 'bg-ink text-card' : 'text-muted hover:text-ink'}`}>
              {t.label}
            </button>
          ))}
        </div>
        <p className="mt-1 text-sm text-muted">{TABS.find((t) => t.key === tab)!.hint}.</p>

        <div className="mt-3">
          {tab === 'words' ? (
            <ol className="flex flex-wrap gap-2">
              {a.words.map((w, i) => {
                const r = ROLES[w.role]
                const color = r.text.split(' ')[0]
                const body = (
                  <>
                    <span lang="ja" className={`font-display text-xl font-extrabold ${color}`}>{w.jp}</span>
                    <span className="text-xs font-medium text-ink">{soundOf(w.jp, w.reading, w.role === 'particle' ? 'particle' : undefined) || w.typed}</span>
                    <span className="max-w-40 text-xs leading-snug text-muted">{w.gloss}</span>
                    {w.short && <span className="max-w-56 text-xs leading-snug">short for <b lang="ja" className="font-display">{w.short.full}</b></span>}
                    {w.forms && <span lang="ja" className="max-w-56 border-t border-line pt-1 text-xs leading-snug text-muted">{w.forms}</span>}
                    <span className={`mt-auto pt-1 text-[10px] font-bold tracking-wide uppercase ${color}`}>{w.kind === 'particle' ? 'particle' : r.label}</span>
                  </>
                )
                const box = 'flex h-full min-w-16 flex-col gap-0.5 rounded-xl border bg-card px-3 py-2'
                return (
                  <li key={i}>
                    {w.kind === 'word' && w.entry ? (
                      <a href={`#/word/${encodeURIComponent(w.entry.kana[0])}`} title="Look up this word" className={`${box} border-line hover:border-ink`}>{body}</a>
                    ) : (
                      <div className={`${box} ${w.kind === 'unknown' ? 'border-dashed border-line' : 'border-line'}`}>{body}</div>
                    )}
                  </li>
                )
              })}
            </ol>
          ) : (
            <SentenceCard s={v.sentence} mode={tab as Mode} readings romaji={settings.romaji} meanings={settings.meanings} ways={v.ways} />
          )}
        </div>
      </section>

      {shorts.length > 0 && (
        <section className="rounded-2xl border border-line bg-card p-4 sm:p-5">
          <h3 className="text-xs font-bold tracking-widest text-muted uppercase">Short forms in this sentence</h3>
          <p className="mt-1 text-sm text-muted">Casual Japanese clips long words and phrases; the full form is the formal or written one.</p>
          <ul className="mt-3 space-y-2">
            {shorts.map((w, i) => (
              <li key={i} className="grid gap-x-4 gap-y-0.5 sm:grid-cols-[minmax(0,16rem)_1fr] sm:items-baseline">
                <span lang="ja" className="font-display text-lg font-extrabold">{w.jp} <span className="text-muted">←</span> {w.short!.full}</span>
                <span className="text-sm text-muted">{w.short!.note}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="text-xs text-muted">
        Built word by word from the dictionary and simple rules, so treat the other versions as a guide and check them against a full translation.
      </p>
    </>
  )
}
