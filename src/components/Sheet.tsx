import { useEffect, useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

type Props = {
  open: boolean
  onClose: () => void
  /** Heading shown at the top and used as the dialog's name. */
  title: string
  closeLabel?: string
  children: ReactNode
}

/**
 * A modal panel: a bottom sheet on phones, a panel at the top right on wider screens.
 * While open the rest of the app is inert, focus moves to the first control and stays
 * inside, Escape or the backdrop closes it, and focus goes back to the opener.
 */
export function Sheet({ open, onClose, title, closeLabel = 'Close', children }: Props) {
  const panel = useRef<HTMLDivElement>(null)
  const id = useId()
  // Latest onClose without re-running the open effect.
  const closeFn = useRef(onClose)
  useEffect(() => { closeFn.current = onClose })

  useEffect(() => {
    if (!open) return
    const before = document.activeElement as HTMLElement | null
    const root = document.getElementById('root')
    root?.setAttribute('inert', '')
    // First control after the close button, so Tab order starts with the content.
    const items = () => [...(panel.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])]
    ;(items()[1] ?? items()[0] ?? panel.current)?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); closeFn.current(); return }
      if (e.key !== 'Tab') return
      const list = items()
      if (!list.length) return
      const first = list[0], last = list[list.length - 1]
      if (e.shiftKey && (document.activeElement === first || !panel.current?.contains(document.activeElement))) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && (document.activeElement === last || !panel.current?.contains(document.activeElement))) { e.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      root?.removeAttribute('inert')
      if (before && document.contains(before)) before.focus({ preventScroll: true })
    }
  }, [open])

  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-50">
      <div aria-hidden onClick={onClose} className="absolute inset-0 bg-ink/25" />
      <div ref={panel} role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1}
        className="absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto overscroll-contain rounded-t-3xl border border-line bg-card p-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-ink shadow-2xl outline-none sm:inset-x-auto sm:top-16 sm:right-4 sm:bottom-auto sm:w-[23rem] sm:max-h-[calc(100dvh-5rem)] sm:rounded-2xl">
        <div className="flex items-center justify-between gap-3">
          <h2 id={id} className="text-lg font-bold">{title}</h2>
          <button type="button" onClick={onClose}
            className="min-h-11 rounded-full px-3 text-sm text-muted hover:bg-faint hover:text-ink sm:min-h-9">{closeLabel}</button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  )
}
