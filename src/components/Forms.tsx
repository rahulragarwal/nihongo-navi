import { useSound } from '../lib/i18n'
import { LEVELS, type Entry, type Level } from '../data/samples'

// Beginners need polite and plain first; honorific, humble, formal and very casual after.
const ORDER: Level[] = ['polite', 'plain', 'respect', 'humble', 'formal', 'rough']
import { speak } from '../lib/speech'

/** The word's forms, polite and plain first. Tap a row to hear it. */
export function Forms({ entry }: { entry: Entry }) {
  const sound = useSound()
  return (
    <section className="rounded-2xl border border-line bg-card p-4 sm:p-5">
      <h3 className="flex items-center justify-between text-xs font-bold tracking-widest text-muted uppercase">
        <span>Forms</span><span className="font-normal normal-case tracking-normal">polite and plain first · tap to hear</span>
      </h3>
      <ol className="mt-3 space-y-1">
        {[...entry.forms].sort((a, b) => ORDER.indexOf(a.level) - ORDER.indexOf(b.level)).map((f) => {
          const kana = f.reading || f.jp
          return (
            <li key={f.jp}>
              <button type="button" onClick={() => speak(f.jp)}
                className={`grid w-full grid-cols-[5.5rem_1fr] gap-3 rounded-xl px-2 py-2 text-left transition hover:bg-faint ${f.isWord ? 'bg-faint' : ''}`}>
                <span className="pt-1 text-xs font-bold text-muted">{LEVELS[f.level]}</span>
                <span className="min-w-0">
                  <span lang="ja" className="block font-display text-xl font-extrabold">
                    {f.jp}
                    {f.isWord && <span className="ml-2 rounded-full border border-line px-2 py-0.5 align-middle font-sans text-[11px] font-normal text-muted">your word</span>}
                  </span>
                  <span className="block text-sm">
                    {kana !== f.jp && <span lang="ja" className="mr-2 text-muted">{kana}</span>}
                    <span className="font-medium text-ink">{sound(kana)}</span>
                  </span>
                  <span className="block text-sm text-muted">{f.note}</span>
                </span>
              </button>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
