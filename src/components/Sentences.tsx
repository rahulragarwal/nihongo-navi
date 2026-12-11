import { useState, type ReactNode } from 'react'
import { ROLES, ROLE_ORDER } from '../data/roles'
import type { Sentence } from '../data/samples'
import { useSettings } from '../lib/settings'
import { tatoebaUrl } from '../lib/dictionary'
import { SentenceCard, type Mode } from './SentenceCard'

const MODES: { key: Mode; label: string; hint: string }[] = [
  { key: 'full', label: 'Full', hint: 'The complete, polite sentence' },
  { key: 'order', label: 'Order', hint: 'The sentence in blocks: the verb always comes last' },
  { key: 'drop', label: 'What can go', hint: 'Parts you can leave out or shorten when speaking' },
  { key: 'spoken', label: 'Spoken', hint: 'How people actually say it casually' },
  { key: 'ways', label: 'Ways to say it', hint: 'The same sentence from formal letters to slang' },
]

/** A toggle chip: 44 px tall on phones, compact from sm up. */
export function Chip({ on, onClick, title, children }: { on: boolean; onClick: () => void; title?: string; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} title={title}
      className={`min-h-11 rounded-full border px-3 py-1 text-sm transition sm:min-h-0 ${on ? 'border-ink bg-ink text-card' : 'border-line bg-card text-muted hover:border-ink hover:text-ink'}`}>
      {on ? '✓ ' : ''}{children}
    </button>
  )
}

/** Dictionary sentences carry their Tatoeba id and author; hand-written samples have neither. */
type Item = Sentence & { id?: string; by?: string }

export function Sentences({ items, onGuide }: { items: Item[]; onGuide: () => void }) {
  const [mode, setMode] = useState<Mode>('full')
  const [readings, setReadings] = useState(true)
  const [settings, setSettings] = useSettings()

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xs font-bold tracking-widest text-muted uppercase">In a sentence</h2>
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <Chip on={readings} onClick={() => setReadings(!readings)} title="Show kana over the kanji">Readings</Chip>
          <Chip on={settings.romaji} onClick={() => setSettings({ romaji: !settings.romaji })} title="Show how each word sounds in English letters">Romaji</Chip>
          <Chip on={settings.meanings} onClick={() => setSettings({ meanings: !settings.meanings })} title="Show a short English meaning under each word">Meanings</Chip>
          <div role="tablist" aria-label="Sentence view" className="flex flex-wrap rounded-2xl border border-line bg-card p-0.5 sm:flex-nowrap sm:rounded-full">
            {MODES.map((m) => (
              <button key={m.key} role="tab" aria-selected={mode === m.key} title={m.hint} onClick={() => setMode(m.key)}
                className={`min-h-11 shrink-0 rounded-full px-3 py-1 text-sm whitespace-nowrap transition sm:min-h-0 ${mode === m.key ? 'bg-ink text-card' : 'text-muted hover:text-ink'}`}>
                {m.label}
              </button>
            ))}
          </div>
        </div>
      </div>
      <p className="mt-1 text-sm text-muted">
        {MODES.find((m) => m.key === mode)!.hint}.
        {mode === 'order' && <button onClick={onGuide} className="ml-1.5 text-ink underline underline-offset-4">How Japanese word order works</button>}
      </p>

      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs">
        {ROLE_ORDER.map((k) => (
          <li key={k} className="flex items-center gap-1.5">
            <span className={`h-2 w-2 rounded-full ${ROLES[k].dot}`} /><span className={ROLES[k].text}>{ROLES[k].label}</span>
          </li>
        ))}
      </ul>

      <div className="mt-3 space-y-3">
        {items.map((s, i) => (
          <div key={i}>
            <SentenceCard s={s} mode={mode} readings={readings} romaji={settings.romaji} meanings={settings.meanings} />
            {s.id && (
              <p className="mt-1 px-1 text-xs text-muted">
                <a href={tatoebaUrl(s.id)} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-ink">Tatoeba #{s.id}</a>
                {s.by && ` by ${s.by}`} · CC BY 2.0 FR
              </p>
            )}
          </div>
        ))}
        {items.length > 0 && <p className="text-xs text-muted">Tip: tap any Japanese word to hear it.</p>}
      </div>
    </section>
  )
}
