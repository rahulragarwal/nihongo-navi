import { useState, type ReactNode } from 'react'
import { furigana } from '../../lib/furigana'
import type { ChoiceState } from '../../data/practice'
import { recordActivity } from '../../lib/progress'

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

type Result = { label: string; ok: boolean }

/**
 * One round of questions: progress, score, a Next button after each answer, and a summary.
 * The item component calls `answer(correct)` once when the learner has answered.
 */
export function Round<T>({ make, kind = 'practice', label, render }: {
  make: () => T[]
  kind?: 'practice' | 'listen'
  label: (item: T) => string
  render: (item: T, answer: (correct: boolean) => void, answered: boolean) => ReactNode
}) {
  const [deck, setDeck] = useState(make)
  const [i, setI] = useState(0)
  const [results, setResults] = useState<Result[]>([])
  const answered = results.length > i
  const score = results.filter((r) => r.ok).length
  const answer = (ok: boolean) => {
    if (answered) return
    recordActivity(kind)
    setResults((r) => [...r, { label: label(deck[i]), ok }])
  }
  const restart = () => { setDeck(make()); setI(0); setResults([]) }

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
          </>
        )}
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
          <div className="mt-4 flex justify-end">
            <button autoFocus onClick={() => setI(i + 1)} className="rounded-full bg-ink px-5 py-2 text-card">{i + 1 < deck.length ? 'Next →' : 'See results'}</button>
          </div>
        )}
      </Card>
    </div>
  )
}
