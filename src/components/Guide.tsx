import { useEffect, useRef, useState } from 'react'
import { MARKS, PARTICLES, type Mark } from '../data/particles'
import { ROLES, ROLE_ORDER } from '../data/roles'
import { WordOrder } from './WordOrder'
import { useSound } from '../lib/i18n'

function Row({ m, color }: { m: Mark; color: string }) {
  const [open, setOpen] = useState(false)
  const sound = useSound()
  return (
    <li>
      <button onClick={() => setOpen(!open)} aria-expanded={open}
        className="flex min-h-11 w-full items-baseline gap-3 rounded-lg px-2 py-1.5 sm:min-h-0 text-left hover:bg-faint">
        <span lang="ja" className={`w-12 shrink-0 font-display text-xl font-extrabold ${color}`}>{m.mark}</span>
        <span className="text-sm">
          {m.romaji && <b className="mr-1">{sound(m.romaji)}</b>}<span className="text-muted">{m.role}</span>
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
  const closeRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLElement>(null)
  // Latest onClose without re-running the open effect (the parent passes a new function each render).
  const closeFn = useRef(onClose)
  useEffect(() => { closeFn.current = onClose })

  // While open: focus the Close button, close on Escape, keep Tab inside the drawer,
  // and hand focus back to whatever opened it when it closes.
  useEffect(() => {
    if (!open) return
    const before = document.activeElement as HTMLElement | null
    closeRef.current?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); closeFn.current(); return }
      if (e.key !== 'Tab' || !panelRef.current) return
      const items = [...panelRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')]
      if (!items.length) return
      const first = items[0], last = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      if (before && document.contains(before)) before.focus({ preventScroll: true })
    }
  }, [open])

  return (
    // Closed: inert takes it out of the tab order and the accessibility tree.
    <div className={`fixed inset-0 z-30 ${open ? '' : 'pointer-events-none'}`} inert={!open}>
      <div onClick={onClose} aria-hidden className={`absolute inset-0 bg-ink/20 transition-opacity ${open ? 'opacity-100' : 'opacity-0'}`} />
      <aside ref={panelRef} role="dialog" aria-modal="true" aria-label="How to read colours: sentence parts"
        className={`nn-guide absolute right-0 bottom-0 left-0 max-h-[85dvh] overflow-y-auto rounded-t-3xl bg-card p-5 shadow-2xl transition-transform duration-300 md:top-0 md:left-auto md:max-h-none md:w-[400px] md:rounded-none md:rounded-l-3xl ${open ? 'translate-y-0 md:translate-x-0' : 'translate-y-full md:translate-x-full md:translate-y-0'}`}>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">How to read colours <a href="#/help" onClick={onClose} className="ml-2 inline-flex min-h-11 items-center text-sm sm:min-h-0 font-normal text-muted underline underline-offset-4 hover:text-ink">Full user manual →</a></h2>
          <button ref={closeRef} onClick={onClose} className="min-h-11 rounded-full px-3 py-1 text-muted hover:bg-faint hover:text-ink sm:min-h-0">Close</button>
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
