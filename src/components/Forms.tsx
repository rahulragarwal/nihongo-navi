import { LEVELS, type Entry } from '../data/samples'

export function Forms({ entry }: { entry: Entry }) {
  return (
    <section className="rounded-2xl border border-line bg-card p-4 sm:p-5">
      <h3 className="flex items-center justify-between text-xs font-bold tracking-widest text-muted uppercase">
        <span>Forms</span><span className="font-normal normal-case tracking-normal">formal ↓ casual</span>
      </h3>
      <ol className="mt-3 space-y-1">
        {entry.forms.map((f) => (
          <li key={f.jp} className={`grid grid-cols-[5.5rem_1fr] gap-3 rounded-xl px-2 py-2 ${f.isWord ? 'bg-faint' : ''}`}>
            <span className="pt-1 text-xs font-bold text-muted">{LEVELS[f.level]}</span>
            <div className="min-w-0">
              <p lang="ja" className="font-display text-xl font-extrabold">
                {f.jp}
                {f.reading && f.reading !== f.jp && <span className="block font-sans text-sm font-normal text-muted sm:ml-2 sm:inline">{f.reading}</span>}
                {f.isWord && <span className="ml-2 rounded-full border border-line px-2 py-0.5 align-middle font-sans text-[11px] font-normal text-muted">your word</span>}
              </p>
              <p className="text-sm text-muted">{f.note}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
