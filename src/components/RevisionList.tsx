import { useMemo, useState } from 'react'
import { KANA_BASIC, KANA_COMBO, KANA_VOICED, kanaOf } from '../data/learn'
import { KANJI, type Kanji } from '../data/kanji'
import { Speak } from './Speak'

import type { Status } from '../lib/srs'
type Filter = 'all' | Status

const STATUS: Record<Status, { label: string; cls: string }> = {
  new: { label: 'New', cls: 'border-line text-muted' },
  practise: { label: 'Learning', cls: 'border-r-particle/40 bg-r-particle/10 text-r-particle' },
  young: { label: 'Young', cls: 'border-r-action/30 text-r-action' },
  known: { label: 'Known', cls: 'border-r-action/40 bg-r-action/10 text-r-action' },
}


const Badge = ({ s }: { s: Status }) => (
  <span className={`rounded-full border px-2 py-0.5 text-[11px] font-bold whitespace-nowrap ${STATUS[s].cls}`}>{STATUS[s].label}</span>
)

const romajiLabel = (r: string) => (r === 'nn' ? 'n' : r === 'wo' ? 'o (wo)' : r)

type Props = {
  deck: 'hiragana' | 'katakana' | 'kanji'
  /** Kanji to list (defaults to the starter set). */
  kanji?: Kanji[]
  status: (id: string) => Status
  renderCard: (k: Kanji) => React.ReactNode
}

export function RevisionList({ deck, kanji = KANJI, status, renderCard }: Props) {
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [open, setOpen] = useState<string | null>(null)
  const query = q.trim().toLowerCase()

  const kanaGroups = useMemo(() => [
    { title: 'Basic sounds', rows: KANA_BASIC.flat() },
    { title: 'Voiced (が, ざ, だ, ば, ぱ)', rows: KANA_VOICED.flat() },
    { title: 'Combined sounds (きゃ, しゅ, ちょ…)', rows: KANA_COMBO.flat() },
  ].map((g) => ({ ...g, rows: g.rows.filter((r) => r && r !== 'di' && r !== 'du') })), [])

  const prefix = deck === 'hiragana' ? 'h:' : 'k:'
  const counts = (ids: string[]) => {
    const c: Record<Status, number> = { new: 0, practise: 0, young: 0, known: 0 }
    ids.forEach((id) => c[status(id)]++)
    return c
  }

  const allIds = deck === 'kanji' ? kanji.map((k) => 'kj:' + k.k) : kanaGroups.flatMap((g) => g.rows.map((r) => prefix + r))
  const c = counts(allIds)

  const toolbar = (
    <div className="flex flex-wrap items-center gap-2 print:hidden">
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={deck === 'kanji' ? 'Search: tree, き, 木…' : 'Search: ka, か, カ…'}
        className="w-full rounded-full border border-line bg-card px-4 py-1.5 text-sm outline-none focus:border-ink sm:w-auto sm:min-w-0 sm:flex-1" />
      <div className="flex flex-wrap rounded-2xl border border-line bg-card p-0.5 text-sm sm:rounded-full">
        {(['all', 'new', 'practise', 'young', 'known'] as Filter[]).map((f) => (
          <button key={f} onClick={() => setFilter(f)}
            className={`min-h-11 rounded-full px-2.5 py-1 whitespace-nowrap sm:min-h-0 ${filter === f ? 'bg-ink text-card' : 'text-muted hover:text-ink'}`}>
            {f === 'all' ? `All ${allIds.length}` : `${STATUS[f].label} ${c[f]}`}
          </button>
        ))}
      </div>
      <button onClick={() => window.print()} className="rounded-full border border-line bg-card px-3 py-1.5 text-sm hover:border-ink">Print</button>
    </div>
  )

  // Progress bar across the deck
  const bar = (
    <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-faint print:hidden" title={`${c.known} known (21+ days) · ${c.young} young · ${c.practise} learning · ${c.new} new`}>
      <span className="bg-r-action" style={{ width: `${(c.known / allIds.length) * 100}%` }} />
      <span className="bg-r-action/40" style={{ width: `${(c.young / allIds.length) * 100}%` }} />
      <span className="bg-r-particle" style={{ width: `${(c.practise / allIds.length) * 100}%` }} />
    </div>
  )

  if (deck === 'kanji') {
    const rows = kanji.filter((k) => {
      const s = status('kj:' + k.k)
      if (filter !== 'all' && s !== filter) return false
      if (!query) return true
      return [k.k, k.meaning, k.on, k.kun, ...k.words.flatMap((w) => [w.w, w.r, w.en])].join(' ').toLowerCase().includes(query)
    })
    return (
      <div>
        {toolbar}{bar}
        <div className="mt-4 overflow-hidden rounded-2xl border border-line bg-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line text-xs text-muted">
              <tr><th className="p-3">Kanji</th><th className="p-3">Meaning</th><th className="hidden p-3 sm:table-cell">Readings</th><th className="hidden p-3 md:table-cell">Parts</th><th className="p-3 text-right">Status</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((k) => {
                const id = 'kj:' + k.k
                const isOpen = open === id
                return (
                  <FragmentRow key={id}>
                    <tr onClick={() => setOpen(isOpen ? null : id)} className="cursor-pointer hover:bg-faint">
                      <td className="p-3"><span lang="ja" className="font-display text-3xl font-extrabold">{k.k}</span></td>
                      <td className="p-3"><b>{k.meaning}</b><span className="block text-xs text-muted">{k.strokes} strokes</span>
                        <span lang="ja" className="block text-xs text-muted sm:hidden">{k.on}{k.kun && ` · ${k.kun}`}</span></td>
                      <td lang="ja" className="hidden p-3 sm:table-cell"><span className="text-xs text-muted">on</span> {k.on}{k.kun && <><br /><span className="text-xs text-muted">kun</span> {k.kun}</>}</td>
                      <td lang="ja" className="hidden p-3 md:table-cell">{k.parts?.length ? k.parts.map((p) => p.k).join(' + ') : <span className="text-xs text-muted">{k.kind === 'picture' ? 'picture' : '—'}</span>}</td>
                      <td className="p-3 text-right"><Badge s={status(id)} /></td>
                    </tr>
                    {isOpen && <tr><td colSpan={5} className="bg-faint p-3">{renderCard(k)}</td></tr>}
                  </FragmentRow>
                )
              })}
            </tbody>
          </table>
          {!rows.length && <p className="p-4 text-sm text-muted">Nothing matches.</p>}
        </div>
        <p className="mt-2 text-xs text-muted print:hidden">Tap a row for its memory card.</p>
      </div>
    )
  }

  return (
    <div>
      {toolbar}{bar}
      {kanaGroups.map((g) => {
        const rows = g.rows.filter((r) => {
          const s = status(prefix + r)
          if (filter !== 'all' && s !== filter) return false
          if (!query) return true
          return [r, romajiLabel(r), kanaOf(r, false), kanaOf(r, true)].join(' ').toLowerCase().includes(query)
        })
        if (!rows.length) return null
        return (
          <section key={g.title} className="mt-5 break-inside-avoid">
            <h3 className="text-xs font-bold tracking-widest text-muted uppercase">{g.title}</h3>
            <ul className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
              {rows.map((r) => {
                const main = kanaOf(r, deck === 'katakana')
                const other = kanaOf(r, deck === 'hiragana')
                return (
                  <li key={r} className="flex items-center gap-2 rounded-xl border border-line bg-card px-3 py-2">
                    <span lang="ja" className="font-display text-3xl font-extrabold">{main}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-bold">{romajiLabel(r)}</span>
                      <span lang="ja" className="block text-sm text-muted">{other}</span>
                    </span>
                    <span className="flex flex-col items-end gap-1">
                      <Badge s={status(prefix + r)} />
                      <span className="print:hidden"><Speak text={main} size="sm" slow={false} /></span>
                    </span>
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
    </div>
  )
}

function FragmentRow({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
