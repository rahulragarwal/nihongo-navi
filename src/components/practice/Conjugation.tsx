import { useMemo, useState } from 'react'
import { DRILL_WORDS, GROUP_LABEL, type DrillGroup, type DrillWord } from '../../data/practice-drills'
import { checkTyped, drillForms, explain, FORM_INFO, FORM_KEYS, formsFor, type FormKey } from '../../lib/drills'
import { award, payRoundBonus, type RoundBonus } from '../../lib/progress'
import { getRaw, setRaw } from '../../lib/storage'
import { play } from '../../lib/sfx'
import { speak } from '../../lib/speech'
import { Speak } from '../Speak'
import { RoundSummary, XpTag } from '../today/Xp'
import { Card, KanaInput, Pills, Ruby, Verdict } from './ui'

const BEST_KEY = 'nihongo-navi:conj-best'
/** The drill is endless; every ROUND answers count as a round (summary + bonuses). */
const ROUND = 10
const GROUPS = Object.keys(GROUP_LABEL) as DrillGroup[]

type Q = { w: DrillWord; key: FormKey }

function pickQuestion(groups: DrillGroup[], forms: FormKey[], prev?: Q): Q | null {
  const options: Q[] = []
  for (const w of DRILL_WORDS) {
    if (!groups.includes(w.group)) continue
    for (const key of formsFor(w)) if (forms.includes(key)) options.push({ w, key })
  }
  if (!options.length) return null
  const fresh = options.filter((o) => o.w !== prev?.w)
  const pool = fresh.length ? fresh : options
  return pool[Math.floor(Math.random() * pool.length)]
}

const toggle = <K,>(list: K[], k: K) => (list.includes(k) ? (list.length > 1 ? list.filter((x) => x !== k) : list) : [...list, k])

export function Conjugation() {
  const [groups, setGroups] = useState<DrillGroup[]>(['godan', 'ichidan', 'irregular'])
  const [forms, setForms] = useState<FormKey[]>(['masu', 'neg', 'past', 'te'])
  const [q, setQ] = useState<Q | null>(() => pickQuestion(['godan', 'ichidan', 'irregular'], ['masu', 'neg', 'past', 'te']))
  const [text, setText] = useState('')
  const [result, setResult] = useState<null | { ok: boolean; shown?: boolean; xp: number }>(null)
  // Answers in the current round of ROUND, and the summary shown after the last one.
  const [round, setRound] = useState({ right: 0, total: 0, xp: 0 })
  const [summary, setSummary] = useState<null | { xp: number; bonus: RoundBonus }>(null)
  const [streak, setStreak] = useState(0)
  const [best, setBest] = useState(() => Number(getRaw(BEST_KEY)) || 0)
  const [score, setScore] = useState({ right: 0, total: 0 })

  const answer = useMemo(() => (q ? drillForms(q.w)[q.key] ?? null : null), [q])

  const next = (g = groups, f = forms) => { setQ((prev) => pickQuestion(g, f, prev ?? undefined)); setText(''); setResult(null); setSummary(null) }
  const changeGroups = (k: DrillGroup) => { const g = toggle(groups, k); setGroups(g); next(g, forms) }
  const changeForms = (k: FormKey) => { const f = toggle(forms, k); setForms(f); next(groups, f) }

  const finish = (ok: boolean, shown = false) => {
    if (!answer || result) return
    const xp = award('practice', ok ? 'right' : shown ? 'reveal' : 'wrong')
    setResult({ ok, shown, xp })
    setScore((s) => ({ right: s.right + (ok ? 1 : 0), total: s.total + 1 }))
    const r = { right: round.right + (ok ? 1 : 0), total: round.total + 1, xp: round.xp + xp }
    if (r.total >= ROUND) { setSummary({ xp: r.xp, bonus: payRoundBonus(r.right, r.total) }); setRound({ right: 0, total: 0, xp: 0 }) } else setRound(r)
    if (ok) {
      const s = streak + 1
      setStreak(s)
      if (s > best) { setBest(s); setRaw(BEST_KEY, String(s)) }
      play(s > 0 && s % 10 === 0 ? 'level' : 'correct')
    } else { setStreak(0); play('wrong') }
    speak(answer.jp)
  }
  const check = () => { if (answer && text.trim()) finish(checkTyped(text, answer)) }

  return (
    <div className="space-y-3">
      <details className="rounded-2xl border border-line bg-card p-4" open={score.total === 0}>
        <summary className="cursor-pointer font-bold">Choose what to drill</summary>
        <p className="mt-3 text-xs font-bold tracking-widest text-muted uppercase">Words</p>
        <div className="mt-1.5">
          <Pills label="Word groups" value={groups} onChange={changeGroups}
            options={GROUPS.map((k) => ({ key: k, label: <>{GROUP_LABEL[k].title} <span lang="ja" className="opacity-70">{GROUP_LABEL[k].jp}</span></> }))} />
        </div>
        <p className="mt-3 text-xs font-bold tracking-widest text-muted uppercase">Forms</p>
        <div className="mt-1.5">
          <Pills label="Forms" value={forms} onChange={changeForms} options={FORM_KEYS.map((k) => ({ key: k, label: FORM_INFO[k].title }))} />
        </div>
        <p className="mt-2 text-xs text-muted">Adjectives skip forms they don't have (potential, volitional, passive, causative).</p>
      </details>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
        <span>Streak <b className="text-ink">{streak}</b>{streak >= 3 && ' 🔥'}</span>
        <span>Best <b className="text-ink">{best}</b></span>
        <span className="ml-auto">Round {round.total} / {ROUND} · Session <b className="text-ink">{score.right}</b> / {score.total}</span>
      </div>

      {!q || !answer ? (
        <Card><p className="text-muted">None of the chosen words have the chosen forms. Pick another form or add verbs.</p></Card>
      ) : (
        <Card>
          <p className="text-xs font-bold tracking-widest text-muted uppercase">{GROUP_LABEL[q.w.group].title}</p>
          <button type="button" onClick={() => speak(q.w.jp)} className="mt-1 block text-left" title="Listen">
            <span lang="ja" className="font-display text-3xl leading-loose font-extrabold"><Ruby jp={q.w.jp} reading={q.w.kana} /></span>
            <span className="ml-2 text-muted">{q.w.en}</span>
          </button>
          <p className="mt-1 text-lg">
            Make the <b>{FORM_INFO[q.key].title}</b> <span lang="ja" className="font-display text-muted">{FORM_INFO[q.key].jp}</span>
            <span className="block text-sm text-muted">{FORM_INFO[q.key].en}</span>
          </p>
          <div className="mt-3">
            <KanaInput key={`${q.w.jp}-${q.key}`} value={text} onChange={setText} onSubmit={result ? () => next() : check} disabled={!!result}
              label="Your answer in romaji, kana or kanji" placeholder="Type romaji, kana or kanji" />
          </div>
          {!result && (
            <div className="mt-2 flex flex-wrap justify-end gap-2">
              <button type="button" onClick={() => finish(false, true)} className="min-h-11 rounded-full border border-line px-4 py-2 text-sm hover:border-ink">Show answer</button>
              <button type="button" onClick={check} disabled={!text.trim()} className="min-h-11 rounded-full bg-ink px-5 py-2 text-sm text-card disabled:opacity-40">Check</button>
            </div>
          )}
          {result && (
            <>
              <Verdict ok={result.ok}>
                {result.shown && <p className="text-muted">Here's the answer.</p>}
                <div className="flex flex-wrap items-center gap-2">
                  <span lang="ja" className="font-display text-2xl leading-loose font-extrabold"><Ruby jp={answer.jp} reading={answer.kana} /></span>
                  {answer.jp !== answer.kana && <span lang="ja" className="text-muted">{answer.kana}</span>}
                  <Speak text={answer.jp} size="sm" />
                </div>
                {answer.alts.length > 0 && <p className="text-muted">Also accepted: <span lang="ja">{answer.alts.join('、')}</span></p>}
                <p className="mt-1">{explain(q.w, q.key)}</p>
              </Verdict>
              {summary && (
                <div className="mt-4">
                  <p className="text-xs font-bold tracking-widest text-muted uppercase">Round of {ROUND} complete</p>
                  <RoundSummary xp={summary.xp} extra={[{ label: 'Round finished', xp: summary.bonus.finish }, { label: 'Perfect round', xp: summary.bonus.perfect }]} />
                </div>
              )}
              <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
                {!result.ok && <a href="#/learn/conjugation" className="mr-auto text-sm text-muted underline hover:text-ink">Review the lesson →</a>}
                <XpTag xp={result.xp} />
                <button autoFocus onClick={() => next()} className="min-h-11 rounded-full bg-ink px-5 py-2 text-card">Next →</button>
              </div>
            </>
          )}
        </Card>
      )}
    </div>
  )
}
