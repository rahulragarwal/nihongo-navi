import { useEffect, useRef, useState } from 'react'
import { toHiragana } from 'wanakana'
import { BUILDER_SENTENCES, READING_TEXTS, ROUND, shuffle } from '../../data/practice'
import { DRILL_WORDS, MATCH_WORDS } from '../../data/practice-drills'
import { SAMPLES } from '../../data/samples'
import { diffKana, kanaKey, similarity } from '../../lib/drills'
import { play } from '../../lib/sfx'
import { getRaw, setRaw } from '../../lib/storage'
import { speak } from '../../lib/speech'
import { Speak } from '../Speak'
import { Card, Round, Ruby, Verdict, type AnswerFn } from './ui'

// Minimal typings: SpeechRecognition is not in TypeScript's DOM lib.
type RecResult = { transcript: string; confidence: number }
type RecEvent = { results: ArrayLike<ArrayLike<RecResult> & { isFinal: boolean }> }
type Recognizer = {
  lang: string; interimResults: boolean; maxAlternatives: number; continuous: boolean
  onresult: ((e: RecEvent) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null
  start(): void; stop(): void; abort(): void
}
type RecCtor = new () => Recognizer

const Rec: RecCtor | undefined = typeof window === 'undefined' ? undefined
  : ((window as unknown as { SpeechRecognition?: RecCtor; webkitSpeechRecognition?: RecCtor }).SpeechRecognition
    ?? (window as unknown as { webkitSpeechRecognition?: RecCtor }).webkitSpeechRecognition)

const OK_KEY = 'nihongo-navi:speech-ok'
const KANJI = /[一-龯㐀-䶿々]/

type Item = { jp: string; reading: string; en: string }

/** Sentences that come with word-by-word readings, plus a kanji → reading map built from every word we know. */
function build() {
  const map = new Map<string, string>()
  const add = (jp: string, r?: string) => { if (r && KANJI.test(jp) && !map.has(jp)) map.set(jp, r.replace(/\s/g, '')) }
  const items: Item[] = []
  for (const s of [...SAMPLES.flatMap((e) => e.sentences), ...BUILDER_SENTENCES]) {
    s.segs.forEach((g) => add(g.jp, g.reading))
    items.push({ jp: s.segs.map((g) => g.jp).join(''), reading: s.segs.map((g) => g.reading ?? g.jp).join(''), en: s.en.map((p) => (typeof p === 'string' ? p : p[0])).join('') })
  }
  for (const t of READING_TEXTS) for (const s of t.sentences) {
    s.toks.forEach((k) => add(k.t, k.r))
    items.push({ jp: s.toks.map((k) => k.t).join(''), reading: s.toks.map((k) => k.r ?? k.t).join(''), en: s.en })
  }
  SAMPLES.forEach((e) => e.forms.forEach((f) => add(f.jp, f.reading)))
  DRILL_WORDS.forEach((w) => add(w.jp, w.kana))
  MATCH_WORDS.forEach(([jp, r]) => add(jp, r))
  const keys = [...map.keys()].sort((a, b) => b.length - a.length)
  const unique = items.filter((it, i) => it.jp.length <= 24 && items.findIndex((x) => x.jp === it.jp) === i)
  return { items: unique, map, keys }
}

const DATA = build()

/** Recognised text → hiragana, replacing kanji words we know with their readings (longest first). */
function toKana(text: string): string {
  let out = ''
  for (let i = 0; i < text.length;) {
    const k = KANJI.test(text[i]) ? DATA.keys.find((key) => text.startsWith(key, i)) : undefined
    if (k) { out += DATA.map.get(k); i += k.length } else { out += text[i]; i++ }
  }
  return kanaKey(toHiragana(out))
}

function scoreOf(heard: string, item: Item) {
  const strip = (s: string) => s.replace(/[\s。、，,．.！!？?「」]/g, '')
  return Math.max(similarity(strip(heard), strip(item.jp)), similarity(toKana(heard), kanaKey(item.reading)))
}

function Question({ item, answer, answered }: { item: Item; answer: AnswerFn; answered: boolean }) {
  const [state, setState] = useState<'idle' | 'listening' | 'done'>('idle')
  const [heard, setHeard] = useState<{ text: string; score: number } | null>(null)
  const [error, setError] = useState('')
  const rec = useRef<Recognizer | null>(null)
  useEffect(() => () => rec.current?.abort(), [])

  const start = () => {
    if (!Rec) return
    setError(''); setHeard(null)
    const r = new Rec()
    r.lang = 'ja-JP'; r.interimResults = false; r.maxAlternatives = 5; r.continuous = false
    r.onresult = (e) => {
      const alts = Array.from(e.results[0] ?? [])
      const best = alts.map((a) => ({ text: a.transcript, score: scoreOf(a.transcript, item) })).sort((a, b) => b.score - a.score)[0]
      if (!best) return
      setHeard(best)
      if (best.score >= 0.85) { if (!answered) answer(true) } else play('wrong')
    }
    r.onerror = (e) => setError(e.error === 'not-allowed' ? 'Microphone access was blocked. Allow it in the address bar, then try again.'
      : e.error === 'no-speech' ? 'I didn\'t hear anything. Try again a little closer to the mic.'
      : e.error === 'network' ? 'The speech service couldn\'t be reached. Check your connection.' : `Speech recognition stopped (${e.error}).`)
    r.onend = () => setState('done')
    rec.current = r
    setState('listening')
    r.start()
  }

  const pct = heard ? Math.round(heard.score * 100) : 0
  return (
    <div>
      <p className="text-xs font-bold tracking-widest text-muted uppercase">Say this sentence</p>
      <div className="mt-2 flex items-start gap-2">
        <button type="button" onClick={() => speak(item.jp)} title="Listen" className="min-w-0 flex-1 text-left">
          <span lang="ja" className="font-display text-2xl leading-loose font-extrabold"><Ruby jp={item.jp} reading={item.reading} /></span>
        </button>
        <Speak text={item.jp} size="sm" />
      </div>
      <p className="text-muted">{item.en}</p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" onClick={state === 'listening' ? () => rec.current?.stop() : start}
          className={`min-h-11 rounded-full px-5 py-2.5 ${state === 'listening' ? 'animate-pulse border-2 border-r-particle bg-card text-r-particle motion-reduce:animate-none' : 'bg-ink text-card'}`}>
          {state === 'listening' ? '● Listening… tap to stop' : heard ? '🎤 Try again' : '🎤 Tap and speak'}
        </button>
        {!answered && heard && <button type="button" onClick={() => answer(heard.score >= 0.85)} className="min-h-11 rounded-full border border-line px-4 py-2 text-sm hover:border-ink">Move on</button>}
        {!answered && !heard && <button type="button" onClick={() => answer(false, 'reveal')} className="min-h-11 rounded-full border border-line px-4 py-2 text-sm text-muted hover:border-ink">Skip</button>}
      </div>
      {error && <p className="mt-3 text-sm text-r-particle">{error}</p>}
      {heard && (
        <Verdict ok={heard.score >= 0.85}>
          <p><b>{pct}%</b> match. {pct >= 95 ? 'Spot on!' : pct >= 85 ? 'Very close, that counts.' : pct >= 60 ? 'Close. Listen again and copy the rhythm.' : 'Not quite. Play it slowly and try again.'}</p>
          <p className="mt-1 text-muted">Heard: <span lang="ja" className="font-display text-base font-bold text-ink">{heard.text || '(nothing)'}</span></p>
          {heard.score < 1 && <p lang="ja" className="mt-1 font-display text-lg font-bold break-all">
            {diffKana(kanaKey(item.reading), toKana(heard.text)).map((p, i) => <span key={i} className={p.kind === 'same' ? '' : p.kind === 'missing' ? 'text-r-action underline decoration-2 underline-offset-4' : 'text-r-particle line-through'}>{p.text}</span>)}
          </p>}
        </Verdict>
      )}
    </div>
  )
}

export function Speaking() {
  const [ok, setOk] = useState(() => getRaw(OK_KEY) === '1')
  if (!Rec) {
    return (
      <Card>
        <p className="font-bold">Speech recognition isn't available in this browser</p>
        <p className="mt-1 text-muted">Speaking check needs a browser with built-in speech-to-text, such as Chrome, Edge or Safari. Firefox doesn't offer it yet. You can still practice speaking aloud: try <a className="underline" href="#/practice/listening">Listening</a> or <a className="underline" href="#/practice/dictation">Dictation</a> and repeat after the voice.</p>
      </Card>
    )
  }
  if (!ok) {
    return (
      <Card>
        <p className="font-bold">Before you start</p>
        <p className="mt-1">Your browser sends the audio to its speech service (e.g. Google in Chrome) to turn it into text.</p>
        <p className="mt-1 text-muted">Nihongo Navi itself never stores or sends your voice. The microphone is only on while the button says "Listening".</p>
        <button onClick={() => { setRaw(OK_KEY, '1'); setOk(true) }} className="mt-4 min-h-11 rounded-full bg-ink px-5 py-2 text-card">OK, let's speak</button>
      </Card>
    )
  }
  return (
    <div>
      <p className="mb-3 text-sm text-muted">Your browser sends the audio to its speech service (e.g. Google in Chrome) to turn it into text.</p>
      <Round<Item> make={() => shuffle(DATA.items).slice(0, ROUND)} label={(it) => `${it.jp}  ${it.en}`}
        render={(item, answer, answered) => <Question item={item} answer={answer} answered={answered} />} />
    </div>
  )
}
