import { useEffect, useMemo, useState } from 'react'
import { toHiragana } from 'wanakana'
import { acceptedAnswers, BUILDER_SENTENCES, choiceState, listeningPool, matches, ROUND, sentenceEn, shuffle, type ListenItem } from '../../data/practice'
import { SAMPLES, type Sentence } from '../../data/samples'
import { diffKana, kanaKey, similarity } from '../../lib/drills'
import { canSpeak, speak } from '../../lib/speech'
import { Speak } from '../Speak'
import { RomajiLine, SentenceRuby } from './Furigana'
import { Choice, KanaInput, NoVoiceNote, Pills, Round, Ruby, Verdict, type AnswerFn } from './ui'
import { useHasVoice } from './useHasVoice'

// ---------------------------------------------------------------------
// Dictation: hear a sentence, type it
// ---------------------------------------------------------------------

function Diff({ target, typed }: { target: string; typed: string }) {
  const parts = diffKana(target, typed)
  return (
    <div>
      <p lang="ja" className="font-display text-xl leading-relaxed font-bold break-all">
        {parts.map((p, i) => p.kind === 'same' ? <span key={i}>{p.text}</span>
          : p.kind === 'missing' ? <span key={i} className="rounded bg-r-action/15 px-0.5 text-r-action underline decoration-2 underline-offset-4">{p.text}</span>
          : <span key={i} className="rounded bg-r-particle/15 px-0.5 text-r-particle line-through">{p.text}</span>)}
      </p>
      <p className="mt-1 text-xs text-muted">
        <span className="text-r-action underline">green</span> = missing from yours · <span className="text-r-particle line-through">pink</span> = typed but not in the sentence
      </p>
    </div>
  )
}

function DictationQ({ item, answer, answered, voice }: { item: ListenItem; answer: AnswerFn; answered: boolean; voice: boolean }) {
  const [text, setText] = useState('')
  const [result, setResult] = useState<null | { ok: boolean; typed: string; target: string }>(null)
  useEffect(() => { if (voice) speak(item.jp) }, [item, voice])

  const check = (giveUp = false) => {
    if (answered || (!giveUp && !text.trim())) return
    const ok = !giveUp && matches(text, item)
    const typed = kanaKey(toHiragana(text.replace(/\s/g, '')))
    // Diff against whichever accepted spelling (は or わ for the particle…) is closest to what was typed.
    const target = acceptedAnswers(item).map(kanaKey).sort((a, b) => similarity(b, typed) - similarity(a, typed))[0]
    setResult({ ok, typed, target })
    answer(ok, giveUp ? 'reveal' : undefined)
  }

  return (
    <div>
      <p className="text-xs font-bold tracking-widest text-muted uppercase">Type what you hear</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button onClick={() => speak(item.jp)} disabled={!canSpeak} className="min-h-11 rounded-full bg-ink px-5 py-2.5 text-card disabled:opacity-40">🔊 Play</button>
        <button onClick={() => speak(item.jp, true)} disabled={!canSpeak} className="min-h-11 rounded-full border border-line px-5 py-2.5 hover:border-ink disabled:opacity-40">🐢 Slowly</button>
      </div>
      {!voice && !answered && <p className="mt-2 text-sm text-muted">No voice: read the hint and type it in kana. <span lang="ja" className="font-display font-bold text-ink">{item.jp}</span></p>}
      <div className="mt-3">
        <KanaInput value={text} onChange={setText} onSubmit={() => check()} disabled={answered} label="What you heard, in romaji or kana" placeholder="Type romaji or kana" />
      </div>
      {!answered && (
        <div className="mt-2 flex flex-wrap items-center justify-end gap-2">
          <span className="mr-auto text-xs text-muted">Spaces and punctuation don't matter. Particles: は = ha or wa.</span>
          <button type="button" onClick={() => check(true)} className="min-h-11 rounded-full border border-line px-4 py-2 text-sm hover:border-ink">Show answer</button>
          <button type="button" onClick={() => check()} disabled={!text.trim()} className="min-h-11 rounded-full bg-ink px-5 py-2 text-sm text-card disabled:opacity-40">Check</button>
        </div>
      )}
      {result && (
        <Verdict ok={result.ok}>
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <p lang="ja" className="font-display text-xl leading-loose font-extrabold"><SentenceRuby jp={item.jp} reading={item.reading} /></p>
              <p lang="ja" className="text-sm text-muted">{item.reading}</p>
              <RomajiLine reading={item.reading} />
              <p className="mt-1">{item.en}</p>
            </div>
            <Speak text={item.jp} size="sm" />
          </div>
          {!result.ok && result.typed && <div className="mt-3 rounded-xl bg-paper p-3"><Diff target={result.target} typed={result.typed} /></div>}
        </Verdict>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------
// Cloze: one word is blanked out of a sentence
// ---------------------------------------------------------------------

type ClozeItem = { s: Sentence; gap: number; choices: string[] }

const CLOZE_ROLES = ['topic', 'object', 'action', 'detail']

function clozePool(): ClozeItem[] {
  const sentences = [...SAMPLES.flatMap((e) => e.sentences), ...BUILDER_SENTENCES]
  const byRole: Record<string, string[]> = {}
  for (const s of sentences) for (const g of s.segs) if (CLOZE_ROLES.includes(g.role)) (byRole[g.role] ??= []).push(g.jp)
  return sentences.flatMap((s) => {
    const gaps = s.segs.map((g, i) => (CLOZE_ROLES.includes(g.role) ? i : -1)).filter((i) => i >= 0)
    if (!gaps.length) return []
    const gap = gaps[Math.floor(Math.random() * gaps.length)]
    const right = s.segs[gap].jp
    const wrong = shuffle([...new Set(byRole[s.segs[gap].role])].filter((x) => x !== right)).slice(0, 3)
    return wrong.length < 3 ? [] : [{ s, gap, choices: shuffle([right, ...wrong]) }]
  })
}

function ClozeQ({ item, typeIt, answer, answered }: { item: ClozeItem; typeIt: boolean; answer: (ok: boolean) => void; answered: boolean }) {
  const [picked, setPicked] = useState<string | null>(null)
  const [text, setText] = useState('')
  const [ok, setOk] = useState<boolean | null>(null)
  const seg = item.s.segs[item.gap]
  const full = item.s.segs.map((g) => g.jp).join('')
  const done = (good: boolean) => { if (answered) return; setOk(good); answer(good); speak(full) }
  const pick = (c: string) => { if (answered) return; setPicked(c); done(c === seg.jp) }
  const check = () => {
    if (!text.trim()) return
    const raw = text.replace(/\s/g, '')
    done(raw === seg.jp || kanaKey(toHiragana(raw)) === kanaKey(seg.reading ?? seg.jp))
  }
  return (
    <div>
      <p className="text-xs font-bold tracking-widest text-muted uppercase">Fill the gap</p>
      <p lang="ja" className="mt-2 font-display text-2xl leading-loose font-extrabold">
        {item.s.segs.map((g, i) => i === item.gap
          ? <span key={i} className={`mx-0.5 inline-block min-w-16 border-b-2 px-1 text-center ${ok === null ? 'border-ink text-muted' : ok ? 'border-r-action text-r-action' : 'border-r-particle text-r-particle'}`}>{ok === null ? '？' : <Ruby jp={g.jp} reading={g.reading} />}</span>
          : <Ruby key={i} jp={g.jp} reading={g.reading} />)}
      </p>
      <p className="mt-1 text-muted">{sentenceEn(item.s)}</p>
      {typeIt ? (
        <div className="mt-3">
          <KanaInput value={text} onChange={setText} onSubmit={check} disabled={answered} label="The missing word" placeholder={seg.en ? `Hint: “${seg.en}”` : 'Type the missing word'} />
          {!answered && <div className="flex justify-end"><button type="button" onClick={check} disabled={!text.trim()} className="min-h-11 rounded-full bg-ink px-5 py-2 text-sm text-card disabled:opacity-40">Check</button></div>}
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-2">
          {item.choices.map((c) => <Choice key={c} state={choiceState(c, seg.jp, picked)} onClick={() => pick(c)} disabled={answered} className="min-h-11 text-center font-display text-lg font-bold"><span lang="ja">{c}</span></Choice>)}
        </div>
      )}
      {ok !== null && (
        <Verdict ok={ok}>
          <div className="flex items-start gap-2">
            <p className="min-w-0 flex-1">
              <span lang="ja" className="font-display text-lg font-bold">{seg.jp}</span>
              {seg.reading && <span lang="ja" className="ml-2 text-muted">{seg.reading}</span>}
              {seg.en && <span className="ml-2">“{seg.en}”</span>}
            </p>
            <Speak text={full} size="sm" />
          </div>
        </Verdict>
      )}
    </div>
  )
}

export function Dictation() {
  const voice = useHasVoice()
  const [mode, setMode] = useState<'dictation' | 'choose' | 'type'>('dictation')
  const pool = useMemo(() => listeningPool(), [])
  return (
    <div className="space-y-3">
      <Pills label="Exercise" value={mode} onChange={setMode} options={[
        { key: 'dictation', label: '🎧 Dictation' }, { key: 'choose', label: 'Cloze: choose' }, { key: 'type', label: 'Cloze: type' },
      ]} />
      {mode === 'dictation' ? (
        <>
          {!voice && <NoVoiceNote extra="Dictation needs a voice; until then the sentence is shown so you can practice typing it." />}
          <Round<ListenItem> key="d" kind="listen" make={() => shuffle(pool).slice(0, ROUND)} label={(it) => `${it.jp}  ${it.en}`}
            render={(item, answer, answered) => <DictationQ item={item} answer={answer} answered={answered} voice={voice} />} />
        </>
      ) : (
        <Round<ClozeItem> key={mode} make={() => shuffle(clozePool()).slice(0, ROUND)} label={(it) => `${it.s.segs[it.gap].jp} — ${it.s.segs.map((g) => g.jp).join('')}`}
          render={(item, answer, answered) => <ClozeQ item={item} typeIt={mode === 'type'} answer={answer} answered={answered} />} />
      )}
    </div>
  )
}
