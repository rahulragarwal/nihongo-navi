import { useEffect, useState } from 'react'
import { canTranslate, translateJa, type TranslateStatus } from '../../lib/translate'
import { play } from '../../lib/sfx'

const NOTE = 'Full-sentence translation needs Chrome 138+ (on-device, nothing is sent).'

/**
 * English translation of a Japanese text with the browser's on-device translator.
 * Translates straight away when the language pack is installed; otherwise offers a button
 * (the browser only allows the one-time download after a click).
 * `quiet` hides the "not supported" note.
 */
export function Translation({ text, quiet = false }: { text: string; quiet?: boolean }) {
  const [status, setStatus] = useState<TranslateStatus | null>(null)
  const [res, setRes] = useState<{ text: string; en: string | null } | null>(null)
  const [busy, setBusy] = useState<number | null>(null) // download progress 0..1 while working

  useEffect(() => {
    let live = true
    canTranslate().then((s) => { if (live) setStatus(s) })
    return () => { live = false }
  }, [])

  const run = async () => {
    setBusy(0)
    const en = await translateJa(text, (p) => setBusy(p))
    setBusy(null)
    setRes({ text, en })
    if (en) setStatus('available')
  }

  // Auto-translate when nothing needs downloading.
  useEffect(() => {
    if (status !== 'available' || !text.trim() || res?.text === text) return
    let live = true
    translateJa(text).then((en) => { if (live) setRes({ text, en }) })
    return () => { live = false }
  }, [status, text, res?.text])

  if (status === null || !text.trim()) return null
  if (status === 'unavailable') return quiet ? null : <p className="text-xs text-muted">{NOTE}</p>

  const current = res?.text === text ? res : null
  return (
    <div className="rounded-xl bg-faint px-3 py-2 text-sm">
      <p className="text-[10px] font-bold tracking-widest text-muted uppercase">Translation · on your device</p>
      {current?.en ? (
        <p className="mt-0.5 text-ink">{current.en}</p>
      ) : current && !current.en ? (
        <p className="mt-0.5 text-muted">Couldn't translate this one.</p>
      ) : busy !== null || status === 'available' ? (
        <p className="mt-0.5 text-muted" aria-live="polite">
          {busy ? `Downloading the Japanese → English pack… ${Math.round(busy * 100)}%` : 'Translating…'}
        </p>
      ) : (
        <button type="button" onClick={() => { play('tap'); void run() }}
          className="mt-1 min-h-11 rounded-full border border-line bg-card px-3 py-1 hover:border-ink sm:min-h-0">
          Translate to English <span className="text-muted">(one-time download, a few tens of MB; Wi-Fi recommended)</span>
        </button>
      )}
      <p className="mt-1 text-[11px] text-muted">Machine translation: a guide, not always exact.</p>
    </div>
  )
}
