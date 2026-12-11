import { useEffect, useState } from 'react'
import { toHiragana } from 'wanakana'
import { ROUND } from '../../data/practice'
import { toHira } from '../../data/practice-drills'
import {
  commas, dateNote, dayReading, digitsIn, DRILL_COUNTERS, monthReading, numberReading, timeNote, timeReadings,
} from '../../lib/drills'
import { numberToJapanese } from '../../lib/numbers'
import { canSpeak, speak } from '../../lib/speech'
import { Speak } from '../Speak'
import { SentenceRuby } from './Furigana'
import { KanaInput, NoVoiceNote, Pills, Round, Verdict, type AnswerFn } from './ui'
import { useHasVoice } from './useHasVoice'

type Kind = 'number' | 'price' | 'time' | 'date' | 'counter'
type Dir = 'read' | 'hear'

type Q = {
  kind: Kind
  /** What the learner sees, e.g. "4:10" or "¥1,200". */
  shown: string
  /** Written Japanese, spoken aloud and shown in the answer. */
  jp: string
  readings: string[]
  digits: number[]
  sub?: string
  note: string
}

const rnd = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1))

/** 7 inside bigger numbers can also be しち (しちじゅう). */
const withAlts = (r: string) => [...new Set([r, r.replace(/なな/g, 'しち')])]
const DAYS_IN = [0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]

function make(kind: Kind): Q {
  switch (kind) {
    case 'number': {
      const tier = rnd(0, 4)
      const n = [rnd(11, 99), rnd(100, 999), rnd(1000, 9999), rnd(1, 99) * 1000 + rnd(0, 9) * 100, rnd(10, 999) * 10000][tier]
      const j = numberToJapanese(n)!
      return {
        kind, shown: commas(n), jp: j.kanji, readings: withAlts(j.reading), digits: [n],
        note: n >= 10000 ? `Japanese counts in groups of 10,000 (万): ${commas(n)} = ${Math.floor(n / 10000)}万${n % 10000 ? ' ' + commas(n % 10000) : ''}.` : 'Watch the sound changes: さんびゃく, ろっぴゃく, はっぴゃく, さんぜん, はっせん.',
      }
    }
    case 'price': {
      const n = Math.random() < 0.6 ? rnd(10, 999) * 10 : rnd(10, 300) * 100
      return {
        kind, shown: `¥${commas(n)}`, jp: `${commas(n)}円`, readings: withAlts(numberReading(n)).map((r) => r + 'えん'), digits: [n],
        note: `円 is read えん. ${n >= 10000 ? `${commas(n)} = ${Math.floor(n / 10000)}万${n % 10000 ? commas(n % 10000) : ''}円.` : ''}`,
      }
    }
    case 'time': {
      const h = rnd(1, 12), m = Math.random() < 0.25 ? 0 : Math.random() < 0.5 ? rnd(1, 11) * 5 : rnd(1, 59)
      return {
        kind, shown: `${h}:${String(m).padStart(2, '0')}`, jp: m ? `${h}時${m}分` : `${h}時`, readings: timeReadings(h, m),
        digits: m ? [h, m] : [h], note: timeNote(h, m) || 'Hour + じ, minutes + ふん/ぷん.',
      }
    }
    case 'date': {
      const mo = rnd(1, 12), d = Math.random() < 0.5 ? rnd(1, 10) : rnd(11, DAYS_IN[mo])
      return {
        kind, shown: `${mo}/${d}`, sub: 'month / day', jp: `${mo}月${d}日`, readings: [monthReading(mo) + dayReading(d)], digits: [mo, d],
        note: dateNote(mo, d),
      }
    }
    case 'counter': {
      const c = DRILL_COUNTERS[rnd(0, DRILL_COUNTERS.length - 1)], n = rnd(1, 10)
      return { kind, shown: `${n}${c.suffix}`, sub: c.for, jp: `${n}${c.suffix}`, readings: c.readings[n - 1], digits: [n], note: c.note }
    }
  }
}

const KINDS: { key: Kind; label: string }[] = [
  { key: 'number', label: 'Numbers' }, { key: 'price', label: 'Prices 円' }, { key: 'time', label: 'Clock times' },
  { key: 'date', label: 'Dates' }, { key: 'counter', label: 'Counters' },
]

function Question({ q, dir, voice, answer, answered }: { q: Q; dir: Dir; voice: boolean; answer: AnswerFn; answered: boolean }) {
  const [text, setText] = useState('')
  const [ok, setOk] = useState<boolean | null>(null)
  const hear = dir === 'hear'
  useEffect(() => { if (hear && voice) speak(q.jp) }, [q, hear, voice])

  const finish = (good: boolean, reveal = false) => { if (answered) return; setOk(good); answer(good, reveal ? 'reveal' : undefined); if (!hear) speak(q.jp) }
  const check = () => {
    if (!text.trim()) return
    if (hear) {
      const got = digitsIn(text)
      const want = q.kind === 'time' && q.digits.length === 1 ? [[...q.digits], [...q.digits, 0]] : [q.digits]
      finish(want.some((w) => w.length === got.length && w.every((x, i) => x === got[i])))
    } else {
      const h = toHira(toHiragana(text.replace(/[\s、。]/g, '').toLowerCase()))
      finish(q.readings.includes(h))
    }
  }

  const placeholder = !hear ? 'Type the reading in romaji or kana' : q.kind === 'time' ? 'e.g. 4:10' : q.kind === 'date' ? 'month/day, e.g. 3/14' : 'Type the number'
  return (
    <div>
      <p className="text-xs font-bold tracking-widest text-muted uppercase">{hear ? 'Type the number you hear' : 'How do you say it?'}</p>
      {hear ? (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button onClick={() => speak(q.jp)} disabled={!canSpeak} className="min-h-11 rounded-full bg-ink px-5 py-2.5 text-card disabled:opacity-40">🔊 Play</button>
          <button onClick={() => speak(q.jp, true)} disabled={!canSpeak} className="min-h-11 rounded-full border border-line px-5 py-2.5 hover:border-ink disabled:opacity-40">🐢 Slowly</button>
          {q.kind === 'counter' && <span className="text-sm text-muted">counting {q.sub}</span>}
          {!voice && !answered && <span className="text-sm text-muted">No voice. Reading: <span lang="ja" className="font-bold text-ink">{q.readings[0]}</span></span>}
        </div>
      ) : (
        <button type="button" onClick={() => speak(q.jp)} title="Listen" className="mt-2 block text-left">
          <span lang="ja" className="font-display text-4xl font-extrabold">{q.kind === 'counter' || q.kind === 'price' ? q.jp : q.shown}</span>
          {q.sub && <span className="ml-3 text-muted">{q.sub}</span>}
        </button>
      )}
      <div className="mt-3">
        {hear ? (
          <form onSubmit={(e) => { e.preventDefault(); check() }}>
            <input value={text} onChange={(e) => setText(e.target.value)} disabled={answered} autoFocus inputMode={q.kind === 'time' || q.kind === 'date' ? 'decimal' : 'numeric'}
              autoComplete="off" aria-label="The number you heard" placeholder={placeholder}
              className="w-full rounded-xl border border-line bg-paper px-3 py-2.5 text-lg outline-none focus:border-ink disabled:opacity-70" />
          </form>
        ) : (
          <KanaInput value={text} onChange={setText} onSubmit={check} disabled={answered} label="The reading in romaji or kana" placeholder={placeholder} />
        )}
      </div>
      {!answered && (
        <div className="mt-2 flex flex-wrap justify-end gap-2">
          <button type="button" onClick={() => finish(false, true)} className="min-h-11 rounded-full border border-line px-4 py-2 text-sm hover:border-ink">Show answer</button>
          <button type="button" onClick={check} disabled={!text.trim()} className="min-h-11 rounded-full bg-ink px-5 py-2 text-sm text-card disabled:opacity-40">Check</button>
        </div>
      )}
      {ok !== null && (
        <Verdict ok={ok}>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="text-lg font-bold">{q.shown}</span>
            <span lang="ja" className="font-display text-xl leading-loose font-extrabold"><SentenceRuby jp={q.jp} reading={q.readings[0]} /></span>
            <span lang="ja" className="text-lg">{q.readings[0]}</span>
            <Speak text={q.jp} size="sm" />
          </div>
          {q.readings.length > 1 && <p className="text-muted">Also fine: <span lang="ja">{q.readings.slice(1).join('、')}</span></p>}
          <p className="mt-1">{q.note}</p>
        </Verdict>
      )}
    </div>
  )
}

export function Numbers() {
  const voice = useHasVoice()
  const [kinds, setKinds] = useState<Kind[]>(['number', 'time', 'counter'])
  const [dir, setDir] = useState<Dir>('read')
  const toggle = (k: Kind) => setKinds((ks) => (ks.includes(k) ? (ks.length > 1 ? ks.filter((x) => x !== k) : ks) : [...ks, k]))
  return (
    <div className="space-y-3">
      <div className="space-y-2 rounded-2xl border border-line bg-card p-4">
        <Pills label="Topics" value={kinds} onChange={toggle} options={KINDS} />
        <Pills label="Direction" value={dir} onChange={setDir} options={[{ key: 'read', label: '123 → say it' }, { key: 'hear', label: '🔊 hear → 123' }]} />
      </div>
      {dir === 'hear' && !voice && <NoVoiceNote />}
      <Round<Q> key={`${dir}-${kinds.join()}`} make={() => Array.from({ length: ROUND }, (_, i) => make(kinds[i % kinds.length])).sort(() => Math.random() - 0.5)}
        kind={dir === 'hear' ? 'listen' : 'practice'} label={(q) => `${q.shown} = ${q.jp} (${q.readings[0]})`}
        render={(q, answer, answered) => <Question q={q} dir={dir} voice={voice} answer={answer} answered={answered} />} />
    </div>
  )
}
