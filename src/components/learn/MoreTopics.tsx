import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { COPULA, COPULA_HEAD, CONDITIONALS, GIVING, GRAMMAR, GRAMMAR_LEVELS, TRANSITIVE, WA_GA, type Ex, type GrammarLevel, type Pattern } from '../../data/grammar'
import {
  AGO, CULTURE_EXAMPLES, DAYS, ENDINGS, EXT_KATA, HOURS, KANSAI, KATA_RULES, KEYBOARDS, MINUTES, MONTHS, PITCH_PAIRS, PITCH_TYPES,
  PRONOUNS, RELATIVE, ROMAJI_RULES, SUFFIXES, TIME_EXAMPLES, WASEI, WEEKDAYS,
} from '../../data/more-learn'
import { ROLES } from '../../data/roles'
import { numberToJapanese } from '../../lib/numbers'
import { convert, splitMora } from '../../lib/romaji'
import { speak } from '../../lib/speech'
import { Speak } from '../Speak'

const H = ({ children }: { children: ReactNode }) => <h3 className="mt-6 text-xs font-bold tracking-widest text-muted uppercase">{children}</h3>
const Card = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <div className={`rounded-2xl border border-line bg-card p-4 sm:p-5 ${className}`}>{children}</div>
)
const J = ({ children, className = '' }: { children: ReactNode; className?: string }) => <span lang="ja" className={`font-display font-extrabold ${className}`}>{children}</span>

function ExRow({ ex }: { ex: Ex }) {
  return (
    <li className="flex items-start gap-3 py-2.5">
      <div className="min-w-0 flex-1">
        <p lang="ja" className="font-display text-lg font-extrabold">{ex.jp}</p>
        <p lang="ja" className="text-sm text-muted">{ex.reading}</p>
        <p className="text-sm">{ex.en}</p>
        {ex.note && <p className="mt-0.5 text-xs text-muted">{ex.note}</p>}
      </div>
      <Speak text={ex.jp} size="sm" />
    </li>
  )
}
const ExList = ({ items }: { items: Ex[] }) => <ul className="divide-y divide-line rounded-2xl border border-line bg-card px-4">{items.map((e) => <ExRow key={e.jp} ex={e} />)}</ul>

/** A small tappable tile that speaks its reading. */
function Tile({ top, sub, say, hot, note }: { top: ReactNode; sub: string; say: string; hot?: boolean; note?: string }) {
  return (
    <button onClick={() => speak(say, true)} title={note}
      className={`flex flex-col items-center rounded-xl border px-1 py-2 text-center hover:border-ink ${hot ? 'border-r-particle bg-r-particle/10' : 'border-line bg-card'}`}>
      <span className="font-bold">{top}</span>
      <span lang="ja" className={`text-xs leading-tight ${hot ? 'font-bold text-r-particle' : 'text-muted'}`}>{sub}</span>
      {note && <span className="text-[10px] leading-tight text-muted">{note}</span>}
    </button>
  )
}

// =====================================================================
// 1. Grammar patterns
// =====================================================================
export function GrammarTopic({ initial }: { initial?: string }) {
  const [level, setLevel] = useState<GrammarLevel | 'all'>('all')
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<string | null>(initial ?? null)
  useEffect(() => { if (initial) document.getElementById(`g-${initial}`)?.scrollIntoView({ block: 'start' }) }, [initial])
  const list = GRAMMAR.filter((p) => (level === 'all' || p.level === level) &&
    (!q.trim() || (p.pattern + p.meaning + p.form).toLowerCase().includes(q.trim().toLowerCase())))
  return (
    <div>
      <p className="text-sm text-muted">The patterns that carry most everyday sentences. Tap a pattern to see how to build it, when it is polite enough, and the mistake learners make most.</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {(['all', 'beginner', 'next'] as const).map((l) => (
          <button key={l} onClick={() => setLevel(l)}
            className={`rounded-full border px-3 py-1 text-sm ${level === l ? 'border-ink bg-ink text-card' : 'border-line bg-card text-muted hover:text-ink'}`}>
            {l === 'all' ? 'All' : GRAMMAR_LEVELS[l]} <span className="opacity-70">{l === 'all' ? GRAMMAR.length : GRAMMAR.filter((p) => p.level === l).length}</span>
          </button>
        ))}
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search: want, must, if…" aria-label="Search grammar"
          className="w-full rounded-full border border-line bg-card px-3 py-1 text-sm outline-none focus:border-ink sm:w-60" />
      </div>
      <ul className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-2">
        {list.map((p) => (
          <li key={p.key} id={`g-${p.key}`} className="scroll-mt-4">
            <PatternCard p={p} open={open === p.key} toggle={() => setOpen(open === p.key ? null : p.key)} />
          </li>
        ))}
        {!list.length && <li className="text-sm text-muted">No pattern matches that.</li>}
      </ul>
    </div>
  )
}

function PatternCard({ p, open, toggle }: { p: Pattern; open: boolean; toggle: () => void }) {
  return (
    <div className={`rounded-2xl border bg-card ${open ? 'border-ink' : 'border-line'}`}>
      <button onClick={toggle} aria-expanded={open} className="flex w-full items-center gap-3 px-4 py-3 text-left">
        <span className="min-w-0 flex-1">
          <J className="text-xl">{p.pattern}</J>
          <span className="block text-sm text-muted">{p.meaning}</span>
        </span>
        <span className="shrink-0 rounded-full bg-faint px-2 py-0.5 text-[11px] text-muted">{GRAMMAR_LEVELS[p.level]}</span>
        <span className="shrink-0 text-muted" aria-hidden>{open ? '−' : '+'}</span>
      </button>
      {open && (
        <div className="border-t border-line px-4 pt-3 pb-4 text-sm">
          <p className="text-xs font-bold tracking-widest text-muted uppercase">How to form it</p>
          <p className="mt-1">{p.form}</p>
          {p.conj && (
            <a href={`#/learn/conjugation/${encodeURIComponent(p.conj.verb)}`} className="mt-1 inline-block text-sm underline decoration-line underline-offset-4 hover:decoration-ink">
              See the “{p.conj.form}” form of <span lang="ja">{p.conj.verb}</span> in Conjugation →
            </a>
          )}
          <p className="mt-3 text-xs font-bold tracking-widest text-muted uppercase">Politeness</p>
          <p className="mt-1">{p.politeness}</p>
          <p className="mt-3 text-xs font-bold tracking-widest text-muted uppercase">Examples</p>
          <ul className="mt-1 divide-y divide-line">{p.examples.map((e) => <ExRow key={e.jp} ex={e} />)}</ul>
          {p.extra === 'conditionals' && <Conditionals />}
          {p.extra === 'giving' && <Giving />}
          {p.extra === 'transitive' && <Transitive />}
          {p.extra === 'wa-ga' && <WaGa />}
          {p.extra === 'copula' && <Copula />}
          <div className="mt-3 rounded-xl border border-r-particle/40 bg-r-particle/5 p-3">
            <p className="text-xs font-bold tracking-widest text-r-particle uppercase">Common mistake</p>
            <p className="mt-1">{p.mistake}</p>
          </div>
        </div>
      )}
    </div>
  )
}

function Conditionals() {
  return (
    <div className="mt-3">
      <p className="text-xs font-bold tracking-widest text-muted uppercase">Which “if” to use</p>
      <div className="mt-1 grid gap-2 md:grid-cols-2">
        {CONDITIONALS.map((c) => (
          <div key={c.form} className="rounded-xl border border-line bg-paper p-3">
            <p><J className="text-lg">{c.form}</J> <span className="text-xs text-muted">{c.how}</span></p>
            <p className="mt-1"><b>Use:</b> {c.use}</p>
            <p className="mt-1 text-muted"><b className="text-ink">Avoid:</b> {c.not}</p>
            <div className="mt-2 flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <p lang="ja" className="font-display font-extrabold">{c.ex.jp}</p>
                <p lang="ja" className="text-xs text-muted">{c.ex.reading}</p>
                <p className="text-xs">{c.ex.en}</p>
              </div>
              <Speak text={c.ex.jp} size="sm" slow={false} />
            </div>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-muted">Rule of thumb: in conversation, たら works almost everywhere. Use と for “always happens”, なら to react to what someone said.</p>
    </div>
  )
}

function Giving() {
  const arrow = (label: string, toMe: boolean) => (
    <div className="flex min-w-0 flex-1 flex-col items-center">
      <J className={`text-base ${ROLES.action.text}`}>{label}</J>
      <span className="w-full text-center text-lg leading-none text-r-action" aria-hidden>{toMe ? '⟵⟵⟵' : '⟶⟶⟶'}</span>
    </div>
  )
  const box = (t: string) => <span className="w-20 shrink-0 rounded-xl border border-line bg-paper px-2 py-1.5 text-center text-xs font-bold sm:w-24">{t}</span>
  return (
    <div className="mt-3">
      <p className="text-xs font-bold tracking-widest text-muted uppercase">Which way is it going?</p>
      <div className="mt-2 grid gap-2 rounded-xl border border-line p-3">
        <div className="flex items-center gap-2">{box('Me / my side')}{arrow('あげる', false)}{box('Others')}</div>
        <div className="flex items-center gap-2">{box('Me / my side')}{arrow('くれる', true)}{box('Others')}</div>
        <div className="flex items-center gap-2">{box('Me (receiver)')}{arrow('もらう', true)}{box('Giver に/から')}</div>
      </div>
      <ul className="mt-2 grid gap-2 md:grid-cols-3">
        {GIVING.map((g) => (
          <li key={g.verb} className="rounded-xl border border-line bg-paper p-3">
            <J className="text-lg">{g.verb}</J> <span className="text-xs text-muted">{g.dir}</span>
            <p className="mt-1">{g.who}</p>
            <p className="text-xs text-muted">Polite: {g.humble}</p>
            {[g.ex, g.te].map((e) => (
              <div key={e.jp} className="mt-2 flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p lang="ja" className="font-display font-extrabold">{e.jp}</p>
                  <p lang="ja" className="text-xs text-muted">{e.reading}</p>
                  <p className="text-xs">{e.en}</p>
                </div>
                <Speak text={e.jp} size="sm" slow={false} />
              </div>
            ))}
          </li>
        ))}
      </ul>
    </div>
  )
}

function Transitive() {
  return (
    <div className="mt-3">
      <p className="text-xs font-bold tracking-widest text-muted uppercase">Common pairs</p>
      <div className="mt-1 overflow-x-auto rounded-xl border border-line">
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-muted"><tr><th className="p-2">Meaning</th><th className="p-2">Someone does it: <b className={`px-1 ${ROLES.particle.text}`}>を</b></th><th className="p-2">It happens: <b className={`px-1 ${ROLES.particle.text}`}>が</b></th></tr></thead>
          <tbody className="divide-y divide-line">
            {TRANSITIVE.map((r) => (
              <tr key={r.en}>
                <td className="p-2 align-top text-muted">{r.en}</td>
                {[r.t, r.i].map((e) => (
                  <td key={e.jp} className="p-2 align-top">
                    <span className="flex items-start gap-1.5">
                      <span className="min-w-0"><J>{e.jp}</J><span lang="ja" className="block text-xs text-muted">{e.reading}</span><span className="block text-xs">{e.en}</span></span>
                      <Speak text={e.jp} size="sm" slow={false} />
                    </span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function WaGa() {
  return (
    <div className="mt-3">
      <p className="text-xs font-bold tracking-widest text-muted uppercase">Four rules of thumb</p>
      <ul className="mt-1 grid gap-2 md:grid-cols-2">
        {WA_GA.map((w) => (
          <li key={w.title} className="rounded-xl border border-line bg-paper p-3">
            <p className="font-bold">{w.title}</p>
            <p className="text-muted">{w.note}</p>
            <div className="mt-2 flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <p lang="ja" className="font-display font-extrabold">{w.ex.jp}</p>
                <p lang="ja" className="text-xs text-muted">{w.ex.reading}</p>
                <p className="text-xs">{w.ex.en}</p>
              </div>
              <Speak text={w.ex.jp} size="sm" slow={false} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Copula() {
  const cols = ['na', 'i', 'noun'] as const
  return (
    <div className="mt-3">
      <p className="text-xs font-bold tracking-widest text-muted uppercase">All the forms</p>
      {/* Phones: one card per word type, no sideways scrolling. */}
      <div className="mt-1 grid gap-2 sm:hidden">
        {cols.map((c) => (
          <div key={c} className="rounded-xl border border-line p-3">
            <p className="text-sm"><J className="text-base">{COPULA_HEAD[c].jp}</J> <span lang="ja" className="text-muted">{COPULA_HEAD[c].reading}</span> <span className="text-xs text-muted">{COPULA_HEAD[c].en}</span></p>
            <dl className="mt-1 divide-y divide-line text-sm">
              {COPULA.map((r) => (
                <div key={r.label} className="flex items-start gap-3 py-1.5">
                  <dt className="w-24 shrink-0 text-xs text-muted">{r.label}</dt>
                  <dd className="min-w-0 flex-1" lang="ja">
                    <span className="block font-display font-extrabold break-words">{r[c][0]}</span>
                    {r[c][1] !== r[c][0] && <span className="block text-muted">{r[c][1]} <span lang="en" className="text-[10px]">plain</span></span>}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
      <div className="mt-1 hidden overflow-x-auto rounded-xl border border-line sm:block">
        <table className="w-full min-w-[520px] text-left text-sm">
          <thead className="text-xs text-muted">
            <tr><th className="p-2"></th>{cols.map((c) => <th key={c} className="p-2"><J className="text-base text-ink">{COPULA_HEAD[c].jp}</J> <span lang="ja">{COPULA_HEAD[c].reading}</span><span className="block font-normal">{COPULA_HEAD[c].en}</span></th>)}</tr>
          </thead>
          <tbody className="divide-y divide-line">
            {COPULA.map((r) => (
              <tr key={r.label}>
                <td className="p-2 align-top text-muted">{r.label}</td>
                {cols.map((c) => (
                  <td key={c} className="p-2 align-top" lang="ja">
                    <span className="block font-display font-extrabold">{r[c][0]}</span>
                    {r[c][1] !== r[c][0] && <span className="block text-muted">{r[c][1]} <span lang="en" className="text-[10px]">plain</span></span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-1 text-xs text-muted">Top line polite, second line plain. じゃ is the spoken form of では: 静かではありません is more formal. 静かじゃないです is also common polite speech.</p>
    </div>
  )
}

// =====================================================================
// 2. Time & dates
// =====================================================================
const WEEK_SHORT = ['日', '月', '火', '水', '木', '金', '土']

function yearReading(y: number) {
  const r = numberToJapanese(y)?.reading ?? ''
  // 4, 7 and 9 change before 年: よねん, しちねん, くねん
  return r.replace(/よん$/, 'よ').replace(/なな$/, 'しち').replace(/きゅう$/, 'く') + 'ねん'
}

function DateWidget() {
  const [now] = useState(() => new Date())
  const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  const [value, setValue] = useState(() => iso(now))
  const [y, m, d] = value.split('-').map(Number)
  const ok = y > 0 && m >= 1 && m <= 12 && d >= 1 && d <= 31
  const date = new Date(y, m - 1, d)
  const wd = WEEKDAYS[date.getDay()]
  const jp = `${y}年${m}月${d}日（${WEEK_SHORT[date.getDay()]}）`
  const reading = ok ? `${yearReading(y)} ${MONTHS[m - 1].r} ${DAYS[d - 1].r}、${wd.r}` : ''
  const isToday = value === iso(now)
  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-bold tracking-widest text-muted uppercase">{isToday ? 'Today is' : 'That day is'}</p>
        <span className="flex items-center gap-2">
          <input type="date" value={value} onChange={(e) => e.target.value && setValue(e.target.value)} aria-label="Pick a date"
            className="rounded-lg border border-line bg-paper px-2 py-1 text-sm outline-none focus:border-ink" />
          {!isToday && <button onClick={() => setValue(iso(now))} className="rounded-full border border-line px-2.5 py-1 text-xs hover:border-ink">Today</button>}
        </span>
      </div>
      {ok && (
        <div className="mt-2 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p lang="ja" className="font-display text-2xl font-extrabold sm:text-3xl">{jp}</p>
            <p lang="ja" className="mt-1 text-muted">{reading}</p>
            <p className="mt-1 text-sm">{wd.en}, {date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
          </div>
          <Speak text={reading.replace(/ /g, '')} />
        </div>
      )}
      <p className="mt-3 text-sm text-muted">Japanese dates go big to small: year 年, month 月, day 日, then the weekday. Written in brackets, the weekday is just its first kanji: （{WEEK_SHORT[date.getDay()] ?? '月'}）.</p>
    </Card>
  )
}

const REL_COLS = ['−2', 'Last', 'This', 'Next', '+2']

export function TimeTopic() {
  return (
    <div>
      <DateWidget />
      <H>Days of the month 日</H>
      <p className="mt-1 text-sm text-muted">Days 1–10, 14, 20 and 24 use old Japanese numbers: <b className="text-r-particle">highlighted</b>. Tap any day to hear it.</p>
      <div className="mt-2 grid grid-cols-4 gap-1.5 sm:grid-cols-7">
        {DAYS.map((d) => <Tile key={d.n} top={`${d.n}日`} sub={d.r} say={d.r} hot={d.irregular} note={d.note} />)}
      </div>
      <p className="mt-2 text-xs text-muted">ついたち is only for the 1st of a month. “One day” as a length of time is いちにち (一日), written the same way.</p>

      <H>Months 月</H>
      <p className="mt-1 text-sm text-muted">Just number + がつ, but April, July and September have fixed readings.</p>
      <div className="mt-2 grid grid-cols-4 gap-1.5 sm:grid-cols-6">
        {MONTHS.map((mo, i) => <Tile key={i} top={`${i + 1}月`} sub={mo.r} say={mo.r} hot={mo.irregular} />)}
      </div>

      <H>Days of the week 曜日</H>
      <p className="mt-1 text-sm text-muted">Each day is named after a heavenly body or element: sun, moon, then the five elements fire, water, wood, metal, earth.</p>
      <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
        {WEEKDAYS.map((w) => (
          <li key={w.jp} className="flex items-center gap-3 rounded-xl border border-line bg-card p-2.5">
            <J className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-faint text-2xl">{w.kanji}</J>
            <span className="min-w-0 flex-1">
              <J className="text-lg">{w.jp}</J> <span lang="ja" className="text-sm text-muted">{w.r}</span>
              <span className="block text-sm">{w.en} <span className="text-muted">· {w.kanji} = {w.meaning}</span></span>
            </span>
            <Speak text={w.r} size="sm" slow={false} />
          </li>
        ))}
      </ul>

      <H>Telling the time 時</H>
      <div className="mt-2 grid grid-cols-4 gap-1.5 sm:grid-cols-6">
        {HOURS.map((h, i) => <Tile key={i} top={`${i + 1}時`} sub={h.r} say={h.r} hot={h.irregular} />)}
      </div>
      <p className="mt-3 text-sm text-muted">Minutes 分 are <b className="text-ink">ふん</b> or <b className="text-ink">ぷん</b> depending on the number before them (the same sound change as in counters). <b className="text-ink">半</b> (はん) = half past.</p>
      <div className="mt-2 grid grid-cols-3 gap-1.5 sm:grid-cols-7">
        {MINUTES.map((x) => <Tile key={x.n} top={<span lang="ja">{x.jp}</span>} sub={x.r} say={x.r} hot={x.p} note={x.alt ? `also ${x.alt}` : undefined} />)}
      </div>
      <p className="mt-2 text-xs text-muted">Highlighted = ぷん. 午前 (ごぜん) = a.m., 午後 (ごご) = p.m., and they go <b>before</b> the time: 午後三時.</p>
      <div className="mt-3"><ExList items={TIME_EXAMPLES} /></div>

      <H>Yesterday, next week, ago</H>
      {/* Phones: one card per row (day, week, month, year), no sideways scrolling. */}
      <div className="mt-2 grid gap-2 sm:hidden">
        {RELATIVE.map((r) => (
          <div key={r.row} className="rounded-2xl border border-line bg-card px-3 py-2">
            <p className="text-xs font-bold tracking-widest text-muted uppercase">{r.row}</p>
            <ul className="divide-y divide-line">
              {r.cells.map((c, i) => (
                <li key={c.jp}>
                  <button onClick={() => speak(c.r)} className="flex min-h-11 w-full items-center gap-3 py-1 text-left hover:bg-faint">
                    <span className="w-9 shrink-0 text-xs text-muted">{REL_COLS[i]}</span>
                    <span className="w-24 shrink-0"><J className="block text-base">{c.jp}</J><span lang="ja" className="block text-xs text-muted">{c.r}</span></span>
                    <span className="min-w-0 flex-1 text-xs text-muted">{c.en}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="mt-2 hidden overflow-x-auto rounded-2xl border border-line bg-card sm:block">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="text-xs text-muted"><tr><th className="p-2 text-left"></th>{REL_COLS.map((h) => <th key={h} className="p-2">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-line">
            {RELATIVE.map((r) => (
              <tr key={r.row}>
                <td className="p-2 text-muted">{r.row}</td>
                {r.cells.map((c) => (
                  <td key={c.jp} className="p-1.5 text-center">
                    <button onClick={() => speak(c.r)} title={c.en} className="w-full rounded-lg px-1 py-1 hover:bg-faint">
                      <J className="block text-base">{c.jp}</J>
                      <span lang="ja" className="block text-xs text-muted">{c.r}</span>
                    </button>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-muted">Tap a word to hear it. 明日 can also be read あす (formal), and 昨日 さくじつ (very formal). Time words like these take no に: 明日行きます, not 明日に行きます.</p>
      <p className="mt-3 text-sm text-muted">For “ago” add <b className="text-ink">前</b> (まえ); for “from now / later” add <b className="text-ink">後</b> (ご).</p>
      <div className="mt-2"><ExList items={AGO} /></div>
    </div>
  )
}

// =====================================================================
// 3. Katakana for foreign sounds
// =====================================================================
export function KatakanaExtraTopic() {
  return (
    <div>
      <p className="text-sm text-muted">Katakana adds small vowels (ァ ィ ゥ ェ ォ) to make sounds that Japanese words don't have. You read them as one syllable: ティ = “ti”, not “te-i”. Tap a word to hear it.</p>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {EXT_KATA.map((k) => (
          <div key={k.k} className="rounded-2xl border border-line bg-card p-3">
            <p className="flex items-baseline gap-2"><J className="text-3xl">{k.k}</J><span className="text-sm text-muted">{k.romaji}</span></p>
            <ul className="mt-1 space-y-0.5">
              {k.words.map((w) => (
                <li key={w.jp}><button onClick={() => speak(w.jp)} className="text-left hover:underline"><J>{w.jp}</J> <span className="text-xs text-muted">{w.en}</span></button></li>
              ))}
            </ul>
            {k.note && <p className="mt-1 text-xs text-muted">{k.note}</p>}
          </div>
        ))}
      </div>

      <H>Turning English into katakana</H>
      <div className="mt-2 grid gap-2 md:grid-cols-2">
        {KATA_RULES.map((r) => (
          <Card key={r.rule}>
            <p className="font-bold">{r.rule}</p>
            <p className="text-sm text-muted">{r.detail}</p>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {r.words.map((w) => (
                <li key={w.jp}><button onClick={() => speak(w.jp)} className="rounded-full border border-line px-2.5 py-0.5 text-sm hover:border-ink"><J>{w.jp}</J> <span className="text-xs text-muted">{w.en}</span></button></li>
              ))}
            </ul>
          </Card>
        ))}
      </div>

      <H>Made-in-Japan “English” 和製英語</H>
      <p className="mt-1 text-sm text-muted">These look English but an English speaker would not understand them. Japanese people use them every day.</p>
      <ul className="mt-2 divide-y divide-line rounded-2xl border border-line bg-card px-4">
        {WASEI.map((w) => (
          <li key={w.jp} className="flex items-center gap-3 py-2.5">
            <div className="min-w-0 flex-1">
              <J className="text-lg">{w.jp}</J> <span className="text-sm text-muted">“{w.looksLike}”</span>
              <p className="text-sm">= {w.means}</p>
            </div>
            <Speak text={w.jp} size="sm" slow={false} />
          </li>
        ))}
      </ul>
    </div>
  )
}

// =====================================================================
// 4. Pitch accent
// =====================================================================

/**
 * Draws high/low pitch for each mora, plus a following particle (hollow dot).
 * accent = the mora after which pitch drops; 0 = heiban (no drop).
 */
export function PitchGraph({ kana, accent, particle = 'が' }: { kana: string; accent: number; particle?: string }) {
  const morae = splitMora(kana).map((m) => m.kana)
  const n = morae.length
  const high = (i: number) => accent === 0 ? i > 0 : accent === 1 ? i === 0 : i > 0 && i < accent
  const W = 34, top = 10, low = 34, pad = 14
  const pts = [...morae, particle].map((_, i) => ({ x: pad + i * W, y: high(i) ? top : low }))
  const width = pad * 2 + n * W
  return (
    <svg viewBox={`0 0 ${width} 64`} width={width} height={64} role="img" aria-label={`${kana}: ${morae.map((_, i) => (high(i) ? 'high' : 'low')).join(', ')}; particle ${high(n) ? 'high' : 'low'}`} className="max-w-full text-r-detail">
      <polyline points={pts.slice(0, n).map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke="currentColor" strokeWidth="2.5" />
      <line x1={pts[n - 1].x} y1={pts[n - 1].y} x2={pts[n].x} y2={pts[n].y} stroke="currentColor" strokeWidth="2" strokeDasharray="3 3" />
      {pts.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={5} stroke="currentColor" strokeWidth="2" className={i < n ? 'fill-current' : 'fill-card'} />
      ))}
      <g className="fill-ink">
        {[...morae, particle].map((m, i) => (
          <text key={i} x={pad + i * W} y={58} textAnchor="middle" fontSize="15" lang="ja" className={i === n ? 'fill-muted' : ''}>{m}</text>
        ))}
      </g>
    </svg>
  )
}

export function PitchTopic() {
  return (
    <div>
      <Card className="text-sm">
        <p><b>Pitch accent</b> means each mora (beat) of a word is said <b>high</b> or <b>low</b>. English uses loudness (stress): “REcord” vs “reCORD”. Japanese uses pitch instead: the voice steps up or down.</p>
        <p className="mt-1 text-muted">In standard (Tokyo) Japanese the first and second mora are always different, and once the pitch drops inside a word it never rises again. Dictionaries write the pattern as a number: the mora after which it drops, or 0 if it never drops.</p>
      </Card>
      <H>The four patterns</H>
      <div className="mt-2 grid gap-2 md:grid-cols-2">
        {PITCH_TYPES.map((t) => (
          <Card key={t.key}>
            <p className="flex flex-wrap items-baseline gap-x-2"><J className="text-xl">{t.jp}</J><span lang="ja" className="text-sm text-muted">{t.r}</span><span className="text-sm">“{t.en}”</span></p>
            <p className="text-sm text-muted">{t.desc}</p>
            <div className="mt-2 flex items-center gap-3">
              <PitchGraph kana={t.word.kana} accent={t.word.accent} />
              <div className="min-w-0 text-sm">
                <J className="text-lg">{t.word.jp}</J> <span className="text-muted">[{t.word.accent}]</span>
                <p>{t.word.en}</p>
              </div>
              <span className="ml-auto"><Speak text={t.word.jp + 'が'} size="sm" /></span>
            </div>
          </Card>
        ))}
      </div>
      <p className="mt-2 text-xs text-muted">Filled dots are the word; the hollow dot is the particle が after it. Only the particle shows the difference between 平板 and 尾高.</p>

      <H>Same sounds, different words</H>
      <div className="mt-2 grid gap-2 md:grid-cols-2">
        {PITCH_PAIRS.map((p) => (
          <Card key={p.kana}>
            <ul className="grid gap-2">
              {p.words.map((w) => (
                <li key={w.jp} className="flex items-center gap-3">
                  <J className="w-8 shrink-0 text-2xl">{w.jp}</J>
                  <PitchGraph kana={w.kana} accent={w.accent} />
                  <span className="min-w-0 flex-1 text-sm">{w.en} <span className="text-muted">[{w.accent}]</span></span>
                  <Speak text={w.jp + 'が'} size="sm" slow={false} />
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-muted">{p.note}</p>
          </Card>
        ))}
      </div>

      <Card className="mt-4 text-sm">
        <p><b>Be honest with yourself about this:</b></p>
        <ul className="mt-1 list-disc space-y-0.5 pl-5 text-muted">
          <li>The 🔊 buttons use your device's built-in voice. It usually gets common words right, but it can get pitch wrong, especially for single words out of context. Use it as a rough guide, not a reference.</li>
          <li>Pitch differs by region: Kansai (Osaka, Kyoto) often has the opposite pattern (箸 and 橋 swap). Both are “correct”.</li>
          <li>Wrong pitch rarely stops you being understood; context does most of the work. Learn it gradually by shadowing real speakers.</li>
        </ul>
      </Card>
    </div>
  )
}

// =====================================================================
// 5. Social rules
// =====================================================================
export function CultureTopic() {
  return (
    <div>
      <H>Uchi and soto: in-group vs out-group 内・外</H>
      <Card className="mt-2 text-sm">
        <p>Japanese politeness depends on <b>who is on your side</b>. Your family and your company are “uchi” (inside); everyone else is “soto” (outside).</p>
        <p className="mt-1 text-muted">When you talk to outsiders about your own side, you lower your side, even your boss: no さん, humble verbs. Inside the company you call the same boss 田中さん or 田中部長 and use honorifics.</p>
      </Card>
      <div className="mt-2"><ExList items={CULTURE_EXAMPLES.uchi} /></div>

      <H>Saying no without saying no</H>
      <p className="mt-1 text-sm text-muted">A direct いいえ or できません can feel harsh. People hint instead, and listeners understand the hint.</p>
      <div className="mt-2"><ExList items={CULTURE_EXAMPLES.refuse} /></div>

      <H>Apologising a lot</H>
      <p className="mt-1 text-sm text-muted">Apologising is a way of keeping things smooth, not always an admission of fault. Thanking often comes with an apology for the trouble.</p>
      <div className="mt-2"><ExList items={CULTURE_EXAMPLES.sorry} /></div>

      <H>Gendered speech</H>
      <p className="mt-1 text-sm text-muted">Words for “I” and some sentence endings carry a gendered feel. Modern speech is less strict than textbooks and anime suggest; as a learner, <b className="text-ink">私 and neutral endings (よ, ね) are always safe</b>.</p>
      <ul className="mt-2 divide-y divide-line rounded-2xl border border-line bg-card px-4">
        {PRONOUNS.map((p) => (
          <li key={p.r} className="flex items-center gap-3 py-2">
            <span className="w-24 shrink-0"><J className="text-lg">{p.jp}</J><span lang="ja" className="block text-xs text-muted">{p.r}</span></span>
            <span className="min-w-0 flex-1 text-sm">{p.who}</span>
            <Speak text={p.r} size="sm" slow={false} />
          </li>
        ))}
      </ul>
      <ul className="mt-2 divide-y divide-line rounded-2xl border border-line bg-card px-4">
        {ENDINGS.map((e) => (
          <li key={e.jp} className="flex items-start gap-3 py-2.5">
            <J className={`grid min-w-12 shrink-0 place-items-center px-1.5 text-xl ${ROLES.particle.text}`}>{e.jp}</J>
            <div className="min-w-0 flex-1 text-sm">
              <p>{e.who}</p>
              <p><J>{e.ex.jp}</J> <span className="text-muted">{e.ex.en}</span></p>
            </div>
            <Speak text={e.ex.jp} size="sm" slow={false} />
          </li>
        ))}
      </ul>

      <H>Names and titles</H>
      <Card className="mt-2 text-sm">
        <p>Family name first: 山田花子 = Yamada (family) Hanako (given). Use the family name + a title unless invited to do otherwise. <b>Never put a title on your own name.</b></p>
        <p className="mt-1"><b>Avoid あなた (“you”).</b> It is grammatically correct, but saying it to someone's face sounds distant or even rude, and between couples it can mean “dear”. Use their name + さん, or leave “you” out: 何を食べますか.</p>
      </Card>
      <ul className="mt-2 divide-y divide-line rounded-2xl border border-line bg-card px-4">
        {SUFFIXES.map((s) => (
          <li key={s.jp} className="flex items-center gap-3 py-2">
            <span className="w-20 shrink-0"><J className="text-lg">〜{s.jp}</J>{s.r !== s.jp && <span lang="ja" className="block text-xs text-muted">{s.r}</span>}</span>
            <span className="min-w-0 flex-1 text-sm">{s.use}</span>
          </li>
        ))}
      </ul>
      <div className="mt-2"><ExList items={CULTURE_EXAMPLES.names} /></div>

      <H>A taste of Kansai-ben 関西弁</H>
      <p className="mt-1 text-sm text-muted">The dialect of Osaka and Kyoto, heard all over TV. You don't need to speak it, but you'll hear it.</p>
      <div className="mt-2 overflow-x-auto rounded-2xl border border-line bg-card">
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-muted"><tr><th className="p-3">Standard</th><th className="p-3">Kansai</th><th className="p-3">Meaning</th></tr></thead>
          <tbody className="divide-y divide-line">
            {KANSAI.map((k) => (
              <tr key={k.kansai}>
                <td className="p-3"><J className="text-base">{k.std}</J>{k.stdR !== k.std && <span lang="ja" className="block text-xs text-muted">{k.stdR}</span>}</td>
                <td className="p-3"><span className="flex items-center gap-2"><span><J className="text-base">{k.kansai}</J>{k.kansaiR !== k.kansai && <span lang="ja" className="block text-xs text-muted">{k.kansaiR}</span>}</span><Speak text={k.kansaiR} size="sm" slow={false} /></span></td>
                <td className="p-3">{k.en}{k.note && <span className="block text-xs text-muted">{k.note}</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// =====================================================================
// 6. Typing Japanese
// =====================================================================
export function TypingTopic() {
  const [text, setText] = useState('nihongo')
  const c = useMemo(() => convert(text), [text])
  return (
    <div>
      <p className="text-sm text-muted">Every phone and computer can type Japanese for free. You type romaji (or flick kana), the keyboard shows hiragana, and the space bar turns it into kanji.</p>
      <div className="mt-3 grid gap-2 md:grid-cols-2">
        {KEYBOARDS.map((k) => (
          <Card key={k.device}>
            <p className="font-bold">{k.device}</p>
            <ol className="mt-1 list-decimal space-y-0.5 pl-5 text-sm">{k.steps.map((s) => <li key={s}>{s}</li>)}</ol>
            <p className="mt-2 text-sm text-muted">{k.switch}</p>
          </Card>
        ))}
      </div>

      <H>Romaji input rules</H>
      <ul className="mt-2 divide-y divide-line rounded-2xl border border-line bg-card px-4">
        {ROMAJI_RULES.map((r) => (
          <li key={r.type} className="gap-3 py-2 text-sm sm:flex sm:items-start">
            <span className="flex shrink-0 items-center gap-3 sm:w-48">
              <code className="rounded bg-faint px-1.5 py-0.5 text-xs whitespace-nowrap">{r.type}</code>
              <span className="font-display font-extrabold" lang="ja">→ {r.get}</span>
            </span>
            <span className="mt-0.5 block min-w-0 flex-1 text-muted sm:mt-0">{r.note}</span>
          </li>
        ))}
      </ul>

      <H>Try it</H>
      <Card className="mt-2">
        <label htmlFor="typing" className="text-xs font-bold tracking-widest text-muted uppercase">Type romaji</label>
        <input id="typing" value={text} onChange={(e) => setText(e.target.value)} autoCapitalize="off" autoCorrect="off" spellCheck={false}
          placeholder="watashi ha gakusei desu" className="mt-2 w-full rounded-xl border border-line bg-paper px-3 py-2 text-xl outline-none focus:border-ink" />
        {c && !c.hasKanji ? (
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <div className="flex items-start justify-between gap-2 rounded-xl bg-faint p-3">
              <div className="min-w-0"><p className="text-xs text-muted">Hiragana</p><J className="text-2xl break-all">{c.hiragana}</J></div>
              <Speak text={c.hiragana} size="sm" slow={false} />
            </div>
            <div className="rounded-xl bg-faint p-3"><p className="text-xs text-muted">Katakana (F7)</p><J className="text-2xl break-all">{c.katakana}</J></div>
          </div>
        ) : c?.hasKanji ? <p className="mt-3 text-sm text-muted">That already has kanji; type romaji here to see it become kana.</p> : null}
        {c?.incomplete && <p className="mt-2 text-sm text-muted">Some letters aren't kana yet. Finish the syllable (e.g. “k” → “ka”).</p>}
        <p className="mt-3 text-xs text-muted">Try: <button className="underline" onClick={() => setText('kitte')}>kitte</button> · <button className="underline" onClick={() => setText("kon'ya")}>kon'ya</button> · <button className="underline" onClick={() => setText('ko-hi-')}>ko-hi-</button> · <button className="underline" onClick={() => setText('hon wo yomu')}>hon wo yomu</button> · <button className="underline" onClick={() => setText('xtsu')}>xtsu</button>. This box only shows kana; converting to kanji needs your device keyboard. It is also more forgiving than a real keyboard, which may need nn for ん.</p>
      </Card>
    </div>
  )
}
