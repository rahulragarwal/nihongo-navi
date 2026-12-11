import { useMemo, useState } from 'react'
import { BUILDER_SENTENCES, ROUND, sentenceEn, shuffle } from '../../data/practice'
import { ROLES } from '../../data/roles'
import { SAMPLES, type Sentence } from '../../data/samples'
import { sentenceText } from '../../data/ways'
import { toChunks, type Chunk } from '../../lib/order'
import { Speak } from '../Speak'
import { Round, Ruby, Verdict, type AnswerFn } from './ui'

function ChunkText({ c, readings }: { c: Chunk; readings: boolean }) {
  return (
    <span lang="ja" className="font-display font-extrabold">
      {c.parts.map((g, i) => (
        <span key={i} className={g.role === 'particle' ? `mx-0.5 px-1 ${ROLES.particle.text}` : ROLES[g.role].text}>
          <Ruby jp={g.jp} reading={g.reading} show={readings} />
        </span>
      ))}
    </span>
  )
}

function Question({ s, answer, answered, readings }: { s: Sentence; answer: AnswerFn; answered: boolean; readings: boolean }) {
  const chunks = useMemo(() => toChunks(s.segs), [s])
  const order = useMemo(() => {
    const idx = chunks.map((_, i) => i)
    let o = shuffle(idx)
    for (let t = 0; t < 5 && o.every((x, i) => x === i) && idx.length > 1; t++) o = shuffle(idx)
    return o
  }, [chunks])
  const [placed, setPlaced] = useState<number[]>([])
  const [result, setResult] = useState<null | { ok: boolean; natural: boolean; why: string }>(null)
  const n = chunks.length
  const verbLast = chunks[n - 1]?.slot === 'verb'
  const callFirst = chunks[0]?.slot === 'call'

  const check = () => {
    const natural = placed.every((x, i) => x === i)
    let ok = natural, why = ''
    if (!natural) {
      if (!verbLast) why = 'This sentence only works in one order.'
      else if (placed[n - 1] !== n - 1) why = 'The verb (or ending) block always goes last in Japanese.'
      else if (callFirst && placed[0] !== 0) why = 'Calling out to someone (a name, すみません) comes first, before the rest of the sentence.'
      else { ok = true; why = 'Japanese word order is flexible as long as the verb stays last, so this is grammatical. The order below is the most natural one.' }
    }
    setResult({ ok, natural, why })
    answer(ok)
  }
  const text = sentenceText(s)
  return (
    <div>
      <p className="text-xs font-bold tracking-widest text-muted uppercase">Put the blocks in order</p>
      <p className="mt-1 text-lg font-medium">{sentenceEn(s)}</p>

      {/* Answer line */}
      <div className={`mt-3 flex min-h-16 flex-wrap items-center gap-1.5 rounded-xl border-2 border-dashed p-2 ${result ? (result.ok ? 'border-r-action' : 'border-r-particle') : 'border-line'}`}>
        {placed.length === 0 && <span className="px-1 text-sm text-muted">Tap the blocks below…</span>}
        {placed.map((ci) => (
          <button key={ci} disabled={answered} onClick={() => setPlaced(placed.filter((x) => x !== ci))}
            className="rounded-lg border border-line bg-paper px-2 py-1.5 text-lg hover:border-ink" title="Tap to remove">
            <ChunkText c={chunks[ci]} readings={readings} />
          </button>
        ))}
      </div>

      {/* Pool */}
      {!answered && (
        <div className="mt-3 flex min-h-12 flex-wrap gap-1.5">
          {order.filter((ci) => !placed.includes(ci)).map((ci) => (
            <button key={ci} onClick={() => setPlaced([...placed, ci])} className="rounded-lg border border-line bg-card px-2 py-1.5 text-lg shadow-sm hover:border-ink">
              <ChunkText c={chunks[ci]} readings={readings} />
            </button>
          ))}
        </div>
      )}

      {!answered && (
        <div className="mt-3 flex flex-wrap justify-end gap-2">
          {placed.length > 0 && <button onClick={() => setPlaced([])} className="rounded-full border border-line px-4 py-2 text-sm hover:border-ink">Clear</button>}
          <button onClick={() => { setResult({ ok: false, natural: false, why: 'Here is the answer.' }); answer(false, 'reveal') }} className="rounded-full border border-line px-4 py-2 text-sm hover:border-ink">Show answer</button>
          <button onClick={check} disabled={placed.length < n} className="rounded-full bg-ink px-5 py-2 text-sm text-card disabled:opacity-40">Check</button>
        </div>
      )}

      {result && (
        <Verdict ok={result.ok}>
          {result.natural ? <p>That's the most natural order.</p> : <p>{result.why}</p>}
          <p className="mt-2 text-xs font-bold tracking-widest text-muted uppercase">Most natural</p>
          <div className="mt-1 flex items-start gap-2">
            <p className="min-w-0 flex-1 text-xl leading-loose">{chunks.map((c, i) => <ChunkText key={i} c={c} readings={readings} />)}</p>
            <Speak text={text} size="sm" />
          </div>
        </Verdict>
      )}
    </div>
  )
}

export function SentenceBuilder() {
  const [readings, setReadings] = useState(true)
  const pool = useMemo(() => [...SAMPLES.flatMap((e) => e.sentences), ...BUILDER_SENTENCES], [])
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm">
        <p className="text-muted">Colours show each block's job: <span className={ROLES.topic.text}>who/what</span> · <span className={ROLES.object.text}>object</span> · <span className={ROLES.detail.text}>when/where/how</span> · <span className={ROLES.action.text}>verb</span></p>
        <label className="flex items-center gap-2"><input type="checkbox" checked={readings} onChange={(e) => setReadings(e.target.checked)} /> Readings</label>
      </div>
      <Round<Sentence>
        make={() => shuffle(pool).slice(0, ROUND)}
        label={(s) => sentenceText(s)}
        render={(s, answer, answered) => <Question s={s} answer={answer} answered={answered} readings={readings} />}
      />
    </div>
  )
}
