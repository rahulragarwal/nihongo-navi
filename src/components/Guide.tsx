import { useEffect, useState } from 'react'
import { MARKS, PARTICLES, type Mark } from '../data/particles'
import { ROLES, ROLE_ORDER } from '../data/roles'
import { WordOrder } from './WordOrder'

function Row({ m, color }: { m: Mark; color: string }) {
  const [open, setOpen] = useState(false)
  return (
    <li>
      <button onClick={() => setOpen(!open)} aria-expanded={open}
        className="flex w-full items-baseline gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-faint">
        <span lang="ja" className={`w-12 shrink-0 font-display text-xl font-extrabold ${color}`}>{m.mark}</span>
        <span className="text-sm">
          {m.romaji && <b className="mr-1">{m.romaji}</b>}<span className="text-muted">{m.role}</span>
        </span>
      </button>
      {open && (
        <p className="mb-1 ml-17 text-sm">
          <span lang="ja" className="font-display font-bold">{m.example}</span>
          <span className="block text-muted">{m.exampleEn}</span>
        </p>
      )}
    </li>
  )
}

export function Guide({ open, onClose }: { open: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <div className={`fixed inset-0 z-30 ${open ? '' : 'pointer-events-none'}`} aria-hidden={!open}>
      <div onClick={onClose} className={`absolute inset-0 bg-ink/20 transition-opacity ${open ? 'opacity-100' : 'opacity-0'}`} />
      <aside role="dialog" aria-label="Guide to sentence parts"
        className={`absolute right-0 bottom-0 left-0 max-h-[85dvh] overflow-y-auto rounded-t-3xl bg-card p-5 shadow-2xl transition-transform duration-300 md:top-0 md:left-auto md:max-h-none md:w-[400px] md:rounded-none md:rounded-l-3xl ${open ? 'translate-y-0 md:translate-x-0' : 'translate-y-full md:translate-x-full md:translate-y-0'}`}>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Guide <a href="#/help" onClick={onClose} className="ml-2 text-sm font-normal text-muted underline underline-offset-4 hover:text-ink">Full user manual →</a></h2>
          <button onClick={onClose} className="rounded-full px-3 py-1 text-muted hover:bg-faint hover:text-ink">Close</button>
        </div>

        <div className="mt-4"><WordOrder /></div>

        <h3 className="mt-8 text-xs font-bold tracking-widest text-muted uppercase">Colours in sentences</h3>
        <ul className="mt-2 grid grid-cols-1 gap-1.5 text-sm">
          {ROLE_ORDER.map((k) => (
            <li key={k} className="flex items-baseline gap-2">
              <span className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ${ROLES[k].dot}`} />
              <b className={ROLES[k].text}>{ROLES[k].label}</b><span className="text-muted">{ROLES[k].hint}</span>
            </li>
          ))}
        </ul>

        <h3 className="mt-6 text-xs font-bold tracking-widest text-muted uppercase">Particles</h3>
        <p className="mt-1 text-sm text-muted">Small words that show each word's job, like "to", "at" or "'s" in English.</p>
        <ul className="mt-1">{PARTICLES.map((m) => <Row key={m.mark} m={m} color={ROLES.particle.text} />)}</ul>

        <h3 className="mt-6 text-xs font-bold tracking-widest text-muted uppercase">Punctuation &amp; marks</h3>
        <ul className="mt-1">{MARKS.map((m) => <Row key={m.mark} m={m} color="text-ink" />)}</ul>
      </aside>
    </div>
  )
}
