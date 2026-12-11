// "No sound?" help for the Japanese voice. Speech comes from the device's own text-to-speech,
// so when it is silent the fix is on the device: media volume, the speech engine, or the
// Japanese voice data. This panel opens when speech fails (src/lib/speech.ts reports why), when
// a phone user says they heard nothing, or from Settings → Sounds.
import { useEffect, useState } from 'react'
import { isAndroid, isIOS, japaneseVoices, onSpeech, probeSpeech, setVoicePref, voiceId, voicePref, voiceReport, type Probe, type SpeechProblem } from '../lib/speech'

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
  const [probes, setProbes] = useState<Record<string, Probe>>({})
  const [saved, setSaved] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [scan, setScan] = useState<{ state: 'idle' | 'running' | 'found' | 'none'; at: number; total: number; name?: string; log: string[] }>({ state: 'idle', at: 0, total: 0, log: [] })

  useEffect(() => {
    let shown = false // automatic prompts: once per visit
    let asked = false
    const off = onSpeech((e) => {
      if (e.kind === 'started') {
        // The browser says it is speaking, but on a phone without the voice data nothing is heard.
        // Only the learner can tell, so ask once.
        if ((isAndroid || isIOS) && !asked && !get(OK_KEY) && !get(OFF_KEY)) { asked = true; setConfirm(true) }
        return
      }
      // "blocked" is read-aloud before the first tap: the next tap works, nothing to fix.
      if (e.problem === 'blocked' || shown || get(OFF_KEY)) return
      shown = true
      setConfirm(false)
      setReason(e.problem)
    })
    const open = () => { setProbes({}); setSaved(null); setConfirm(false); setReason('asked') }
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
          <button type="button" onClick={() => { setConfirm(false); setProbes({}); setSaved(null); setReason('silent') }} className="min-h-11 rounded-full border border-line px-4 py-1 hover:border-ink">No sound</button>
        </div>
      </div>
    )
  }
  if (!reason) return null

  const v = voiceReport()
  const btn = 'inline-flex min-h-11 items-center rounded-full border border-line px-4 py-1 hover:border-ink'
  // The sound check: the same sentence spoken in each way the phone offers. The learner taps
  // "I hear this one" on a way that works, and the app speaks that way from then on.
  const ja = japaneseVoices().slice(0, 4)
  const tests: { id: string; label: string; text: string; lang: string; voice: SpeechSynthesisVoice | null; pref?: string }[] = [
    { id: 'en', label: 'English (is any speech audible?)', text: 'Hello. This is a sound test.', lang: 'en-US', voice: null },
    { id: 'lang', label: 'Japanese, automatic voice', text: 'こんにちは。日本語のテストです。', lang: 'ja-JP', voice: null, pref: 'lang' },
    ...ja.map((voice, i) => ({ id: `v${i}`, label: `Japanese, voice ${i + 1}: ${voice.name}`, text: 'こんにちは。日本語のテストです。', lang: voice.lang.replace('_', '-'), voice, pref: `voice:${voice.voiceURI || voice.name}` })),
  ]
  const says = (p?: Probe) => !p ? '' : p.state === 'waiting' ? 'asking the phone…'
    : p.state === 'no-response' ? 'no response from the speech engine'
    : p.state === 'error' ? `error: ${p.error}`
    : p.state === 'started' ? `speaking (started after ${p.startMs} ms)`
    : p.startMs === undefined ? `ended after ${p.endMs} ms without starting` : `finished (${((p.endMs ?? 0) / 1000).toFixed(1)} s)`
  const report = [
    navigator.userAgent.match(/Android [\d.]+|Chrome\/[\d.]+|iPhone OS [\d_]+/g)?.join(' ') ?? navigator.userAgent.slice(0, 60),
    `voices ${v.total}, ja ${v.japanese.length}${v.japanese.length ? ': ' + v.japanese.slice(0, 4).join(' / ') : ''}`,
    `pref ${voicePref() ?? 'auto'}`,
    ...tests.map((t) => `${t.id}: ${says(probes[t.id]) || 'not run'}`),
    ...(scan.log.length ? ['scan:', ...scan.log] : []),
  ].join('\n')
  // Try the language alone, then every Japanese voice by name, and keep the first one the phone
  // accepts. Chrome's own pick can be a voice the engine refuses while another one works.
  const runScan = () => {
    const all = japaneseVoices()
    const ways: { name: string; voice: SpeechSynthesisVoice | null; pref: string }[] = [
      { name: 'automatic', voice: null, pref: 'lang' },
      ...all.map((voice, i) => ({ name: `voice ${i + 1} (${voice.name}, ${voice.lang}${voice.localService ? ', on device' : ', network'})`, voice, pref: `voice:${voiceId(voice)}` })),
    ]
    const log: string[] = []
    const step = (i: number) => {
      if (i >= ways.length) { setScan({ state: 'none', at: i, total: ways.length, log }); return }
      setScan({ state: 'running', at: i + 1, total: ways.length, log })
      let settled = false
      probeSpeech('こんにちは。日本語のテストです。', 'ja-JP', ways[i].voice, (p) => {
        if (settled) return
        if (p.state === 'started') {
          settled = true
          setVoicePref(ways[i].pref)
          log.push(`${ways[i].name}: started`)
          setScan({ state: 'found', at: i + 1, total: ways.length, name: ways[i].name, log })
        } else if (p.state === 'error' || p.state === 'no-response' || (p.state === 'ended' && p.startMs === undefined)) {
          settled = true
          log.push(`${ways[i].name}: ${p.state === 'error' ? p.error : p.state}`)
          window.setTimeout(() => step(i + 1), 350)
        }
      })
    }
    step(0)
  }
  const copy = () => { void navigator.clipboard?.writeText(report).then(() => setCopied(true)).catch(() => {}) }
  return (
    <div role="dialog" aria-modal="false" aria-labelledby="speech-help-title" data-nospeak data-sfx="off"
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
          <p className="font-bold">Sound check</p>
          <p className="mt-1 text-muted">Play each one. When you hear a Japanese one, tap “I hear this one” and the app will always speak that way.</p>
          <div className="mt-2 rounded-lg bg-card p-2">
            <button type="button" onClick={runScan} disabled={scan.state === 'running'} className={`${btn} bg-ink text-card disabled:opacity-60`}>Find a working voice automatically</button>
            <p className="mt-1" role="status">
              {scan.state === 'running' && `Trying ${scan.at} of ${scan.total}…`}
              {scan.state === 'found' && `The phone accepted ${scan.name}. The app will use it from now on. If you heard it, you are done.`}
              {scan.state === 'none' && `The phone refused all ${scan.total} ways of speaking Japanese. Tap “Copy test report” below and send it.`}
            </p>
          </div>
          <ul className="mt-2 space-y-2">
            {tests.map((t) => (
              <li key={t.id} className="rounded-lg bg-card p-2">
                <p>{t.label}</p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <button type="button" onClick={() => probeSpeech(t.text, t.lang, t.voice, (p) => setProbes((all) => ({ ...all, [t.id]: p })))} className={btn}>🔊 Play</button>
                  {t.pref && (
                    <button type="button" onClick={() => { setVoicePref(t.pref!); put(OK_KEY, '1'); setSaved(t.id) }} className={`${btn} ${saved === t.id ? 'bg-ink text-card' : ''}`}>
                      {saved === t.id ? '✓ Saved' : 'I hear this one'}
                    </button>
                  )}
                  <span className="text-xs text-muted" role="status">{says(probes[t.id])}</span>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted">
            English is silent too? Then the phone is not playing any speech for Chrome: check the media volume, Chrome ⋮ → Settings → Site settings → Sound, and the preferred text-to-speech engine. English plays but no Japanese one? The Japanese voice data is not downloaded yet (step 3).
          </p>
          <p className="mt-2 text-xs text-muted">This device offers {v.total} voice{v.total === 1 ? '' : 's'}; Japanese: {v.japanese.length || (v.total ? 'none' : 'not listed yet')}.</p>
          <button type="button" onClick={copy} className={`${btn} mt-2 bg-card text-xs`}>{copied ? '✓ Copied' : 'Copy test report'}</button>
          <p className="mt-3 text-xs text-muted">Everything fails, even English? Try the plain test page: it has none of this app's code, only the phone's speech. If it is silent too, the phone's speech engine is the problem, not this app.</p>
          <a href={`${import.meta.env.BASE_URL}voice-test.html`} target="_blank" rel="noopener" className={`${btn} mt-1 bg-card text-xs`}>Open the plain test page</a>
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => setReason(null)} className={`${btn} bg-ink text-card`}>Close</button>
        <button type="button" onClick={() => { put(OFF_KEY, '1'); setReason(null) }} className={btn}>Don't show this again</button>
      </div>
    </div>
  )
}
