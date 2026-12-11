import { useEffect, useState } from 'react'
import { BADGES, onUnlock, unlocked } from '../lib/achievements'
import { MAX_FREEZES, onProgress, setGoal, stats } from '../lib/progress'
import { useMyWords } from '../lib/mywords'
import { dueAll } from '../lib/today'
import { useSettings } from '../lib/settings'
import { play } from '../lib/sfx'

function useStats() {
  const [s, setS] = useState(stats)
  useEffect(() => onProgress(() => setS(stats())), [])
  return s
}

/** 🔥 streak, level + XP, today's goal and the last 7 days. */
export function ProgressPanel() {
  const s = useStats()
  const [{ game }] = useSettings()
  const pct = Math.min(100, Math.round((s.done / s.goal) * 100))
  const max = Math.max(s.goal, ...s.last7.map((d) => d.n))
  return (
    <div className="rounded-2xl border border-line bg-card p-4">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div>
          <p className={`text-3xl font-bold ${s.mood === 'none' ? 'text-muted grayscale' : ''}`}>🔥 {s.streak}</p>
          <p className="text-xs text-muted">day streak{s.longest > s.streak ? ` · best ${s.longest}` : ''}</p>
          <p className="text-xs text-muted">{s.mood === 'done' ? 'Done for today ✓' : s.mood === 'risk' ? 'Practice today to keep it' : 'Answer one card to start'}</p>
        </div>
        <div title={`Streak freezes cover a missed day automatically. Earn one every 7 days in a row (max ${MAX_FREEZES}).`}>
          <p className={`text-3xl font-bold ${s.freezes ? '' : 'opacity-40 grayscale'}`}>🧊 {s.freezes}</p>
          <p className="text-xs text-muted">{s.freezes === 1 ? 'freeze' : 'freezes'} · max {MAX_FREEZES}</p>
        </div>
        {game && (
          <div>
            <p className="text-3xl font-bold">Lv {s.level}</p>
            <p className="text-xs text-muted">{s.xp} XP · +{s.xpToday} today</p>
          </div>
        )}
        <div className="order-last w-full sm:order-none sm:w-auto sm:min-w-40 sm:flex-1">
          <p className="flex justify-between text-sm"><span>Today</span><b>{s.done >= s.goal && !game ? 'Daily goal reached ✓' : <>{s.done} / {s.goal}{s.done >= s.goal && ' ✓'}</>}</b></p>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-faint"><div className="h-full bg-r-action transition-all" style={{ width: `${pct}%` }} /></div>
          {game && (
            <>
              <p className="mt-2 flex justify-between text-xs text-muted"><span>Level {s.level + 1} in {s.need - s.into} XP</span></p>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-faint"><div className="h-full bg-r-object transition-all" style={{ width: `${(s.into / s.need) * 100}%` }} /></div>
            </>
          )}
          <p className="mt-1.5 flex items-center gap-1 text-xs text-muted">
            Daily goal
            {[10, 20, 40, 80].map((g) => (
              <button key={g} onClick={() => setGoal(g)} className={`rounded-full px-1.5 ${s.goal === g ? 'bg-ink text-card' : 'hover:text-ink'}`}>{g}</button>
            ))}
          </p>
        </div>
        <div className="ml-auto flex h-12 items-end gap-1 sm:ml-0" aria-label="Last 7 days">
          {s.last7.map((d) => (
            <div key={d.day} title={`${d.day}: ${d.n} / ${d.goal}${d.frozen ? ' (streak freeze)' : ''}`} className="flex w-3 flex-col items-center justify-end">
              {d.frozen && !d.n ? <span className="text-[9px] leading-none" aria-hidden>🧊</span>
                : <div className={`w-full rounded-sm ${d.n >= d.goal ? 'bg-r-action' : d.n ? 'bg-muted/60' : 'bg-faint'}`} style={{ height: `${Math.max(8, (d.n / max) * 40)}px` }} />}
            </div>
          ))}
        </div>
      </div>
      {game && <Badges />}
    </div>
  )
}

function Badges() {
  const [have, setHave] = useState(unlocked)
  useEffect(() => onUnlock(() => setHave(unlocked())), [])
  const [open, setOpen] = useState(false)
  const n = Object.keys(have).length
  return (
    <div className="mt-3 border-t border-line pt-3">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center gap-2 text-left text-sm">
        <span className="text-xs font-bold tracking-widest text-muted uppercase">Badges</span>
        <span className="text-muted">{n}/{BADGES.length}</span>
        <span className="flex gap-0.5">{BADGES.filter((b) => have[b.id]).slice(0, 8).map((b) => <span key={b.id} title={b.title}>{b.icon}</span>)}</span>
        <span className="ml-auto text-muted">{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <ul className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {BADGES.map((b) => (
            <li key={b.id} className={`flex items-center gap-2 rounded-xl border border-line p-2 ${have[b.id] ? '' : 'opacity-40 grayscale'}`}>
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-faint text-lg">{b.icon}</span>
              <span className="min-w-0 text-xs"><b className="block text-sm">{b.title}</b><span className="text-muted">{b.desc}</span></span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/**
 * Compact 🔥 streak + cards due (+ level) for the header.
 * Grey = no streak yet; outlined = streak alive but nothing done today (at risk); filled = practiced today.
 */
export function StreakChip() {
  const s = useStats()
  const [{ game }] = useSettings()
  const words = useMyWords()
  const due = dueAll(words).length
  const look = s.mood === 'done' ? 'border-ink bg-ink text-card' : s.mood === 'risk' ? 'border-2 border-ink bg-card' : 'border-line bg-card text-muted'
  const state = s.mood === 'done' ? 'done for today' : s.mood === 'risk' ? 'not done today yet' : 'no streak yet'
  return (
    <a href={due ? '#/revise/due' : '#/revise'} title={`${s.streak}-day streak (${state}) · today ${s.done}/${s.goal}${due ? ` · ${due} cards due` : ''}${game ? ` · level ${s.level}` : ''}`}
      className={`flex h-9 items-center gap-1 rounded-full border px-2.5 text-sm hover:border-ink ${look}`}>
      <span aria-hidden className={s.mood === 'none' ? 'grayscale' : ''}>🔥</span><b>{s.streak}</b><span className="sr-only">day streak, {state}</span>
      {due > 0 && <span className={`ml-1 rounded-full px-1.5 text-xs font-bold ${s.mood === 'done' ? 'bg-card text-ink' : 'bg-faint text-ink'}`}>{due} due</span>}
      {game && <span className="ml-1 hidden rounded-full bg-faint px-1.5 text-xs font-bold text-ink sm:inline">Lv {s.level}</span>}
    </a>
  )
}

const CONFETTI = ['bg-r-topic', 'bg-r-object', 'bg-r-action', 'bg-r-detail', 'bg-r-particle', 'bg-r-other']

/** Pop-ups for new badges, level-ups and goals (game mode only). */
export function Celebrations() {
  const [{ game }] = useSettings()
  const [items, setItems] = useState<{ key: number; icon: string; title: string; desc: string }[]>([])
  const [burst, setBurst] = useState(0)
  useEffect(() => onUnlock((b) => {
    if (!game) return
    const key = Date.now() + Math.random()
    setItems((x) => [...x, { key, icon: b.icon, title: b.title, desc: b.desc }])
    setBurst(key)
    play('level')
    setTimeout(() => setItems((x) => x.filter((i) => i.key !== key)), 3500)
  }), [game])
  if (!game) return null
  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-3" aria-live="polite">
        {items.map((i) => (
          <div key={i.key} className="nn-pop flex items-center gap-3 rounded-2xl border border-line bg-card px-4 py-3 shadow-xl">
            <span className="text-2xl">{i.icon}</span>
            <span><b className="block">{i.title}</b><span className="text-sm text-muted">{i.desc}</span></span>
          </div>
        ))}
      </div>
      {burst > 0 && items.length > 0 && (
        <div key={burst} aria-hidden>
          {[...Array(28)].map((_, n) => (
            <span key={n} className={`nn-confetti ${CONFETTI[n % CONFETTI.length]}`}
              style={{ left: `${(n * 37) % 100}%`, animationDelay: `${(n % 7) * 0.08}s` }} />
          ))}
        </div>
      )}
    </>
  )
}
