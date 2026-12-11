import { useEffect, useState } from 'react'
import { toHindiScript } from '../lib/hinglish'
import { hindiLabels, hindiToEnglish } from '../lib/hindiSearch'
import { pairStatus, translateText, type TranslateStatus } from '../lib/translate'
import { EnglishView } from './EnglishView'
import { Speak } from './Speak'
import { play } from '../lib/sfx'

/**
 * Hindi typed in Latin letters: shown back in Devanagari, then turned into Japanese with the
 * same offline patterns as English search, plus a full on-device translation when the browser has one.
 */
export function HindiView({ input }: { input: string }) {
  const hindi = toHindiScript(input)
  const { english } = hindiToEnglish(input)
  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-line bg-card px-4 py-3">
        <p className="text-xs font-bold tracking-widest text-muted">आपने लिखा</p>
        <p className="mt-1 text-2xl font-bold">{hindi}</p>
      </section>
      <MachineJa hindi={hindi} />
      <EnglishView input={english} gloss={hindi} labels={hindiLabels(input, toHindiScript)} />
    </div>
  )
}

/** hi → ja with the browser's on-device translator, when it has one. */
function MachineJa({ hindi }: { hindi: string }) {
  const [status, setStatus] = useState<TranslateStatus | null>(null)
  const [res, setRes] = useState<{ hindi: string; ja: string | null } | null>(null)
  const [busy, setBusy] = useState<number | null>(null)

  useEffect(() => {
    let live = true
    pairStatus('hi', 'ja').then((s) => { if (live) setStatus(s) })
    return () => { live = false }
  }, [])

  useEffect(() => {
    if (status !== 'available' || res?.hindi === hindi) return
    let live = true
    translateText(hindi, 'hi', 'ja').then((ja) => { if (live) setRes({ hindi, ja }) })
    return () => { live = false }
  }, [status, hindi, res?.hindi])

  if (!status || status === 'unavailable') return null
  const ja = res?.hindi === hindi ? res.ja : null
  const run = async () => {
    play('tap')
    setBusy(0)
    const out = await translateText(hindi, 'hi', 'ja', setBusy)
    setBusy(null)
    setRes({ hindi, ja: out })
    if (out) setStatus('available')
  }
  return (
    <section className="rounded-2xl border border-line bg-card p-4 sm:p-5">
      <p className="text-xs font-bold tracking-widest text-muted">पूरे वाक्य का जापानी अनुवाद · आपके डिवाइस पर</p>
      {ja ? (
        <>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <a href={`#/word/${encodeURIComponent(ja)}`} lang="ja" className="font-display text-3xl font-extrabold underline-offset-4 hover:underline">{ja}</a>
            <Speak text={ja} size="md" />
          </div>
          <p className="mt-1 text-sm text-muted">शब्द-दर-शब्द देखने के लिए वाक्य को छुएँ।</p>
        </>
      ) : busy !== null ? (
        <p className="mt-1 text-muted" aria-live="polite">हिन्दी → जापानी पैक डाउनलोड हो रहा है… {Math.round(busy * 100)}%</p>
      ) : status === 'available' ? (
        <p className="mt-1 text-muted">अनुवाद हो रहा है…</p>
      ) : (
        <button type="button" onClick={() => void run()} className="mt-2 min-h-11 rounded-full border border-line px-4 py-1 hover:border-ink">
          जापानी में अनुवाद करें (एक बार डाउनलोड)
        </button>
      )}
      <p className="mt-2 text-xs text-muted">मशीन अनुवाद: मार्गदर्शन के लिए, हमेशा सटीक नहीं।</p>
    </section>
  )
}
