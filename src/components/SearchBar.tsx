import { useEffect, useRef, useState } from 'react'

type Props = { value: string; onChange: (v: string) => void; onCommit: (v: string) => void }

export function SearchBar({ value, onChange, onCommit }: Props) {
  const ref = useRef<HTMLInputElement>(null)
  const [focused, setFocused] = useState(false)

  // Press "/" anywhere to jump to the search box (desktop).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '/' && document.activeElement !== ref.current) { e.preventDefault(); ref.current?.focus() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <form
      onSubmit={(e) => { e.preventDefault(); onCommit(value); ref.current?.blur() }}
      className={`flex items-center gap-2 rounded-2xl border bg-card px-4 py-2.5 shadow-sm transition ${focused ? 'border-ink ring-4 ring-ink/5' : 'border-line'}`}
    >
      <span aria-hidden className="font-display text-xl text-muted">あ</span>
      <input
        ref={ref}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder="Type romaji: taberu, arigatou, ko-hi-"
        aria-label="Japanese word in romaji or kana"
        autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false} enterKeyHint="search"
        className="min-w-0 flex-1 bg-transparent py-2 text-xl outline-none placeholder:text-muted/70"
      />
      {value && (
        <button type="button" onClick={() => { onChange(''); ref.current?.focus() }} aria-label="Clear"
          className="rounded-full px-2 text-xl leading-none text-muted hover:text-ink">×</button>
      )}
      <kbd className="hidden rounded border border-line px-1.5 text-xs text-muted lg:inline">/</kbd>
    </form>
  )
}
