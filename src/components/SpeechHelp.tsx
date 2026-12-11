// "No sound?" help for the Japanese voice. Speech comes from the device's own text-to-speech,
// so when it is silent the fix is on the device: media volume, the speech engine, or the
// Japanese voice data. This panel opens when speech fails (src/lib/speech.ts reports why), when
// a phone user says they heard nothing, or from Settings → Sounds.
import { useEffect, useState } from 'react'
import { isAndroid, isIOS, onSpeech, speak, voiceReport, type SpeechProblem } from '../lib/speech'

/** Window event that opens the panel (Settings → "Test the Japanese voice"). */
export const SPEECH_HELP_EVENT = 'nn:speech-help'

const OK_KEY = 'nihongo-navi:voice-ok' // the learner confirmed they can hear the voice
const OFF_KEY = 'nihongo-navi:voice-help-off' // "don't show again"
const TTS_APP = 'https://play.google.com/store/apps/details?id=com.google.android.tts'

const get = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }
const put = (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* private mode: ask again next time */ } }

type Reason = SpeechProblem | 'asked'

const TITLE: Record<Reason, string> = {
  unsupported: "This browser can't speak",
  'no-voice': 'Your device has no Japanese voice yet',
  silent: 'The Japanese voice did not play',
  failed: 'The Japanese voice did not play',
  blocked: 'Sound was blocked',
  asked: 'No Japanese sound?',
}

export function SpeechHelp() {
  const [reason, setReason] = useState<Reason | null>(null)
  const [confirm, setConfirm] = useState(false)
  const [tested, setTested] = useState<'idle' | 'playing' | 'problem'>('idle')

  useEffect(() => {
    let shown = false // automatic prompts: once per visit
    let asked = false
    const off = onSpeech((e) => {
      if (e.kind === 'started') {
        setTested((t) => (t === 'idle' ? t : 'playing'))
        // The browser says it is speaking, but on a phone without the voice data nothing is heard.
        // Only the learner can tell, so ask once.
        if ((isAndroid || isIOS) && !asked && !get(OK_KEY) && !get(OFF_KEY)) { asked = true; setConfirm(true) }
        return
      }
      setTested((t) => (t === 'idle' ? t : 'problem'))
      // "blocked" is read-aloud before the first tap: the next tap works, nothing to fix.
      if (e.problem === 'blocked' || shown || get(OFF_KEY)) return
      shown = true
      setConfirm(false)
      setReason(e.problem)
    })
    const open = () => { setTested('idle'); setConfirm(false); setReason('asked') }
    window.addEventListener(SPEECH_HELP_EVENT, open)
    return () => { off(); window.removeEventListener(SPEECH_HELP_EVENT, open) }
  }, [])

  useEffect(() => {
    if (!reason) return
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setReason(null) }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [reason])

  if (confirm && !reason) {
    return (
      <div role="status" data-nospeak className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-lg rounded-2xl border border-line bg-card p-3 text-sm shadow-lg print:hidden">
        <p><b>Did you hear the Japanese voice?</b></p>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" onClick={() => { put(OK_KEY, '1'); setConfirm(false) }} className="min-h-11 rounded-full bg-ink px-4 py-1 text-card">Yes, I heard it</button>
          <button type="button" onClick={() => { setConfirm(false); setTested('idle'); setReason('silent') }} className="min-h-11 rounded-full border border-line px-4 py-1 hover:border-ink">No sound</button>
        </div>
      </div>
    )
  }
  if (!reason) return null

  const v = voiceReport()
  const test = () => { setTested('playing'); speak('こんにちは。日本語の音声テストです。') }
  const btn = 'inline-flex min-h-11 items-center rounded-full border border-line px-4 py-1 hover:border-ink'
  return (
    <div role="dialog" aria-modal="false" aria-labelledby="speech-help-title" data-nospeak
      className="fixed inset-x-3 bottom-3 z-50 mx-auto max-h-[85vh] max-w-lg overflow-y-auto rounded-2xl border border-line bg-card p-4 text-sm shadow-lg print:hidden">
      <h2 id="speech-help-title" className="text-base font-bold">{TITLE[reason]}</h2>
      <p className="mt-1 text-muted">
        日本語ナビ speaks with your device's own text-to-speech. It needs a Japanese voice installed on the device; the app cannot install it for you, but it takes a minute:
      </p>

      {reason === 'unsupported' ? (
        <p className="mt-3">This browser has no speech feature. Open the app in Chrome, Edge or Safari to hear Japanese.</p>
      ) : isAndroid ? (
        <ol className="mt-3 list-decimal space-y-2 pl-5">
          <li><b>Turn up the media volume.</b> Press a volume button, then raise the <i>Media</i> slider. Speech does not use the ring volume.</li>
          <li>
            <b>Install or update Google's speech engine.</b>
            <a href={TTS_APP} target="_blank" rel="noopener noreferrer" className={`${btn} mt-1 bg-ink text-card`}>Get Speech Services by Google</a>
          </li>
          <li>
            <b>Download the Japanese voice.</b> Open your phone's <i>Settings</i> and search for <i>Text-to-speech</i>. Choose <i>Speech Services by Google</i> as the preferred engine, tap the ⚙ next to it, then <i>Install voice data</i> → <i>Japanese (Japan)</i> → download.
            <span className="mt-1 block text-muted">Samsung: Settings → General management → Text-to-speech. Others: Settings → System → Languages → Text-to-speech output.</span>
          </li>
          <li><b>Come back and test.</b> If it is still silent, close Chrome completely and open the app again.</li>
        </ol>
      ) : isIOS ? (
        <ol className="mt-3 list-decimal space-y-2 pl-5">
          <li><b>Turn up the volume</b> and switch off silent mode.</li>
          <li><b>Add a Japanese voice.</b> Settings → Accessibility → Spoken Content → Voices → Japanese, then download a voice.</li>
          <li><b>Come back and test.</b></li>
        </ol>
      ) : (
        <ol className="mt-3 list-decimal space-y-2 pl-5">
          <li><b>Check the volume</b> and that this tab is not muted.</li>
          <li><b>Add a Japanese voice.</b> Windows: Settings → Time &amp; language → Speech → Add voices → Japanese. Mac: System Settings → Accessibility → Spoken Content → System voice → Manage voices → Japanese.</li>
          <li><b>Restart the browser</b> and test again. Chrome and Edge also bring their own Japanese voice when online.</li>
        </ol>
      )}

      {reason !== 'unsupported' && (
        <div className="mt-3 rounded-xl bg-faint p-3">
          <button type="button" onClick={test} className={`${btn} bg-card`}>🔊 Test the Japanese voice</button>
          <p className="mt-2" role="status">
            {tested === 'playing' && 'Playing “こんにちは”… If you can hear it, everything is set.'}
            {tested === 'problem' && 'Still no voice. Go through the steps above, then test again.'}
          </p>
          <p className="mt-1 text-xs text-muted">
            This device offers {v.total} voice{v.total === 1 ? '' : 's'}; Japanese: {v.japanese.length ? v.japanese.slice(0, 3).join(', ') : v.total ? 'none' : 'not listed yet'}.
          </p>
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => { if (tested === 'playing') put(OK_KEY, '1'); setReason(null) }} className={`${btn} bg-ink text-card`}>Close</button>
        <button type="button" onClick={() => { put(OFF_KEY, '1'); setReason(null) }} className={btn}>Don't show this again</button>
      </div>
    </div>
  )
}
