import { useMyWords } from '../../lib/mywords'
import { BONUS, stats } from '../../lib/progress'
import { useSettings } from '../../lib/settings'
import { dailyState, dueAll, LEARN_PATH, lastDeck, nextStep, useLearnDone, useProgressTick } from '../../lib/today'

const DECK_NAMES: [string, string][] = [['h:', 'Hiragana'], ['k:', 'Katakana'], ['kj:', 'Kanji'], ['kjr:', 'Kanji readings'], ['v:', 'N5 words'], ['vp:', 'N5 words (say it)'], ['my:', 'My words'], ['myp:', 'My words (say it)']]

/**
 * "Today": cards due across every deck, the daily challenge, the next Learn step, the daily goal and the streak.
 * `compact` drops the goal/streak block (Revise shows the full progress panel right below it).
 */
export function TodayCard({ compact = false }: { compact?: boolean }) {
  useProgressTick()
  const [{ game }] = useSettings()
  const words = useMyWords()
  const learned = useLearnDone()
  const s = stats()
  const due = dueAll(words)
  const daily = dailyState()
  const step = nextStep(learned)
  const stepsDone = LEARN_PATH.filter((x) => learned[x.key]).length
  const pct = Math.min(100, Math.round((s.done / s.goal) * 100))
  const byDeck = DECK_NAMES.map(([p, name]) => [name, due.filter((id) => id.startsWith(p)).length] as const).filter(([, n]) => n > 0)

  return (
    <section aria-labelledby="today-h" className="rounded-2xl border border-line bg-card p-4 text-left">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 id="today-h" className="text-lg font-bold">Today <span lang="ja" className="font-display text-sm font-normal text-muted">今日</span></h2>
        <p className="text-sm text-muted">
          <span aria-hidden className={s.mood === 'none' ? 'grayscale' : ''}>🔥</span> <b className="text-ink">{s.streak}</b>-day streak
          {s.mood === 'done' ? ' · done for today ✓' : s.mood === 'risk' ? ' · practice today to keep it' : ''}
          {s.freezes > 0 && <> · <span aria-hidden>🧊</span> {s.freezes}</>}
          {game && s.xpToday > 0 && <> · <b className="text-ink">+{s.xpToday} XP</b> today</>}
        </p>
      </div>

      {!compact && (
        <div className="mt-3">
          <p className="flex justify-between text-sm"><span>Daily goal</span><b>{s.done >= s.goal ? 'Daily goal reached ✓' : `${s.done} / ${s.goal} answers`}</b></p>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-faint" aria-hidden><div className="h-full bg-r-action transition-all" style={{ width: `${pct}%` }} /></div>
        </div>
      )}

      <ul className="mt-3 divide-y divide-line">
        <Row icon="復" title={due.length ? `${due.length} ${due.length === 1 ? 'card' : 'cards'} due` : 'No cards due'}
          sub={due.length ? byDeck.map(([n, c]) => `${n} ${c}`).join(' · ') : 'Learn a few new cards from your last deck.'}
          href={due.length ? '#/revise/due' : `#/revise/${lastDeck()}`} action={due.length ? 'Review all due' : 'New cards →'} primary={due.length > 0} />
        <Row icon="毎" title={daily.done ? 'Daily challenge done ✓' : daily.started ? `Daily challenge: ${daily.answered} / 10` : 'Daily challenge'}
          sub={daily.done ? (daily.score != null ? `${daily.score} / 10 right. A new set arrives tomorrow.` : 'A new set arrives tomorrow.') : `Ten quick questions, the same for everyone today${game ? ` · +${BONUS.daily} XP bonus` : ''}.`}
          href="#/practice/games" action={daily.done ? 'See result' : daily.started ? 'Continue' : 'Play'} primary={!daily.done && !due.length} />
        <Row icon="学" title={step ? `Continue: Step ${step.n} · ${step.title}` : 'Learn path complete ✓'}
          sub={`${stepsDone} of ${LEARN_PATH.length} steps done`}
          href={step ? `#/learn/${step.key}` : '#/learn/'} action={step ? 'Open' : 'Go further'} />
      </ul>
    </section>
  )
}

function Row({ icon, title, sub, href, action, primary }: { icon: string; title: string; sub: string; href: string; action: string; primary?: boolean }) {
  return (
    <li className="flex items-center gap-3 py-2.5">
      <span lang="ja" aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-faint font-display text-lg font-bold">{icon}</span>
      <span className="min-w-0 flex-1">
        <b className="block truncate">{title}</b>
        <span className="block text-sm text-muted">{sub}</span>
      </span>
      <a href={href} className={`inline-flex min-h-11 shrink-0 items-center rounded-full px-4 py-1.5 text-sm whitespace-nowrap sm:min-h-0 ${primary ? 'bg-ink text-card' : 'border border-line hover:border-ink'}`}>{action}</a>
    </li>
  )
}
