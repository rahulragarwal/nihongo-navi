type Props = { items: string[]; onPick: (w: string) => void; onClear: () => void; layout: 'chips' | 'list' }

export function History({ items, onPick, onClear, layout }: Props) {
  if (!items.length) {
    return layout === 'list'
      ? <p className="rounded-2xl border border-dashed border-line p-4 text-sm text-muted">Words you look up will be listed here.</p>
      : null
  }
  if (layout === 'chips') {
    return (
      // Wraps instead of scrolling sideways; only the latest few on phones.
      <div className="flex flex-wrap items-center gap-2" aria-label="Recent searches">
        {items.slice(0, 8).map((w, i) => (
          <button key={w} onClick={() => onPick(w)}
            className={`${i >= 4 ? 'hidden sm:inline-block' : ''} min-h-11 max-w-[10rem] truncate rounded-full border border-line bg-card px-3 py-1 text-sm text-muted hover:border-ink hover:text-ink sm:min-h-0`}>{w}</button>
        ))}
        <button onClick={onClear} aria-label="Clear recent searches"
          className="min-h-11 rounded-full px-2 py-1 text-xs text-muted underline underline-offset-4 hover:text-ink sm:min-h-0">Clear</button>
      </div>
    )
  }
  return (
    <nav className="rounded-2xl border border-line bg-card p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-bold uppercase tracking-widest text-muted">Recent</h3>
        <button onClick={onClear} aria-label="Clear recent searches" className="min-h-11 px-2 text-xs text-muted hover:text-ink sm:min-h-0">Clear</button>
      </div>
      <ul className="mt-2 space-y-0.5">
        {items.map((w) => (
          <li key={w}><button onClick={() => onPick(w)} className="min-h-11 w-full truncate rounded-lg px-2 py-1 text-left hover:bg-paper sm:min-h-0">{w}</button></li>
        ))}
      </ul>
    </nav>
  )
}
