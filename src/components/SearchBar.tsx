import { useT } from '../lib/i18n'
import { lazy, Suspense, useEffect, useRef, useState, type KeyboardEvent as KeyEvent } from 'react'

// Draw a kanji to search: stroke data and recogniser load only when opened.
const DrawSearch = lazy(() => import('./write/DrawSearch').then((m) => ({ default: m.DrawSearch })))
import { suggest, type Suggestion } from '../lib/suggest'

type Props = { value: string; onChange: (v: string) => void; onCommit: (v: string) => void }

/** Suggestions for the current text (empty until the lookup for it finishes). */
function useSuggestions(value: string, on: boolean): Suggestion[] {
  const [res, setRes] = useState<{ value: string; list: Suggestion[] }>({ value: '', list: [] })
  useEffect(() => {
    if (!on) return
    let live = true
    // Wait for a short pause in typing before looking anything up.
    const t = setTimeout(() => { suggest(value).then((list) => { if (live) setRes({ value, list }) }) }, 120)
    return () => { live = false; clearTimeout(t) }
  }, [value, on])
  return on && res.value === value ? res.list : []
}

export function SearchBar({ value, onChange, onCommit }: Props) {
  const ref = useRef<HTMLInputElement>(null)
  const [focused, setFocused] = useState(false)
  const [active, setActive] = useState(-1)
  // Text for which the list was closed (picked or Esc); it reopens when the text changes.
  const [closedFor, setClosedFor] = useState<string | null>(null)
  const [drawing, setDrawing] = useState(false)
  const t = useT()
  // Japanese keyboards use Enter to confirm a kana→kanji conversion; don't search then.
  const composing = useRef(false)
  const open = focused && value.trim().length > 0 && closedFor !== value
  const list = useSuggestions(value, open)
  const shown = open && list.length > 0
  const sel = active < list.length ? active : -1

  // Press "/" anywhere to jump to the search box (desktop).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '/' && document.activeElement !== ref.current) { e.preventDefault(); ref.current?.focus() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const change = (v: string) => { setActive(-1); onChange(v) }

  const pick = (s: Suggestion) => {
    setActive(-1)
    onChange(s.value)
    if (s.commit) { setClosedFor(s.value); onCommit(s.value); ref.current?.blur() }
    else ref.current?.focus()
  }

  const onKeyDown = (e: KeyEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing || composing.current || e.keyCode === 229) return
    if (!shown) return
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((sel + 1) % list.length) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(sel <= 0 ? list.length - 1 : sel - 1) }
    else if ((e.key === 'Enter' || e.key === 'Tab') && sel >= 0) { e.preventDefault(); pick(list[sel]) }
    else if (e.key === 'Escape') { setClosedFor(value); setActive(-1) }
  }

  return (
    <div className="relative">
      <form
        onSubmit={(e) => { e.preventDefault(); if (composing.current) return; setClosedFor(value); onCommit(value); ref.current?.blur() }}
        className={`flex items-center gap-2 rounded-2xl border bg-card px-4 py-2.5 shadow-sm transition ${focused ? 'border-ink ring-4 ring-ink/5' : 'border-line'}`}
      >
        <span aria-hidden className="font-display text-xl text-muted">あ</span>
        <input
          ref={ref}
          value={value}
          onChange={(e) => change(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={onKeyDown}
          onCompositionStart={() => { composing.current = true }}
          onCompositionEnd={() => { setTimeout(() => { composing.current = false }, 0) }}
          placeholder={t('Romaji, kana, kanji or English: taberu')}
          aria-label="Word or sentence in romaji, kana, kanji or English"
          role="combobox" aria-expanded={shown} aria-controls="nn-suggest" aria-autocomplete="list"
          aria-activedescendant={sel >= 0 ? `nn-sug-${sel}` : undefined}
          autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false} enterKeyHint="search"
          className="min-w-0 flex-1 bg-transparent py-2 text-xl outline-none placeholder:text-muted/70"
        />
        {value && (
          <button type="button" onClick={() => { change(''); ref.current?.focus() }} aria-label="Clear"
            className="rounded-full px-2 text-xl leading-none text-muted hover:text-ink">×</button>
        )}
        <button type="button" onClick={() => setDrawing(true)} title="Draw a kanji to search" aria-label="Draw a kanji to search"
          className="inline-flex h-10 min-w-10 shrink-0 items-center justify-center gap-1 rounded-full border border-line px-2.5 text-sm text-muted hover:border-ink hover:text-ink sm:h-9">✎<span className="sr-only sm:not-sr-only">Draw</span></button>
        <kbd className="hidden rounded border border-line px-1.5 text-xs text-muted lg:inline">/</kbd>
      </form>
      {drawing && (
        <Suspense fallback={null}>
          <DrawSearch onClose={() => setDrawing(false)} onPick={(c) => { setDrawing(false); change(value + c); ref.current?.focus() }} />
        </Suspense>
      )}

      {shown && (
        <ul id="nn-suggest" role="listbox" aria-label="Suggestions"
          className="absolute inset-x-0 top-full z-30 mt-1.5 max-h-[60vh] overflow-y-auto rounded-2xl border border-line bg-card p-1 shadow-lg">
          {list.map((s, i) => (
            <li key={`${s.kind}-${s.value}-${i}`} id={`nn-sug-${i}`} role="option" aria-selected={i === sel}
              // Keep focus in the box so the tap registers before blur closes the list.
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pick(s)}
              onMouseEnter={() => setActive(i)}
              className={`flex cursor-pointer items-baseline gap-3 rounded-xl px-3 py-2 ${i === sel ? 'bg-faint' : ''}`}>
              <span lang="ja" className="shrink-0 font-display text-lg font-extrabold">{s.jp}</span>
              {s.kind === 'word' && s.reading !== s.jp && <span lang="ja" className="shrink-0 text-sm text-muted">{s.reading}</span>}
              <span className="min-w-0 flex-1 truncate text-sm text-muted">{s.en}</span>
              <span className="shrink-0 text-[11px] font-bold tracking-wide text-muted uppercase">
                {s.kind === 'phrase' ? 'phrase' : s.commit ? 'word' : 'insert'}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
