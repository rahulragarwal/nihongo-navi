import { useState } from 'react'
import type { Entry } from '../data/samples'
import { splitMora, type Conversion } from '../lib/romaji'
import { Speak } from './Speak'
import { SaveWord } from './mywords/SaveWord'
import { PitchGraph } from './learn/MoreTopics'
import { UsageMeter } from './UsageMeter'

function Copy({ text }: { text: string }) {
  const [done, setDone] = useState(false)
  return (
    <button
      onClick={async () => { try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1200) } catch { /* blocked */ } }}
      className="text-xs text-muted hover:text-ink">{done ? 'Copied' : 'Copy'}</button>
  )
}

function Script({ label, text, note }: { label: string; text: string | null; note?: string }) {
  return (
    <div className="min-w-0">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold tracking-widest text-muted uppercase">{label}</span>
        {text && <Copy text={text} />}
      </div>
      {text
        ? <p lang="ja" className={`mt-1 font-display font-extrabold break-all ${sizeFor(text)}`}>{text}</p>
        : <p className="mt-2 text-sm text-muted">{note}</p>}
      {text && note && <p className="mt-1 text-xs text-muted">{note}</p>}
    </div>
  )
}

type Props = {
  conv: Conversion
  entry?: Entry
  /** Hand-written preview entry (shows a "sample" badge). */
  sample?: boolean
  status?: 'loading' | 'none'
  /** Pitch accent number and the reading it applies to. */
  accent?: number
  reading?: string
}

export function Result({ conv, entry, sample, status, accent, reading }: Props) {
  const [showSounds, setShowSounds] = useState(false)
  const units = splitMora(conv.hiragana.replace(/\s+/g, ''))
  const tricky = [...new Map(units.filter((u) => u.note).map((u) => [u.note, u])).values()]

  return (
    <section className="rounded-2xl border border-line bg-card p-4 sm:p-6">
      {conv.incomplete && (
        <p className="mb-4 rounded-lg bg-faint px-3 py-2 text-sm text-muted">
          Some letters aren't a full sound yet; keep typing. For ん before a vowel, type <b className="text-ink">n'</b> (kin'en → きんえん).
        </p>
      )}

      <div className="grid grid-cols-2 gap-x-6 gap-y-5 md:grid-cols-3">
        <Script label="Hiragana" text={conv.hiragana} />
        <Script label="Katakana" text={conv.katakana} />
        <div className="col-span-2 md:col-span-1">
          <Script label="Kanji"
            text={entry ? entry.kanji : null}
            note={entry ? entry.kanjiNote : status === 'loading' ? 'Looking up…' : conv.incomplete ? 'Keep typing…' : 'No dictionary match'} />
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-1 border-t border-line pt-4">
        {entry && <p className="text-xl font-bold">{entry.meaning}</p>}
        {entry && <p className="text-sm text-muted">{entry.pos}</p>}
        {entry && sample && <span title="Hand-picked example with hand-written sentences" className="rounded-full border border-line px-2 text-[11px] text-muted">sample</span>}
        <p className="text-sm text-muted">romaji <b className="text-ink">{conv.romaji}</b></p>
        <Speak text={entry?.kanji ?? conv.hiragana} size="sm" />
        {entry && <SaveWord jp={entry.kanji ?? entry.key} reading={entry.key} en={entry.meaning} />}
        {entry?.kanji && /[一-龯]/.test(entry.kanji) && (
          <a href={`#/write/${encodeURIComponent(entry.kanji.match(/[一-龯]/)![0])}`} className="text-sm underline underline-offset-4">✎ Write it</a>
        )}
        {entry && /verb|adjective/.test(entry.pos) && (
          <a href={`#/learn/conjugation/${encodeURIComponent(entry.kanji ?? conv.hiragana)}`} className="text-sm underline underline-offset-4">All forms →</a>
        )}
        <button onClick={() => setShowSounds(!showSounds)} aria-expanded={showSounds}
          className="ml-auto text-sm text-muted underline underline-offset-4 hover:text-ink">
          {showSounds ? 'Hide' : 'Show'} sounds
        </button>
      </div>

      {accent !== undefined && reading && (
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line pt-4">
          <span className="text-xs font-bold tracking-widest text-muted uppercase">Pitch</span>
          <PitchGraph kana={reading} accent={accent} />
          <a href="#/learn/pitch" className="text-sm text-muted underline underline-offset-4 hover:text-ink">What is pitch accent?</a>
        </div>
      )}

      {entry && <div className="mt-5 border-t border-line pt-4"><UsageMeter entry={entry} /></div>}

      {showSounds && (
        <div className="mt-3">
          <ol className="flex flex-wrap gap-1.5">
            {units.map((u, i) => (
              <li key={i} title={u.note}
                className={`flex min-w-11 flex-col items-center rounded-lg border px-2 py-1 ${u.note ? 'border-ink/40' : 'border-line'}`}>
                <span lang="ja" className="font-display text-xl font-extrabold">{u.kana}</span>
                <span className="text-[11px] text-muted">{u.romaji}</span>
              </li>
            ))}
          </ol>
          {tricky.length > 0 && (
            <ul className="mt-2 space-y-0.5 text-sm text-muted">
              {tricky.map((u) => <li key={u.note}><b lang="ja" className="font-display text-ink">{u.kana}</b> {u.note}</li>)}
            </ul>
          )}
        </div>
      )}
    </section>
  )
}

/** Shrink long words so they stay on one line on phones. */
function sizeFor(text: string) {
  const n = [...text].length
  if (n <= 4) return 'text-4xl sm:text-5xl'
  if (n <= 6) return 'text-3xl sm:text-5xl'
  if (n <= 9) return 'text-2xl sm:text-4xl'
  return 'text-xl sm:text-3xl'
}
