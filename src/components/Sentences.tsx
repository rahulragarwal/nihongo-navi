import { useState } from 'react'
import { ROLES, ROLE_ORDER } from '../data/roles'
import type { Sentence } from '../data/samples'
import { useSettings } from '../lib/settings'
import { SentenceCard, type Mode } from './SentenceCard'

const MODES: { key: Mode; label: string; hint: string }[] = [
  { key: 'full', label: 'Full', hint: 'The complete, polite sentence' },
  { key: 'order', label: 'Order', hint: 'The sentence in blocks: the verb always comes last' },
  { key: 'drop', label: 'What can go', hint: 'Parts you can leave out or shorten when speaking' },
  { key: 'spoken', label: 'Spoken', hint: 'How people actually say it casually' },
  { key: 'ways', label: 'Ways to say it', hint: 'The same sentence from formal letters to slang' },
]

export function Sentences({ items, onGuide }: { items: Sentence[]; onGuide: () => void }) {
  const [mode, setMode] = useState<Mode>('full')
  const [readings, setReadings] = useState(true)
  const [settings, setSettings] = useSettings()

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xs font-bold tracking-widest text-muted uppercase">In a sentence</h2>
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <label className="flex cursor-pointer items-center gap-1.5 text-sm text-muted">
            <input type="checkbox" checked={readings} onChange={(e) => setReadings(e.target.checked)} className="accent-ink" />
            Readings
          </label>
          <label className="flex cursor-pointer items-center gap-1.5 text-sm text-muted" title="Show how each word sounds in English letters">
            <input type="checkbox" checked={settings.romaji} onChange={(e) => setSettings({ romaji: e.target.checked })} className="accent-ink" />
            Romaji
          </label>
          <label className="flex cursor-pointer items-center gap-1.5 text-sm text-muted" title="Show a short English meaning under each word">
            <input type="checkbox" checked={settings.meanings} onChange={(e) => setSettings({ meanings: e.target.checked })} className="accent-ink" />
            Meanings
          </label>
          <div role="tablist" aria-label="Sentence view" className="flex max-w-full overflow-x-auto rounded-full border border-line bg-card p-0.5 [scrollbar-width:none]">
            {MODES.map((m) => (
              <button key={m.key} role="tab" aria-selected={mode === m.key} title={m.hint} onClick={() => setMode(m.key)}
                className={`shrink-0 rounded-full px-3 py-1 text-sm whitespace-nowrap transition ${mode === m.key ? 'bg-ink text-card' : 'text-muted hover:text-ink'}`}>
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
        {items.map((s, i) => <SentenceCard key={i} s={s} mode={mode} readings={readings} romaji={settings.romaji} meanings={settings.meanings} />)}
      </div>
    </section>
  )
}
