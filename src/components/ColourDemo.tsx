import { ROLES, type Role } from '../data/roles'

const DEMO: { jp: string; rt?: string; role: Role; en: string }[] = [
  { jp: '私', rt: 'わたし', role: 'topic', en: 'I' },
  { jp: 'は', role: 'particle', en: 'topic' },
  { jp: '毎朝', rt: 'まいあさ', role: 'detail', en: 'every morning' },
  { jp: 'パン', role: 'object', en: 'bread' },
  { jp: 'を', role: 'particle', en: 'object' },
  { jp: '食べます', rt: 'たべます', role: 'action', en: 'eat' },
]

/** One sentence that shows how the colours work, for the welcome screen. */
export function ColourDemo({ onTry }: { onTry: (s: string) => void }) {
  return (
    <div className="mx-auto mt-8 max-w-xl rounded-2xl border border-line bg-card p-4 text-left sm:p-5">
      <p className="text-xs font-bold tracking-widest text-muted uppercase">How to read the colours</p>
      <p lang="ja" className="mt-3 flex flex-wrap items-end gap-x-1 gap-y-2 font-display text-2xl font-extrabold sm:text-3xl">
        {DEMO.map((d) => (
          <span key={d.jp} className="inline-flex flex-col items-center">
            <span className={ROLES[d.role].text}>{d.rt ? <ruby>{d.jp}<rt>{d.rt}</rt></ruby> : d.jp}</span>
            <span className={`mt-1 font-sans text-[11px] font-bold tracking-wide uppercase ${ROLES[d.role].text.split(' ')[0]}`}>{d.role === 'particle' ? 'particle' : ROLES[d.role].label}</span>
            <span className="font-sans text-xs font-normal text-muted">{d.en}</span>
          </span>
        ))}
        <span className="text-r-mark">。</span>
      </p>
      <p className="mt-3 text-sm text-muted">
        "I eat bread every morning." The verb always comes last; the pink particles after each word say what job it does.{' '}
        <button onClick={() => onTry('watashi wa maiasa pan o tabemasu')} className="text-ink underline underline-offset-4">Try it as a sentence →</button>
      </p>
    </div>
  )
}
