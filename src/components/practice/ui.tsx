import { useState, type ReactNode } from 'react'
import { furigana } from '../../lib/furigana'
import type { ChoiceState } from '../../data/practice'
import { award, type Outcome, payRoundBonus, type RoundBonus } from '../../lib/progress'
import { play } from '../../lib/sfx'
import { canSpeak } from '../../lib/speech'
import { convert } from '../../lib/romaji'
import { RoundSummary, XpTag } from '../today/Xp'

export const Card = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <div className={`rounded-2xl border border-line bg-card p-4 sm:p-5 ${className}`}>{children}</div>
)

/** Kanji with readings on top (only over the kanji). */
export function Ruby({ jp, reading, show = true }: { jp: string; reading?: string; show?: boolean }) {
  if (!reading || !show) return <>{jp}</>
  return <>{furigana(jp, reading).map((p, i) => (p.rt ? <ruby key={i}>{p.text}<rt className="text-[0.5em] font-normal text-muted">{p.rt}</rt></ruby> : <span key={i}>{p.text}</span>))}</>
}

const CHOICE: Record<ChoiceState, string> = {
  idle: 'border-line bg-card hover:border-ink',
  right: 'border-r-action bg-r-action/10 text-r-action font-bold',
  wrong: 'border-r-particle bg-r-particle/10 text-r-particle',
  dim: 'border-line bg-card text-muted opacity-70',
}

/** A multiple-choice option. After answering: right = green, the learner's wrong pick = pink, others dimmed. */
export function Choice({ state, onClick, disabled, className = '', children }: {
  state: ChoiceState; onClick: () => void; disabled?: boolean; className?: string; children: ReactNode
}) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className={`rounded-xl border px-3 py-2.5 text-left transition-colors ${CHOICE[state]} ${className}`}>
      {children}
    </button>
  )
}

export function Verdict({ ok, children }: { ok: boolean; children?: ReactNode }) {
  return (
    <div className={`mt-3 rounded-xl border p-3 text-sm ${ok ? 'border-r-action bg-r-action/10' : 'border-r-particle bg-r-particle/10'}`}>
      <p className={`font-bold ${ok ? 'text-r-action' : 'text-r-particle'}`}>{ok ? '✓ Correct' : '✗ Not quite'}</p>
      {children && <div className="mt-1 text-ink">{children}</div>}
    </div>
  )
}

type Result = { label: string; ok: boolean; xp: number }

/** How an answer was reached: 'reveal' = the learner pressed "Show answer" (no XP). */
export type AnswerFn = (correct: boolean, how?: 'reveal') => void

/**
 * One round of questions: progress, score, a Next button after each answer, and a summary.
 * The item component calls `answer(correct)` once when the learner has answered (`answer(false, 'reveal')` for
 * "Show answer"). XP is paid by outcome, with bonuses at the end; `lesson` adds a "Review the lesson" link to misses.
 */
export function Round<T>({ make, kind = 'practice', label, render, lesson }: {
  make: () => T[]
  kind?: string
  label: (item: T) => string
  render: (item: T, answer: AnswerFn, answered: boolean) => ReactNode
  lesson?: { href: string; label: string }
}) {
  const [deck, setDeck] = useState(make)
  const [i, setI] = useState(0)
  const [results, setResults] = useState<Result[]>([])
  const answered = results.length > i
  const score = results.filter((r) => r.ok).length
  const [roundBonus, setRoundBonus] = useState<RoundBonus | null>(null)
  const answer: AnswerFn = (ok, how) => {
    if (answered) return
    const outcome: Outcome = ok ? 'right' : how === 'reveal' ? 'reveal' : 'wrong'
    const xp = award(kind, outcome)
    play(ok ? 'correct' : 'wrong')
    const next = [...results, { label: label(deck[i]), ok, xp }]
    // Last question: pay the round bonuses now, so leaving the summary can't pay twice.
    if (i + 1 === deck.length) { window.setTimeout(() => play('level'), 450); setRoundBonus(payRoundBonus(next.filter((r) => r.ok).length, deck.length)) }
    setResults(next)
  }
  const restart = () => { setDeck(make()); setI(0); setResults([]); setRoundBonus(null) }

  if (i >= deck.length) {
    const missed = results.filter((r) => !r.ok)
    const pct = score / deck.length
    return (
      <Card>
        <p className="text-xs font-bold tracking-widest text-muted uppercase">Round complete</p>
        <p className="mt-1 text-3xl font-bold">{score} / {deck.length}</p>
        <p className="mt-1 text-muted">{pct === 1 ? 'Perfect round. 完璧！' : pct >= 0.7 ? 'Nice work. よくできました！' : 'Every mistake is one you won\'t make next time. がんばって！'}</p>
        {missed.length > 0 && (
          <>
            <p className="mt-4 text-xs font-bold tracking-widest text-muted uppercase">To look at again</p>
            <ul className="mt-1 space-y-1 text-sm">{missed.map((m, n) => <li key={n} lang="ja" className="font-display font-bold">{m.label}</li>)}</ul>
            {lesson && <a href={lesson.href} className="mt-2 inline-block text-sm underline hover:text-ink">{lesson.label}</a>}
          </>
        )}
        <RoundSummary xp={results.reduce((n, r) => n + r.xp, 0)}
          extra={[{ label: 'Round finished', xp: roundBonus?.finish ?? 0 }, { label: 'Perfect round', xp: roundBonus?.perfect ?? 0 }]} />
        <div className="mt-5 flex flex-wrap gap-2">
          <button onClick={restart} className="rounded-full bg-ink px-4 py-2 text-card">New round</button>
          <a href="#/practice" className="rounded-full border border-line px-4 py-2 hover:border-ink">All practice</a>
        </div>
      </Card>
    )
  }

  return (
    <div>
      <div className="mb-2 flex items-center gap-3 text-sm text-muted">
        <span>Question {i + 1} of {deck.length}</span>
        <span className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-faint" aria-hidden>
          <span className="block h-full rounded-full bg-ink" style={{ width: `${((i + (answered ? 1 : 0)) / deck.length) * 100}%` }} />
        </span>
        <span>Score <b className="text-ink">{score}</b></span>
      </div>
      <Card>
        <div key={i}>{render(deck[i], answer, answered)}</div>
        {answered && (
          <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
            {!results[i].ok && lesson && <a href={lesson.href} className="mr-auto text-sm text-muted underline hover:text-ink">{lesson.label}</a>}
            <XpTag xp={results[i].xp} />
            <button autoFocus onClick={() => setI(i + 1)} className="rounded-full bg-ink px-5 py-2 text-card">{i + 1 < deck.length ? 'Next →' : 'See results'}</button>
          </div>
        )}
      </Card>
    </div>
  )
}

export function NoVoiceNote({ extra }: { extra?: string }) {
  return (
    <div className="mb-3 rounded-2xl border border-line bg-faint p-4 text-sm">
      <p className="font-bold">No Japanese voice found in this browser</p>
      <p className="mt-1 text-muted">
        {canSpeak ? 'Your device has text-to-speech but no Japanese voice installed, so playback may be silent or sound wrong.' : 'This browser can\'t play speech.'}
        {extra ? ` ${extra}` : ''} To add a voice, install Japanese in your device's language or speech settings (on phones: Text-to-speech settings), then reload.
      </p>
      <button type="button" onClick={() => window.dispatchEvent(new Event('nn:speech-help'))} className="mt-2 min-h-11 rounded-full border border-line bg-card px-4 py-1 hover:border-ink">Show me how</button>
    </div>
  )
}

/** A row of pill toggles. */
export function Pills<K extends string>({ options, value, onChange, label }: {
  options: { key: K; label: ReactNode }[]; value: K | K[]; onChange: (k: K) => void; label?: string
}) {
  const on = (k: K) => (Array.isArray(value) ? value.includes(k) : value === k)
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button key={o.key} type="button" aria-pressed={on(o.key)} onClick={() => { onChange(o.key) }}
          className={`min-h-11 rounded-full px-3.5 py-1.5 text-sm sm:min-h-0 ${on(o.key) ? 'bg-ink text-card' : 'border border-line bg-card text-muted hover:text-ink'}`}>{o.label}</button>
      ))}
    </div>
  )
}

/** Text box that accepts romaji or kana and previews the kana underneath. */
export function KanaInput({ value, onChange, onSubmit, disabled, placeholder = 'Type romaji or kana', label, preview = true }: {
  value: string; onChange: (s: string) => void; onSubmit: () => void; disabled?: boolean; placeholder?: string; label: string; preview?: boolean
}) {
  const conv = convert(value)
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit() }}>
      <input value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled} autoFocus
        autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false} aria-label={label} placeholder={placeholder}
        className="w-full rounded-xl border border-line bg-paper px-3 py-2.5 text-lg outline-none focus:border-ink disabled:opacity-70" />
      {preview && (
        <p lang="ja" className="mt-1 min-h-8 font-display text-2xl font-extrabold break-all" aria-live="polite">
          {conv && !conv.hasKanji ? conv.hiragana : conv?.hasKanji ? conv.input : <span className="text-base font-normal text-muted" lang="en">Kana appears here as you type.</span>}
        </p>
      )}
    </form>
  )
}
