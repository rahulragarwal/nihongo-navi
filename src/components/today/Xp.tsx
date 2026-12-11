import { stats } from '../../lib/progress'
import { useSettings } from '../../lib/settings'

/** "+2 XP" after an answer (game mode only). Zero is shown too, so "Show answer" is honest about paying nothing. */
export function XpTag({ xp, className = '' }: { xp: number | null | undefined; className?: string }) {
  const [{ game }] = useSettings()
  if (!game || xp == null) return null
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-bold ${xp > 0 ? 'bg-r-action/15 text-r-action' : 'bg-faint text-muted'} ${className}`}>
      +{xp} XP
    </span>
  )
}

/** XP earned, the daily goal and the streak, shown when a round ends. */
export function RoundSummary({ xp, extra }: { xp: number; extra?: { label: string; xp: number }[] }) {
  const [{ game }] = useSettings()
  const s = stats()
  const met = s.done >= s.goal
  const pct = Math.min(100, Math.round((s.done / s.goal) * 100))
  const bonuses = (extra ?? []).filter((b) => b.xp > 0)
  const total = xp + bonuses.reduce((n, b) => n + b.xp, 0)
  return (
    <div className="mt-4 rounded-xl border border-line p-3 text-sm">
      {game && (
        <div className="mb-3">
          <p className="flex items-baseline justify-between"><span className="font-bold">XP earned</span><b className="text-lg text-r-action">+{total} XP</b></p>
          <ul className="mt-1 space-y-0.5 text-muted">
            <li className="flex justify-between"><span>Answers</span><span>+{xp}</span></li>
            {bonuses.map((b) => <li key={b.label} className="flex justify-between"><span>{b.label}</span><span>+{b.xp}</span></li>)}
          </ul>
        </div>
      )}
      <p className="flex justify-between"><span>Daily goal</span><b>{met ? 'Daily goal reached ✓' : `${s.done} / ${s.goal}`}</b></p>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-faint" aria-hidden><div className="h-full bg-r-action transition-all" style={{ width: `${pct}%` }} /></div>
      <p className="mt-2 text-muted">
        <span aria-hidden>🔥</span> {s.streak}-day streak{s.mood === 'done' ? ' · safe for today' : ''}
        {s.freezes > 0 && <> · <span aria-hidden>🧊</span> {s.freezes} {s.freezes === 1 ? 'freeze' : 'freezes'}</>}
      </p>
    </div>
  )
}
