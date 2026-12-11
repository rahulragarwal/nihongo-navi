import { useMemo, useState } from 'react'
import { toRomaji } from 'wanakana'
import { choiceState, PARTICLE_ITEMS } from '../../data/practice'
import { DRILL_WORDS, KANA_ROWS, MATCH_WORDS, toKatakana } from '../../data/practice-drills'
import { dayReading, drillForms, DRILL_COUNTERS, FORM_INFO, numberReading, seededRandom, shuffleWith, type FormKey } from '../../lib/drills'
import { recordActivity, today } from '../../lib/progress'
import { play } from '../../lib/sfx'
import { speak } from '../../lib/speech'
import { Speak } from '../Speak'
import { Card, Choice, Ruby, Verdict } from './ui'

type DQ = { kind: string; prompt: string; jp?: string; reading?: string; sub?: string; choices: string[]; answer: string; accept?: string[]; why: string }

const KEY = 'nihongo-navi:daily'
type Saved = { date: string; picks: string[] }

const VOICING: [RegExp, string][] = [[/ぽ/, 'ほ'], [/ぼ/, 'ほ'], [/ほ/, 'ぼ'], [/ぴ/, 'ひ'], [/び/, 'ひ'], [/ひ/, 'ぴ'], [/ぱ/, 'は'], [/ば/, 'は'], [/は/, 'ぱ'], [/っ/, 'ち'], [/が/, 'か'], [/か/, 'が'], [/ょ/, '']]

/** Ten questions that depend only on the date, so everyone gets the same set that day. */
function makeDaily(date: string): DQ[] {
  const r = seededRandom('nihongo-navi:' + date)
  const pick = <T,>(a: readonly T[]) => a[Math.floor(r() * a.length)]
  const opts = (answer: string, pool: string[]) => shuffleWith([answer, ...shuffleWith([...new Set(pool)].filter((x) => x !== answer), r).slice(0, 3)], r)
  const qs: DQ[] = []

  const kana = KANA_ROWS.slice(0, 12).flat()
  for (let i = 0; i < 2; i++) {
    const k = pick(kana), shown = i === 1 ? toKatakana(k) : k
    qs.push({ kind: 'Kana', prompt: 'How is this read?', jp: shown, choices: opts(toRomaji(k), kana.map((x) => toRomaji(x))), answer: toRomaji(k), why: `${shown} = ${toRomaji(k)}` })
  }
  const words = shuffleWith(MATCH_WORDS, r)
  for (const [jp, reading, en] of words.slice(0, 2)) {
    qs.push({ kind: 'Word', prompt: 'What does it mean?', jp, reading, choices: opts(en, words.slice(2).map((w) => w[2])), answer: en, why: `${jp} (${reading}) = ${en}` })
  }
  for (const p of shuffleWith(PARTICLE_ITEMS, r).slice(0, 2)) {
    qs.push({ kind: 'Particle', prompt: p.en, jp: `${p.before}＿${p.after}`, choices: shuffleWith(p.choices, r), answer: p.answer, accept: p.accept, why: p.why })
  }
  const verbs = DRILL_WORDS.filter((w) => w.group !== 'adj-na')
  for (let i = 0; i < 2; i++) {
    const w = pick(verbs), all = drillForms(w)
    const key = pick(Object.keys(all) as FormKey[])
    const ans = all[key]!.kana
    qs.push({ kind: 'Conjugation', prompt: `${FORM_INFO[key].title} of`, jp: w.jp, reading: w.kana, sub: w.en, choices: opts(ans, Object.values(all).map((a) => a.kana)), answer: ans, why: `${w.jp} → ${all[key]!.jp} (${ans})` })
  }
  {
    const c = pick(DRILL_COUNTERS), n = 1 + Math.floor(r() * 10), ans = c.readings[n - 1][0]
    const near = VOICING.map(([re, to]) => ans.replace(re, to)).concat([c.readings[n % 10][0]])
    qs.push({ kind: 'Counter', prompt: `How do you say it? (${c.for})`, jp: `${n}${c.suffix}`, choices: opts(ans, near), answer: ans, why: c.note })
  }
  {
    const d = pick([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 14, 20, 24]), ans = dayReading(d)
    const plain = numberReading(d) + 'にち'
    const others = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 20].filter((x) => x !== d).map(dayReading)
    const wrong = [...new Set([plain, ...shuffleWith(others, r)])].filter((x) => x !== ans).slice(0, 3)
    qs.push({ kind: 'Date', prompt: 'Which day of the month?', jp: `${d}日`, choices: shuffleWith([ans, ...wrong], r), answer: ans, why: `${d}日 = ${ans}` })
  }
  return shuffleWith(qs, r)
}

function load(date: string): string[] {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Saved | null
    return s?.date === date ? s.picks : []
  } catch { return [] }
}

export function Daily() {
  const date = today()
  const qs = useMemo(() => makeDaily(date), [date])
  const [picks, setPicks] = useState(() => load(date))
  const [i, setI] = useState(() => Math.min(load(date).length, qs.length))
  const [copied, setCopied] = useState(false)
  const right = (q: DQ, p: string | null) => p === q.answer || !!q.accept?.includes(p ?? '')
  const results = picks.map((p, n) => right(qs[n], p))
  const score = results.filter(Boolean).length

  const choose = (c: string) => {
    if (picks.length > i) return
    const next = [...picks, c]
    setPicks(next)
    localStorage.setItem(KEY, JSON.stringify({ date, picks: next } satisfies Saved))
    recordActivity('quiz')
    play(right(qs[i], c) ? 'correct' : 'wrong')
    if (next.length === qs.length) window.setTimeout(() => play('level'), 450)
  }

  const grid = results.map((ok) => (ok ? '🟩' : '🟥'))
  const share = `Nihongo Navi daily ${date}: ${score}/${qs.length}\n${grid.slice(0, 5).join('')}\n${grid.slice(5).join('')}\n${location.origin}${import.meta.env.BASE_URL}#/practice/games`
  const copy = async () => {
    try { await navigator.clipboard.writeText(share); setCopied(true) } catch { setCopied(false) }
  }

  if (i >= qs.length) {
    return (
      <Card>
        <p className="text-xs font-bold tracking-widest text-muted uppercase">Today's challenge · {date}</p>
        <p className="mt-1 text-3xl font-bold">{score} / {qs.length}</p>
        <p className="mt-2 text-2xl tracking-wider" aria-label={`${score} right out of ${qs.length}`}>{grid.slice(0, 5).join('')}<br />{grid.slice(5).join('')}</p>
        <p className="mt-2 text-muted">Everyone gets the same ten questions today. A new set arrives tomorrow.</p>
        <pre className="mt-3 rounded-xl bg-faint p-3 text-sm break-words whitespace-pre-wrap">{share}</pre>
        <button onClick={copy} className="mt-3 min-h-11 rounded-full bg-ink px-5 py-2 text-card">{copied ? 'Copied ✓' : 'Copy result'}</button>
        <ul className="mt-5 space-y-1 text-sm">
          {qs.map((q, n) => <li key={n}><span aria-hidden>{results[n] ? '🟩' : '🟥'}</span> <span className="text-muted">{q.kind}:</span> <span lang="ja">{q.why}</span></li>)}
        </ul>
      </Card>
    )
  }

  const q = qs[i]
  const picked = picks[i] ?? null
  return (
    <div>
      <div className="mb-2 flex items-center gap-3 text-sm text-muted">
        <span>Daily {i + 1} / {qs.length}</span>
        <span className="flex gap-0.5" aria-hidden>{qs.map((_, n) => <span key={n} className={`h-2 w-2 rounded-full ${n < results.length ? (results[n] ? 'bg-r-action' : 'bg-r-particle') : 'bg-line'}`} />)}</span>
        <span className="ml-auto">One try per day</span>
      </div>
      <Card>
        <p className="text-xs font-bold tracking-widest text-muted uppercase">{q.kind} · {q.prompt}</p>
        {q.jp && (
          <div className="mt-2 flex items-center gap-2">
            <button type="button" onClick={() => speak(q.jp!.replace('＿', picked ?? '　'))} lang="ja" className="font-display text-3xl leading-loose font-extrabold">
              <Ruby jp={q.jp} reading={q.reading} />
            </button>
            {q.sub && <span className="text-muted">{q.sub}</span>}
          </div>
        )}
        <div className="mt-3 grid grid-cols-2 gap-2">
          {q.choices.map((c) => <Choice key={c} state={choiceState(c, q.answer, picked, q.accept)} onClick={() => choose(c)} disabled={picked !== null} className="min-h-11 text-center"><span lang="ja" className="font-bold">{c}</span></Choice>)}
        </div>
        {picked !== null && (
          <>
            <Verdict ok={right(q, picked)}><p>{q.why}</p></Verdict>
            <div className="mt-4 flex items-center justify-end gap-2">
              {q.jp && <Speak text={q.jp.replace('＿', q.answer)} size="sm" />}
              <button autoFocus onClick={() => setI(i + 1)} className="min-h-11 rounded-full bg-ink px-5 py-2 text-card">{i + 1 < qs.length ? 'Next →' : 'See result'}</button>
            </div>
          </>
        )}
      </Card>
    </div>
  )
}
