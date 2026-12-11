type Props = { items: string[]; onPick: (w: string) => void; onClear: () => void; layout: 'chips' | 'list' }

export function History({ items, onPick, onClear, layout }: Props) {
  if (!items.length) {
    return layout === 'list'
      ? <p className="rounded-2xl border border-dashed border-line p-4 text-sm text-muted">Words you look up will be listed here.</p>
      : null
  }
  if (layout === 'chips') {
    return (
      <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
        {items.map((w) => (
          <button key={w} onClick={() => onPick(w)}
            className="shrink-0 rounded-full border border-line bg-card px-3 py-1 text-sm text-muted hover:border-ink hover:text-ink">{w}</button>
        ))}
      </div>
    )
  }
  return (
    <nav className="rounded-2xl border border-line bg-card p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-bold uppercase tracking-widest text-muted">Recent</h3>
        <button onClick={onClear} className="text-xs text-muted hover:text-ink">Clear</button>
      </div>
      <ul className="mt-2 space-y-0.5">
        {items.map((w) => (
          <li key={w}><button onClick={() => onPick(w)} className="w-full truncate rounded-lg px-2 py-1 text-left hover:bg-paper">{w}</button></li>
        ))}
      </ul>
    </nav>
  )
}
