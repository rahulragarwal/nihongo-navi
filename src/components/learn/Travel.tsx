import { useEffect, useMemo, useState } from 'react'
import { TRAVEL, type TravelPhrase } from '../../data/travel'
import { speak } from '../../lib/speech'
import { Speak } from '../Speak'
import { Ja } from './Ja'

/** Lower-case and drop spaces/punctuation so "eki wa" matches "ekiwa" and "Kin'en" matches "kinen". */
const norm = (s: string) => s.toLowerCase().replace(/[\s'’\-,.!?、。！？]/g, '')

function matches(p: TravelPhrase, q: string) {
  if (!q) return true
  const words = q.toLowerCase().split(/\s+/).filter(Boolean)
  const en = `${p.en} ${p.note ?? ''}`.toLowerCase()
  const jp = norm(`${p.jp}${p.reading}${p.romaji}`)
  // Every typed word must appear in the English, or the whole query in the romaji/Japanese.
  return words.every((w) => en.includes(w)) || jp.includes(norm(q))
}

const scrollTo = (id: string) => {
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  document.getElementById(id)?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
}

function Row({ p, romaji }: { p: TravelPhrase; romaji: boolean }) {
  return (
    <li className="flex items-start gap-2 py-3">
      <div className="min-w-0 flex-1">
        <button type="button" onClick={() => speak(p.jp)} title="Tap to hear it"
          className="-mx-2 block min-h-11 rounded-xl px-2 py-1 text-left hover:bg-faint">
          <span className="block"><Ja jp={p.jp} reading={p.reading} romaji={false} className="font-display text-xl leading-loose font-extrabold break-words" /></span>
          {romaji && <span className="block text-sm text-muted italic">{p.romaji}</span>}
        </button>
        <p className="mt-0.5 text-sm font-medium">{p.en}</p>
        {p.note && <p className="text-sm text-muted">{p.note}</p>}
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1.5">
        <Speak text={p.jp} size="sm" />
        <a href={`#/word/${encodeURIComponent(p.jp)}`} title="See it word by word"
          className="inline-flex min-h-10 items-center rounded-full border border-line px-3 text-xs text-muted hover:border-ink hover:text-ink sm:min-h-8">Look up</a>
      </div>
    </li>
  )
}

export function TravelTopic({ initial }: { initial?: string }) {
  const [q, setQ] = useState('')
  // #/learn/travel/food opens at that group.
  useEffect(() => { if (initial) document.getElementById(`travel-${initial}`)?.scrollIntoView({ block: 'start' }) }, [initial])
  const [romaji, setRomaji] = useState(true)
  const groups = useMemo(() => TRAVEL.map((g) => ({ ...g, phrases: g.phrases.filter((p) => matches(p, q.trim())) })), [q])
  const total = groups.reduce((n, g) => n + g.phrases.length, 0)
  const all = TRAVEL.reduce((n, g) => n + g.phrases.length, 0)

  return (
    <div>
      <p className="text-sm text-muted">
        {all} polite phrases for a trip to Japan. Tap a phrase to hear it, or <b className="text-ink">Look up</b> to see it broken down word by word.
        The です / ます forms here are right for staff and strangers.
      </p>

      <div className="mt-4 rounded-2xl border border-line bg-card p-3 sm:p-4">
        <label htmlFor="travel-q" className="text-xs font-bold tracking-widest text-muted uppercase">Search travel phrases</label>
        <input id="travel-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} autoCapitalize="off" spellCheck={false}
          placeholder="toilet, card, allergy, eki…"
          className="mt-2 w-full rounded-xl border border-line bg-paper px-3 py-2 text-base outline-none focus:border-ink" />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="text-muted">{q.trim() ? `${total} of ${all} match` : 'Search in English or romaji'}</span>
          <label className="flex min-h-11 cursor-pointer items-center gap-2 sm:min-h-0">
            <input type="checkbox" checked={romaji} onChange={(e) => setRomaji(e.target.checked)} className="h-4 w-4 accent-current" />
            Show romaji
          </label>
        </div>
      </div>

      {/* Jump links wrap onto several lines instead of scrolling sideways. */}
      <nav aria-label="Situations" className="mt-3 flex flex-wrap gap-1.5">
        {groups.map((g) => (
          <button key={g.key} type="button" onClick={() => scrollTo(`travel-${g.key}`)} disabled={!g.phrases.length}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line bg-card px-3 py-1 text-sm hover:border-ink disabled:opacity-40 sm:min-h-9">
            {g.title}<span className="text-xs text-muted">{g.phrases.length}</span>
          </button>
        ))}
      </nav>

      {total === 0 && <p className="mt-6 rounded-2xl border border-line bg-card p-4 text-sm text-muted">No phrase matches “{q}”. Try a simpler word, such as “train” or “pay”.</p>}

      {groups.filter((g) => g.phrases.length).map((g) => (
        <section key={g.key} id={`travel-${g.key}`} className="scroll-mt-24">
          <h3 className="mt-6 flex items-baseline gap-2 text-xs font-bold tracking-widest text-muted uppercase">
            {g.title}<span lang="ja" className="font-display text-sm tracking-normal normal-case">{g.jp}</span>
          </h3>
          <p className="mt-1 text-sm text-muted">{g.blurb}</p>
          <ul className="mt-2 divide-y divide-line rounded-2xl border border-line bg-card px-4">
            {g.phrases.map((p) => <Row key={p.jp} p={p} romaji={romaji} />)}
          </ul>
        </section>
      ))}
    </div>
  )
}
