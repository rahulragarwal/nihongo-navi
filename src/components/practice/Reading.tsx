import { useState } from 'react'
import { READING_TEXTS, type ReadText, type Tok } from '../../data/practice'
import { ROLES } from '../../data/roles'
import { award } from '../../lib/progress'
import { speak } from '../../lib/speech'
import { Speak } from '../Speak'
import { Card, Choice, Ruby } from './ui'

const sentenceJp = (toks: Tok[]) => toks.map((t) => t.t).join('')

function Reader({ text, back }: { text: ReadText; back: () => void }) {
  const [furi, setFuri] = useState(true)
  const [english, setEnglish] = useState(false)
  const [sel, setSel] = useState<{ s: number; t: number } | null>(null)
  const [picked, setPicked] = useState<(number | null)[]>(text.questions.map(() => null))
  const whole = text.sentences.map((s) => sentenceJp(s.toks)).join('')
  const done = picked.filter((x) => x !== null).length
  const score = picked.filter((x, i) => x === text.questions[i].answer).length

  const pick = (qi: number, ci: number) => {
    if (picked[qi] !== null) return
    award('practice', ci === text.questions[qi].answer ? 'right' : 'wrong')
    setPicked(picked.map((x, i) => (i === qi ? ci : x)))
  }

  return (
    <div>
      <button onClick={back} className="text-sm text-muted hover:text-ink">← All texts</button>
      <div className="mt-2 flex flex-wrap items-baseline gap-x-3">
        <h2 className="text-xl font-bold">{text.title}</h2>
        <span lang="ja" className="font-display text-muted">{text.jp}</span>
        <span className="rounded-full bg-faint px-2 py-0.5 text-[11px] text-muted">{text.level}</span>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        <button onClick={() => speak(whole)} className="rounded-full bg-ink px-4 py-1.5 text-card">🔊 Play all</button>
        <button onClick={() => speak(whole, true)} className="rounded-full border border-line px-4 py-1.5 hover:border-ink">🐢 Slowly</button>
        <label className="ml-auto flex items-center gap-1.5"><input type="checkbox" checked={furi} onChange={(e) => setFuri(e.target.checked)} /> Furigana</label>
        <label className="flex items-center gap-1.5"><input type="checkbox" checked={english} onChange={(e) => setEnglish(e.target.checked)} /> English</label>
      </div>
      <p className="mt-2 text-xs text-muted">Tap any word for its meaning.</p>

      <Card className="mt-2">
        <ol className="space-y-3">
          {text.sentences.map((s, si) => {
            const tok = sel?.s === si ? s.toks[sel.t] : null
            return (
              <li key={si}>
                <div className="flex items-start gap-2">
                  <p lang="ja" className="min-w-0 flex-1 font-display text-xl leading-[2.2] font-extrabold sm:text-2xl sm:leading-[2.2]">
                    {s.toks.map((t, ti) => {
                      const on = sel?.s === si && sel.t === ti
                      if (!t.en) return <span key={ti}>{t.t}</span>
                      return (
                        <button key={ti} onClick={() => setSel(on ? null : { s: si, t: ti })}
                          className={`rounded-md font-[inherit] ${t.pos === 'particle' ? ROLES.particle.text : ''} ${on ? 'bg-ink text-card' : 'hover:bg-faint'}`}>
                          <Ruby jp={t.t} reading={t.r} show={furi} />
                        </button>
                      )
                    })}
                  </p>
                  <span className="pt-2"><Speak text={sentenceJp(s.toks)} size="sm" /></span>
                </div>
                {tok && (
                  <div role="status" className="mt-1 rounded-xl border border-ink bg-paper px-3 py-2 text-sm">
                    <span lang="ja" className="font-display text-lg font-extrabold">{tok.t}</span>
                    {tok.r && <span lang="ja" className="ml-2 text-muted">{tok.r}</span>}
                    {tok.pos === 'particle' && <span className="ml-2 rounded-full bg-faint px-2 py-0.5 text-[11px] text-muted">particle</span>}
                    <span className="block">{tok.en}</span>
                  </div>
                )}
                {english && <p className="mt-0.5 text-sm text-muted">{s.en}</p>}
              </li>
            )
          })}
        </ol>
      </Card>

      <h3 className="mt-6 text-xs font-bold tracking-widest text-muted uppercase">Did you understand?</h3>
      <ol className="mt-2 grid gap-3">
        {text.questions.map((q, qi) => (
          <li key={qi}>
            <Card>
              <p className="font-bold">{qi + 1}. {q.q}</p>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {q.choices.map((c, ci) => {
                  const p = picked[qi]
                  const state = p === null ? 'idle' : ci === q.answer ? 'right' : ci === p ? 'wrong' : 'dim'
                  return <Choice key={ci} state={state} onClick={() => pick(qi, ci)} disabled={p !== null}>{c}</Choice>
                })}
              </div>
            </Card>
          </li>
        ))}
      </ol>
      {done === text.questions.length && (
        <Card className="mt-3">
          <p className="text-2xl font-bold">{score} / {text.questions.length}</p>
          <p className="text-muted">{score === text.questions.length ? 'You understood everything. Try reading it aloud with the voice.' : 'Turn on English and read the text once more, then try another one.'}</p>
          <button onClick={back} className="mt-3 rounded-full bg-ink px-4 py-2 text-card">Choose another text</button>
        </Card>
      )}
    </div>
  )
}

export function Reading() {
  const [key, setKey] = useState<string | null>(null)
  const text = READING_TEXTS.find((t) => t.key === key)
  if (text) return <Reader key={text.key} text={text} back={() => { setKey(null); window.scrollTo({ top: 0 }) }} />
  return (
    <div>
      <p className="text-sm text-muted">Short texts about everyday life. Tap words for meanings, listen to each sentence, then answer three questions.</p>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {READING_TEXTS.map((t) => (
          <li key={t.key}>
            <button onClick={() => { setKey(t.key); window.scrollTo({ top: 0 }) }} className="flex w-full items-center gap-3 rounded-2xl border border-line bg-card p-4 text-left hover:border-ink">
              <span lang="ja" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-faint font-display text-lg font-extrabold">{t.jp.slice(0, 1)}</span>
              <span className="min-w-0 flex-1">
                <b>{t.title}</b> <span lang="ja" className="font-display text-sm text-muted">{t.jp}</span>
                <span className="block text-sm text-muted">{t.level} · {t.sentences.length} sentences</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
