import { useEffect, useMemo, useRef, useState } from 'react'
import { kanaOf } from '../../data/learn'
import { goalFor, onProgress, stats, today, totals } from '../../lib/progress'
import { useSettings } from '../../lib/settings'
import { listSnapshots, restoreSnapshot, type SnapshotInfo } from '../../lib/offline'
import { allStates, gradeLog, leeches, MATURE_DAYS, onSrsChange, statusOf, type Grade } from '../../lib/srs'
import { getJSON, isObject } from '../../lib/storage'

// Day → kind → count, as written by progress.ts (read-only here).
const ACTIVITY_KEY = 'nihongo-navi:activity'
function activity(): Record<string, Record<string, number>> {
  return getJSON<Record<string, Record<string, number>>>(ACTIVITY_KEY, {}, isObject)
}

const DECKS: { prefix: string; label: string }[] = [
  { prefix: 'h:', label: 'Hiragana' },
  { prefix: 'k:', label: 'Katakana' },
  { prefix: 'kj:', label: 'Kanji meanings' },
  { prefix: 'kjr:', label: 'Kanji readings' },
  { prefix: 'v:', label: 'N5 vocabulary' },
  { prefix: 'vp:', label: 'N5 vocabulary (say it)' },
  { prefix: 'my:', label: 'My words' },
  { prefix: 'myp:', label: 'My words (say it)' },
]

const KIND_LABEL: Record<string, string> = { review: 'Flashcards', quiz: 'Quiz answers', practice: 'Practice exercises', listen: 'Listening', write: 'Writing practice' }

/** What a card id shows on its front. */
function frontOf(id: string): string {
  const [p, rest] = [id.slice(0, id.indexOf(':') + 1), id.slice(id.indexOf(':') + 1)]
  if (p === 'h:') return kanaOf(rest, false)
  if (p === 'k:') return kanaOf(rest, true)
  return rest
}
const hrefOf = (id: string) => {
  const p = id.slice(0, id.indexOf(':') + 1), rest = encodeURIComponent(id.slice(p.length))
  return p === 'kj:' || p === 'kjr:' ? `#/kanji/${rest}` : p === 'my:' || p === 'myp:' || p === 'v:' || p === 'vp:' ? `#/word/${rest}` : undefined
}

/** Your stats (#/stats): a year of activity, totals, accuracy, cards by status and leeches. */
export function Stats(_props: { arg: string }) {
  const [tick, setTick] = useState(0)
  const [{ game }] = useSettings()
  useEffect(() => onProgress(() => setTick((n) => n + 1)), [])
  useEffect(() => onSrsChange(() => setTick((n) => n + 1)), [])

  const data = useMemo(() => {
    void tick
    const act = activity()
    const dayTotal = (d: string) => Object.values(act[d] ?? {}).reduce((a, b) => a + b, 0)
    const log = gradeLog()
    const sum = (days: string[]) => {
      const g: Record<Grade, number> = { again: 0, hard: 0, good: 0, easy: 0 }
      for (const d of days) for (const [k, n] of Object.entries(log[d] ?? {})) g[k as Grade] += n ?? 0
      const all = g.again + g.hard + g.good + g.easy
      return { ...g, all, pct: all ? Math.round(((all - g.again) / all) * 100) : null }
    }
    const last30 = [...Array(30)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - i); return today(d) })
    const states = allStates()
    const ids = Object.keys(states)
    const decks = DECKS.map((d) => {
      const mine = ids.filter((id) => id.startsWith(d.prefix))
      const st = mine.map(statusOf)
      const known = st.filter((s) => s === 'known').length, young = st.filter((s) => s === 'young').length
      return { ...d, seen: mine.length, known, young, practise: mine.length - known - young }
    }).filter((d) => d.seen > 0 || ['h:', 'k:', 'kj:', 'my:'].includes(d.prefix))
    const activeDays = Object.keys(act).filter((d) => dayTotal(d) > 0)
    return {
      act, dayTotal, decks, activeDays,
      accAll: sum(Object.keys(log)), acc30: sum(last30),
      leech: leeches().map((id) => ({ id, lapses: states[id].lapses })),
      t: totals(), s: stats(),
      due: ids.filter((id) => states[id].due <= today()).length,
    }
  }, [tick])

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div>
        <h1 className="font-display text-2xl font-extrabold">記録 <span className="font-sans text-xl font-bold">Your stats</span></h1>
        <p className="text-sm text-muted">Everything is counted in this browser only.</p>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Tile big={`🔥 ${data.s.streak}`} small={`day streak · longest ${data.s.longest}${data.s.freezes ? ` · 🧊 ${data.s.freezes}` : ''}`} />
        <Tile big={String(data.activeDays.length)} small="days studied" />
        {game ? <Tile big={data.t.xp.toLocaleString()} small={`XP · level ${data.s.level}`} /> : <Tile big={String(data.t.daysMet)} small="days you hit your goal" />}
        <Tile big={data.acc30.pct === null ? '—' : `${data.acc30.pct}%`} small="flashcard accuracy (30 days)" />
      </div>

      <section className="rounded-2xl border border-line bg-card p-4">
        <h2 className="font-bold">The past year</h2>
        <Heatmap dayTotal={data.dayTotal} />
      </section>

      <div className="grid gap-5 md:grid-cols-2">
        <section className="rounded-2xl border border-line bg-card p-4">
          <h2 className="font-bold">Totals</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {Object.entries(data.t.byKind).sort((a, b) => b[1] - a[1]).map(([k, n]) => (
              <li key={k} className="flex justify-between"><span>{KIND_LABEL[k] ?? k}</span><b>{n.toLocaleString()}</b></li>
            ))}
            {!Object.keys(data.t.byKind).length && <li className="text-muted">Nothing yet: answer a few flashcards to start.</li>}
            <li className="flex justify-between border-t border-line pt-1"><span>Days you hit your goal</span><b>{data.t.daysMet}</b></li>
          </ul>
          <h3 className="mt-4 text-sm font-bold">Flashcard answers</h3>
          {data.accAll.all ? (
            <>
              <div className="mt-2 flex h-3 overflow-hidden rounded-full bg-faint" aria-hidden>
                {(['easy', 'good', 'hard', 'again'] as Grade[]).map((g) => (
                  <span key={g} style={{ width: `${(data.accAll[g] / data.accAll.all) * 100}%` }}
                    className={g === 'again' ? 'bg-r-particle' : g === 'hard' ? 'bg-r-object' : g === 'good' ? 'bg-r-action' : 'bg-r-topic'} />
                ))}
              </div>
              <p className="mt-1.5 flex flex-wrap gap-x-3 text-xs text-muted">
                <span><i className="mr-1 inline-block h-2 w-2 rounded-full bg-r-topic" />easy {data.accAll.easy}</span>
                <span><i className="mr-1 inline-block h-2 w-2 rounded-full bg-r-action" />good {data.accAll.good}</span>
                <span><i className="mr-1 inline-block h-2 w-2 rounded-full bg-r-object" />hard {data.accAll.hard}</span>
                <span><i className="mr-1 inline-block h-2 w-2 rounded-full bg-r-particle" />again {data.accAll.again}</span>
              </p>
              <p className="mt-1 text-sm">Remembered <b>{data.accAll.pct}%</b> of {data.accAll.all.toLocaleString()} answers.</p>
            </>
          ) : <p className="mt-1 text-sm text-muted">Accuracy starts counting from your next flashcard.</p>}
        </section>

        <section className="rounded-2xl border border-line bg-card p-4">
          <h2 className="font-bold">Cards by status</h2>
          <p className="text-sm text-muted">{data.due} due for review now. Known = remembered for {MATURE_DAYS}+ days; young = 3–{MATURE_DAYS - 1} days.</p>
          <ul className="mt-3 space-y-3">
            {data.decks.map((d) => (
              <li key={d.prefix}>
                <p className="flex justify-between text-sm"><span>{d.label}</span>
                  <span><span className="text-r-action">{d.known} known</span> · {d.young} young · <span className="text-r-particle">{d.practise} learning</span></span></p>
                <div className="mt-1 flex h-2 overflow-hidden rounded-full bg-faint" aria-hidden>
                  <span className="bg-r-action" style={{ width: `${d.seen ? (d.known / d.seen) * 100 : 0}%` }} />
                  <span className="bg-r-action/40" style={{ width: `${d.seen ? (d.young / d.seen) * 100 : 0}%` }} />
                  <span className="bg-r-particle" style={{ width: `${d.seen ? (d.practise / d.seen) * 100 : 0}%` }} />
                </div>
              </li>
            ))}
          </ul>
          <a href="#/revise" className="mt-4 inline-flex min-h-11 items-center rounded-full border border-line px-4 py-1.5 text-sm hover:border-ink sm:min-h-0">Go to Revise →</a>
        </section>
      </div>

      <section className="rounded-2xl border border-line bg-card p-4">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="mr-auto font-bold">Leeches <span className="text-sm font-normal text-muted">cards you've forgotten 4+ times</span></h2>
          {data.leech.length > 0 && <a href="#/revise/leeches" className="inline-flex min-h-11 items-center rounded-full bg-ink px-4 py-1.5 text-sm text-card sm:min-h-0">Drill them →</a>}
        </div>
        {data.leech.length ? (
          <ul className="mt-3 flex flex-wrap gap-2">
            {data.leech.map(({ id, lapses }) => {
              const href = hrefOf(id)
              const inner = <><b lang="ja" className="font-display text-xl">{frontOf(id)}</b><span className="text-xs text-muted">×{lapses}</span></>
              return (
                <li key={id}>
                  {href ? <a href={href} className="flex items-center gap-1.5 rounded-xl border border-line px-3 py-1 hover:border-ink">{inner}</a>
                    : <span className="flex items-center gap-1.5 rounded-xl border border-line px-3 py-1">{inner}</span>}
                </li>
              )
            })}
          </ul>
        ) : <p className="mt-2 text-sm text-muted">None. Cards you keep missing will show up here so you can give them extra attention.</p>}
      </section>

      <Backups />
    </div>
  )
}

const WHY: Record<SnapshotInfo['reason'], string> = { daily: 'Start of the day', 'before reset': 'Just before “Reset all progress”', 'before restore': 'Just before a restore', 'before import': 'Just before importing a backup' }

/** Restore from automatic backup: the rolling daily snapshots kept in this browser (storage.ts). */
function Backups() {
  const [list] = useState(listSnapshots)
  const [msg, setMsg] = useState('')
  const restore = (s: SnapshotInfo) => {
    const when = new Date(s.at).toLocaleString()
    if (!confirm(`Put your progress back to how it was on ${when}? Anything you did after that on this device will be replaced (a backup of right now is kept, so you can undo this).`)) return
    if (restoreSnapshot(s.id)) { setMsg('Restored. Reloading…'); setTimeout(() => location.reload(), 600) } else setMsg('Could not restore that backup.')
  }
  return (
    <section className="rounded-2xl border border-line bg-card p-4">
      <h2 className="font-bold">Restore from automatic backup</h2>
      <p className="text-sm text-muted">This browser keeps a copy of your progress from the start of each of the last 3 days, and one from just before any reset, import or restore. Settings are not changed.</p>
      {list.length ? (
        <ul className="mt-3 divide-y divide-line">
          {list.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2 text-sm">
              <span className="min-w-0 flex-1"><b>{new Date(s.at).toLocaleString()}</b> <span className="text-muted">· {WHY[s.reason]} · {s.keys} items</span></span>
              <button onClick={() => restore(s)} className="min-h-11 rounded-full border border-line px-3 py-1 hover:border-ink sm:min-h-0">Restore</button>
            </li>
          ))}
        </ul>
      ) : <p className="mt-2 text-sm text-muted">No backups yet. The first one is made the next time you open the app.</p>}
      {msg && <p role="status" className="mt-2 text-sm font-bold">{msg}</p>}
    </section>
  )
}

function Tile({ big, small }: { big: string; small: string }) {
  return (
    <div className="rounded-2xl border border-line bg-card p-3">
      <p className="text-2xl font-bold">{big}</p>
      <p className="text-xs text-muted">{small}</p>
    </div>
  )
}

type DayCell = { day: string; n: number; month: number; future: boolean }

/** 53 weeks of days ending today, Sunday-first columns. */
function yearWeeks(dayTotal: (d: string) => number): DayCell[][] {
  const end = new Date()
  const start = new Date()
  start.setDate(end.getDate() - 364 - start.getDay()) // back to a Sunday
  const out: DayCell[][] = []
  const d = new Date(start)
  while (d <= end || d.getDay() !== 0) {
    if (d.getDay() === 0) out.push([])
    out[out.length - 1].push({ day: today(d), n: d <= end ? dayTotal(today(d)) : 0, month: d.getMonth(), future: d > end })
    d.setDate(d.getDate() + 1)
  }
  return out
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** GitHub-style calendar: 53 weeks × 7 days, newest on the right. */
function Heatmap({ dayTotal }: { dayTotal: (d: string) => number }) {
  const scroller = useRef<HTMLDivElement>(null)
  useEffect(() => { const el = scroller.current; if (el) el.scrollLeft = el.scrollWidth }, [])

  const weeks = useMemo(() => yearWeeks(dayTotal), [dayTotal])


  // Each day is measured against the goal that was in effect that day.
  const shade = (n: number, day: string) => { const goal = goalFor(day); return n === 0 ? 'bg-faint' : n >= goal ? 'bg-r-action' : n >= goal / 2 ? 'bg-r-action/60' : 'bg-r-action/30' }

  return (
    <div>
      <div ref={scroller} className="mt-3 overflow-x-auto pb-1">
        <div className="inline-flex gap-[3px]" role="img" aria-label="Daily activity over the past year">
          {weeks.map((w, i) => (
            <div key={i} className="flex flex-col gap-[3px]">
              <span className="h-3 text-[9px] leading-3 whitespace-nowrap text-muted">{w[0].day.endsWith('-01') || (w.some((x) => x.day.slice(8) === '01') && i > 0) ? MONTHS[w.find((x) => x.day.slice(8) === '01')?.month ?? w[0].month] : ''}</span>
              {w.map((c) => (
                <span key={c.day} title={`${c.day}: ${c.n}`} className={`h-[11px] w-[11px] rounded-[2px] ${c.future ? 'opacity-0' : shade(c.n, c.day)}`} />
              ))}
            </div>
          ))}
        </div>
      </div>
      <p className="mt-2 flex items-center gap-1 text-xs text-muted">
        Less <span className="h-[11px] w-[11px] rounded-[2px] bg-faint" /><span className="h-[11px] w-[11px] rounded-[2px] bg-r-action/30" />
        <span className="h-[11px] w-[11px] rounded-[2px] bg-r-action/60" /><span className="h-[11px] w-[11px] rounded-[2px] bg-r-action" /> Goal met
      </p>
    </div>
  )
}
