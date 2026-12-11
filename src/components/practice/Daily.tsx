import { useMemo, useState } from 'react'
import { toRomaji } from 'wanakana'
import { choiceState, PARTICLE_ITEMS } from '../../data/practice'
import { DRILL_WORDS, KANA_ROWS, MATCH_WORDS, toKatakana } from '../../data/practice-drills'
import { dayReading, drillForms, DRILL_COUNTERS, FORM_INFO, numberReading, seededRandom, shuffleWith, type FormKey } from '../../lib/drills'
import { award, bonus, BONUS, claimed, today, xpFor } from '../../lib/progress'
import { DAILY_KEY as KEY, type DailySaved as Saved } from '../../lib/today'
import { getJSON, isObject, setJSON } from '../../lib/storage'
import { RoundSummary, XpTag } from '../today/Xp'
import { play } from '../../lib/sfx'
import { speak } from '../../lib/speech'
import { Speak } from '../Speak'
import { RomajiLine } from './Furigana'
import { partReadings } from './readings'
import { Card, Choice, Ruby, Verdict } from './ui'

type DQ = { kind: string; prompt: string; jp?: string; reading?: string; sub?: string; choices: string[]; answer: string; accept?: string[]; why: string }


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
    const parts = partReadings(p.before, p.answer, p.after, p.reading)
    qs.push({ kind: 'Particle', prompt: p.en, jp: `${p.before}＿${p.after}`, reading: parts ? `${parts.before}＿${parts.after}` : undefined, choices: shuffleWith(p.choices, r), answer: p.answer, accept: p.accept, why: p.why })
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

/** Where to read up after a miss, by question kind. */
const LESSON: Record<string, string> = { Kana: '#/learn/hiragana', Particle: '#/learn/particles', Conjugation: '#/learn/conjugation', Counter: '#/learn/numbers', Date: '#/learn/numbers' }

function load(date: string): string[] {
  const s = getJSON<Saved | null>(KEY, null, (v) => isObject(v) && Array.isArray(v.picks))
  return s?.date === date ? s.picks : []
}

export function Daily() {
  const date = today()
  const qs = useMemo(() => makeDaily(date), [date])
  const [picks, setPicks] = useState(() => load(date))
  // Coming back mid-challenge reopens the last answered question, so its explanation is still visible.
  const [i, setI] = useState(() => { const n = load(date).length; return n >= qs.length ? qs.length : Math.max(0, n - 1) })
  const [xps, setXps] = useState<Record<number, number>>({})
  const [copied, setCopied] = useState(false)
  const right = (q: DQ, p: string | null) => p === q.answer || !!q.accept?.includes(p ?? '')
  const results = picks.map((p, n) => right(qs[n], p))
  const score = results.filter(Boolean).length

  const choose = (c: string) => {
    if (picks.length > i) return
    const next = [...picks, c]
    setPicks(next)
    const sc = next.filter((p, n) => right(qs[n], p)).length
    setJSON(KEY, { date, picks: next, score: sc } satisfies Saved)
    setXps((x) => ({ ...x, [i]: award('quiz', right(qs[i], c) ? 'right' : 'wrong') }))
    play(right(qs[i], c) ? 'correct' : 'wrong')
    // Finishing pays the daily bonus once per day, however often the page is reopened.
    if (next.length === qs.length) { bonus(BONUS.daily, 'daily:' + date); window.setTimeout(() => play('level'), 450) }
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
        <RoundSummary xp={picks.reduce((n, p, k) => n + xpFor('quiz', right(qs[k], p) ? 'right' : 'wrong'), 0)} extra={[{ label: 'Daily challenge done', xp: claimed('daily:' + date) ? BONUS.daily : 0 }]} />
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
        <RomajiLine reading={q.reading} />
        <div className="mt-3 grid grid-cols-2 gap-2">
          {q.choices.map((c) => <Choice key={c} state={choiceState(c, q.answer, picked, q.accept)} onClick={() => choose(c)} disabled={picked !== null} className="min-h-11 text-center"><span lang="ja" className="font-bold">{c}</span></Choice>)}
        </div>
        {picked !== null && (
          <>
            <Verdict ok={right(q, picked)}><p>{q.why}</p></Verdict>
            <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
              {!right(q, picked) && LESSON[q.kind] && <a href={LESSON[q.kind]} className="mr-auto text-sm text-muted underline hover:text-ink">Review the lesson →</a>}
              <XpTag xp={xps[i]} />
              {q.jp && <Speak text={q.jp.replace('＿', q.answer)} size="sm" />}
              <button autoFocus onClick={() => setI(i + 1)} className="min-h-11 rounded-full bg-ink px-5 py-2 text-card">{i + 1 < qs.length ? 'Next →' : 'See result'}</button>
            </div>
          </>
        )}
      </Card>
    </div>
  )
}
