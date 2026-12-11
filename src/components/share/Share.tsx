import { useEffect, useState } from 'react'
import { goWord } from '../../lib/route'
import { applyTransfer, readTransfer } from '../../lib/transfer'
import { reloadSrs } from '../../lib/srs'
import { setRaw } from '../../lib/storage'

/**
 * #/share/p:<data>  progress sent from another device (see TransferPanel)
 * #/share/t:<text>  text shared to the app from another app (manifest share_target)
 */
export function Share({ arg }: { arg: string }) {
  if (arg.startsWith('p:')) return <ImportProgress payload={arg.slice(2)} />
  return <SharedText text={arg.startsWith('t:') ? arg.slice(2) : arg} />
}

function ImportProgress({ payload }: { payload: string }) {
  const [info, setInfo] = useState<{ json: string; exported?: string; keys: number } | 'bad' | null>(null)
  const [done, setDone] = useState(false)
  useEffect(() => { readTransfer(payload).then(setInfo, () => setInfo('bad')) }, [payload])

  if (!info) return <p className="text-muted">Reading the link…</p>
  if (info === 'bad') return <Box><p>This link is damaged or incomplete. Try copying it again, or use a backup file from Settings.</p></Box>
  if (done) {
    return (
      <Box>
        <p className="text-lg font-bold">Progress moved to this device ✓</p>
        <a href="#/revise" onClick={() => location.reload()} className="mt-3 inline-block rounded-full bg-ink px-4 py-2 text-sm text-card">Go to Revise →</a>
      </Box>
    )
  }
  return (
    <Box>
      <h2 className="text-xl font-bold">Move progress to this device?</h2>
      <p className="mt-1 text-sm text-muted">
        From another device{info.exported ? `, saved ${new Date(info.exported).toLocaleString()}` : ''}: {info.keys} items (cards, streaks,
        saved words, settings). It replaces what this browser has for those items.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button onClick={() => { applyTransfer(info.json); reloadSrs(); setDone(true) }} className="rounded-full bg-ink px-4 py-2 text-sm text-card">Yes, import it</button>
        <a href="#/" className="rounded-full border border-line px-4 py-2 text-sm hover:border-ink">Cancel</a>
      </div>
    </Box>
  )
}

function SharedText({ text }: { text: string }) {
  const clean = text.trim()
  if (!clean) return <Box><p className="text-muted">Share Japanese text from another app to 日本語ナビ and it shows up here.</p></Box>
  const short = clean.length <= 40 && !/[。！？\n]/.test(clean.slice(0, -1))
  return (
    <Box>
      <h2 className="text-xs font-bold tracking-widest text-muted uppercase">Shared with 日本語ナビ</h2>
      <p lang="ja" className="mt-2 font-display text-2xl leading-relaxed font-bold whitespace-pre-wrap">{clean}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {short && <button onClick={() => goWord(clean)} className="rounded-full bg-ink px-4 py-2 text-sm text-card">Look it up →</button>}
        <button onClick={() => { setRaw('nn-reader-text', clean); location.hash = '#/read' }}
          className={`rounded-full px-4 py-2 text-sm ${short ? 'border border-line hover:border-ink' : 'bg-ink text-card'}`}>Open in the Reader →</button>
      </div>
    </Box>
  )
}

const Box = ({ children }: { children: React.ReactNode }) => (
  <section className="mx-auto max-w-2xl rounded-2xl border border-line bg-card p-5 sm:p-6">{children}</section>
)
