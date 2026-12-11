import { useState } from 'react'
import { matches, ROUND, shuffle, TRANSLATE_ITEMS, type TransItem, type TransVersion } from '../../data/practice'
import { convert } from '../../lib/romaji'
import { Speak } from '../Speak'
import { RomajiLine } from './Furigana'
import { Round, Ruby, Verdict, type AnswerFn } from './ui'

type Q = { item: TransItem; target: 'polite' | 'casual' }

function VersionRow({ label, v, active }: { label: string; v: TransVersion; active: boolean }) {
  return (
    <div className={`flex items-start gap-2 rounded-xl p-2.5 ${active ? 'bg-card' : ''}`}>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold tracking-widest text-muted uppercase">{label}{active && ' · asked for'}</p>
        <p lang="ja" className="font-display text-xl leading-loose font-extrabold"><Ruby jp={v.jp} reading={v.reading.replace(/\s/g, '')} /></p>
        <p lang="ja" className="text-sm text-muted">{v.reading}</p>
        <RomajiLine reading={v.reading} />
      </div>
      <Speak text={v.jp} size="sm" />
    </div>
  )
}

function Question({ q, answer, answered }: { q: Q; answer: AnswerFn; answered: boolean }) {
  const [text, setText] = useState('')
  const [result, setResult] = useState<null | { ok: boolean; other: boolean; shown: boolean }>(null)
  const conv = convert(text)
  const want = q.item[q.target]
  const other = q.item[q.target === 'polite' ? 'casual' : 'polite']
  const check = () => {
    if (!text.trim() || answered) return
    const ok = matches(text, want)
    setResult({ ok, other: !ok && matches(text, other), shown: false })
    answer(ok)
  }
  const show = () => { setResult({ ok: false, other: false, shown: true }); answer(false, 'reveal') }
  return (
    <div>
      <p className="flex flex-wrap items-center gap-2 text-xs font-bold tracking-widest text-muted uppercase">
        Say it in Japanese
        <span className={`rounded-full px-2 py-0.5 tracking-normal normal-case ${q.target === 'polite' ? 'bg-ink text-card' : 'border border-line text-ink'}`}>{q.target === 'polite' ? 'Polite (です/ます)' : 'Casual (friends)'}</span>
      </p>
      <p className="mt-2 text-2xl font-bold">{q.item.en}</p>
      <form onSubmit={(e) => { e.preventDefault(); check() }} className="mt-3">
        <input value={text} onChange={(e) => setText(e.target.value)} disabled={answered} autoFocus
          autoCapitalize="off" autoCorrect="off" spellCheck={false} aria-label="Your answer in romaji or kana"
          placeholder="Type romaji, e.g. watashi ha…" className="w-full rounded-xl border border-line bg-paper px-3 py-2.5 text-lg outline-none focus:border-ink disabled:opacity-70" />
        <p lang="ja" className="mt-1 min-h-8 font-display text-2xl font-extrabold break-all">
          {conv && !conv.hasKanji ? conv.hiragana : conv?.hasKanji ? conv.input : <span className="text-base font-normal text-muted" lang="en">Kana appears here as you type.</span>}
        </p>
        {!answered && (
          <div className="mt-2 flex flex-wrap items-center justify-end gap-2">
            <span className="mr-auto text-xs text-muted">Type particles as written: ha (は), wo (を), he (へ). Spaces don't matter.</span>
            <button type="button" onClick={show} className="rounded-full border border-line px-4 py-2 text-sm hover:border-ink">Show answer</button>
            <button type="submit" disabled={!text.trim()} className="rounded-full bg-ink px-5 py-2 text-sm text-card disabled:opacity-40">Check</button>
          </div>
        )}
      </form>
      {result && (
        <Verdict ok={result.ok}>
          {result.ok && <p>Well said.</p>}
          {result.other && <p>Those are the right words, but that's the <b>{q.target === 'polite' ? 'casual' : 'polite'}</b> version. We asked for {q.target}.</p>}
          {!result.ok && !result.other && !result.shown && <p>Compare yours with the answer below. Small differences in particles or endings change the meaning or politeness.</p>}
          {result.shown && <p>Here's how to say it. Read it aloud along with the voice.</p>}
          <div className="mt-2 grid gap-1 rounded-xl bg-paper p-1">
            <VersionRow label="Polite" v={q.item.polite} active={q.target === 'polite'} />
            <VersionRow label="Casual" v={q.item.casual} active={q.target === 'casual'} />
          </div>
          {q.item.note && <p className="mt-2 text-muted">{q.item.note}</p>}
        </Verdict>
      )}
    </div>
  )
}

export function Translate() {
  return (
    <Round<Q>
      make={() => shuffle(TRANSLATE_ITEMS).slice(0, ROUND).map((item, i) => ({ item, target: (i + Math.round(Math.random())) % 2 === 0 ? 'polite' : 'casual' }))}
      label={(q) => `${q.item[q.target].jp}  ${q.item.en}`}
      render={(q, answer, answered) => <Question q={q} answer={answer} answered={answered} />}
    />
  )
}
