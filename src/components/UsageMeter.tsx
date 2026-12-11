import type { Entry } from '../data/samples'

/** Compact meter: daily talk ↔ official writing, plus how common the word is. */
export function UsageMeter({ entry }: { entry: Entry }) {
  const where =
    entry.register < 30 ? 'Mostly everyday talk'
    : entry.register < 55 ? 'Both talk and writing'
    : entry.register < 80 ? 'Leans to formal writing'
    : 'Mostly official / written'
  return (
    <div className="grid gap-x-8 gap-y-4 sm:grid-cols-[3fr_2fr]">
      <div>
        <p className="flex items-baseline justify-between gap-2 text-sm">
          <span className="text-xs font-bold tracking-widest text-muted uppercase">Where you'll hear it</span>
          <b>{where}</b>
        </p>
        <div className="relative mt-3 h-1.5 rounded-full bg-gradient-to-r from-line to-muted/50">
          <span className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-card bg-ink shadow"
            style={{ left: `${entry.register}%` }} />
        </div>
        <div className="mt-1.5 flex justify-between text-xs text-muted"><span>Daily talk</span><span>Official letters</span></div>
      </div>
      <div>
        <p className="flex items-baseline justify-between gap-2 text-sm">
          <span className="text-xs font-bold tracking-widest text-muted uppercase">How common</span>
          <b>{entry.common}/5</b>
        </p>
        <div className="mt-3 flex gap-1" aria-hidden>
          {[1, 2, 3, 4, 5].map((n) => <span key={n} className={`h-1.5 flex-1 rounded-full ${n <= entry.common ? 'bg-ink' : 'bg-line'}`} />)}
        </div>
        <div className="mt-1.5 flex justify-between text-xs text-muted"><span>Rare</span><span>Every day</span></div>
      </div>
    </div>
  )
}
