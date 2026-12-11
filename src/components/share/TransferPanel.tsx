import { useState } from 'react'
import { download, QR_LIMIT, qrDataUrl, reminderIcs, transferLink } from '../../lib/transfer'

/** Settings: move progress with a QR code or link, and add a daily calendar reminder. */
export function TransferPanel() {
  const [link, setLink] = useState<{ url: string; qr: string | null } | null>(null)
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const [time, setTime] = useState('19:00')

  const make = async () => {
    setBusy(true)
    try {
      const url = await transferLink()
      setLink({ url, qr: url.length <= QR_LIMIT ? await qrDataUrl(url) : null })
    } finally { setBusy(false) }
  }

  const share = async () => {
    if (!link) return
    if (navigator.share) { try { await navigator.share({ title: '日本語ナビ progress', url: link.url }); return } catch { /* cancelled */ } }
    await navigator.clipboard?.writeText(link.url)
    setCopied(true)
  }

  return (
    <div className="mt-2 space-y-2 text-sm">
      {!link ? (
        <button onClick={make} disabled={busy} className="w-full rounded-full border border-line py-1.5 hover:border-ink">
          {busy ? 'Preparing…' : 'Move to another device (QR / link)'}
        </button>
      ) : (
        <div className="rounded-2xl border border-line p-3">
          {link.qr ? (
            <>
              <img src={link.qr} alt="QR code with your progress" className="mx-auto w-48 rounded-lg bg-white p-1" />
              <p className="mt-1 text-center text-xs text-muted">Scan with the other device's camera, then tap “Yes, import it”.</p>
            </>
          ) : (
            <p className="text-xs text-muted">Too much progress for a QR code: send the link instead, or use Download backup.</p>
          )}
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            <button onClick={share} className="rounded-full border border-line py-1.5 hover:border-ink">{copied ? 'Copied ✓' : 'Share / copy link'}</button>
            <button onClick={() => { setLink(null); setCopied(false) }} className="rounded-full py-1.5 text-muted hover:text-ink">Close</button>
          </div>
          <p className="mt-1 text-[11px] text-muted">The link itself holds your progress; nothing is uploaded. Anyone with it can import it.</p>
        </div>
      )}

      <div className="flex items-center gap-2">
        <label className="flex flex-1 items-center gap-2">
          <span className="text-muted">Daily reminder at</span>
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)}
            className="rounded-lg border border-line bg-card px-2 py-1" />
        </label>
        <button onClick={() => download('nihongo-navi-reminder.ics', reminderIcs(time), 'text/calendar')}
          className="rounded-full border border-line px-3 py-1.5 hover:border-ink">Add to calendar</button>
      </div>
    </div>
  )
}
