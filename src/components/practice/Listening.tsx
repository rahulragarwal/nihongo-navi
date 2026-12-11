import { useEffect, useMemo, useState } from 'react'
import { choiceState, listeningPool, ROUND, shuffle, type ListenItem } from '../../data/practice'
import { LEVELS } from '../../data/samples'
import { canSpeak, hasJapaneseVoice, speak } from '../../lib/speech'
import { Choice, Round, Verdict } from './ui'

function useHasVoice() {
  const [has, setHas] = useState(() => hasJapaneseVoice())
  useEffect(() => {
    if (!canSpeak) return
    const update = () => setHas(hasJapaneseVoice())
    window.speechSynthesis.addEventListener('voiceschanged', update)
    // Voices often load a moment after the page.
    const t = window.setTimeout(update, 800)
    return () => { window.speechSynthesis.removeEventListener('voiceschanged', update); window.clearTimeout(t) }
  }, [])
  return has
}

function Question({ item, answer, answered, voice }: { item: ListenItem; answer: (ok: boolean) => void; answered: boolean; voice: boolean }) {
  const [picked, setPicked] = useState<string | null>(null)
  const [peek, setPeek] = useState(!voice)
  const choices = useMemo(() => shuffle([item.en, ...item.wrong]), [item])
  useEffect(() => { if (voice) speak(item.jp) }, [item, voice])
  const pick = (c: string) => {
    if (answered) return
    setPicked(c)
    answer(c === item.en)
  }
  return (
    <div>
      <p className="text-xs font-bold tracking-widest text-muted uppercase">What does it mean?</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button onClick={() => speak(item.jp)} disabled={!canSpeak} className="rounded-full bg-ink px-5 py-2.5 text-card disabled:opacity-40">🔊 Play</button>
        <button onClick={() => speak(item.jp, true)} disabled={!canSpeak} className="rounded-full border border-line px-5 py-2.5 hover:border-ink disabled:opacity-40">🐢 Slowly</button>
        {!answered && voice && !peek && <button onClick={() => setPeek(true)} className="ml-auto text-sm text-muted underline">Show the text</button>}
      </div>
      {(peek || answered) && (
        <div className="mt-3 rounded-xl bg-faint p-3">
          <p lang="ja" className="font-display text-xl font-extrabold">{item.jp}</p>
          <p lang="ja" className="text-sm text-muted">{item.reading}</p>
        </div>
      )}
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {choices.map((c) => <Choice key={c} state={choiceState(c, item.en, picked)} onClick={() => pick(c)} disabled={answered}>{c}</Choice>)}
      </div>
      {picked && (
        <Verdict ok={picked === item.en}>
          <p><b>{item.en}</b>{item.level && <span className="ml-2 rounded-full bg-card px-2 py-0.5 text-[11px] text-muted">{LEVELS[item.level]}</span>}</p>
          <p className="mt-1 text-muted">Play it again and read along. Then try saying it at the same time as the voice.</p>
        </Verdict>
      )}
    </div>
  )
}

export function Listening() {
  const voice = useHasVoice()
  const pool = useMemo(() => listeningPool(), [])
  return (
    <div>
      {!voice && (
        <div className="mb-3 rounded-2xl border border-line bg-faint p-4 text-sm">
          <p className="font-bold">No Japanese voice found in this browser</p>
          <p className="mt-1 text-muted">
            {canSpeak ? 'Your device has text-to-speech but no Japanese voice installed, so playback may be silent or sound wrong.' : 'This browser can\'t play speech.'}
            {' '}You can still practise: the Japanese text is shown so you can read it instead. To add a voice, install Japanese in your device's language or speech settings (on phones: Text-to-speech settings), then reload.
          </p>
        </div>
      )}
      <Round<ListenItem>
        kind="listen"
        make={() => shuffle(pool).slice(0, ROUND)}
        label={(it) => `${it.jp}  ${it.en}`}
        render={(item, answer, answered) => <Question item={item} answer={answer} answered={answered} voice={voice} />}
      />
    </div>
  )
}
