import { useState, type ReactNode } from 'react'
import { toHiragana, toRomaji } from 'wanakana'
import { AIZUCHI, CHUNKS, KEIGO, QWORDS } from '../../data/learn'
import { choiceState, PARTICLE_ITEMS, shuffle, TRANSLATE_ITEMS } from '../../data/practice'
import { ROLES } from '../../data/roles'
import { DRILL_WORDS, KANA_ROWS, toHira, toKatakana } from '../../data/practice-drills'
import { checkTyped, DRILL_COUNTERS, drillForms, FORM_INFO, numberReading, type FormKey } from '../../lib/drills'
import { furigana } from '../../lib/furigana'
import { award } from '../../lib/progress'
import { play } from '../../lib/sfx'
import { speak } from '../../lib/speech'
import { markLearned, useLearnDone } from '../../lib/today'
import { Choice, Ruby, Verdict } from '../practice/ui'
import { XpTag } from '../today/Xp'

/**
 * One question: multiple choice (choices) or typed recall (check).
 * `jp`/`reading` show a Japanese prompt with furigana; `blank` = [start, length] of a gap in `jp` (shown as ＿ until answered).
 * `readings` gives furigana for choices that contain kanji.
 */
type Q = {
  prompt: string; jp?: string; reading?: string; blank?: [number, number]
  choices?: string[]; readings?: Record<string, string>
  check?: (input: string) => boolean; placeholder?: string
  answer: string; accept?: string[]; why: string
}

const opts = (answer: string, pool: string[]) => shuffle([answer, ...shuffle([...new Set(pool)].filter((x) => x !== answer)).slice(0, 3)])
const plain = (s: string) => s.replace(/[\s。、？！?!]/g, '')
/** Typed answers: romaji or kana, katakana = hiragana, spaces and punctuation ignored. */
const sameKana = (input: string, ...answers: string[]) => {
  const h = toHira(toHiragana(plain(input).toLowerCase()))
  return !!h && answers.some((a) => toHira(plain(a)) === h)
}

/** Question makers for every path step (at least 4 questions; typed recall where it makes sense). */
const MAKERS: Record<string, () => Q[]> = {
  // Typed recall: see the kana, type how it sounds.
  hiragana: () => {
    const kana = KANA_ROWS.slice(0, 10).flat()
    return shuffle(kana).slice(0, 5).map((k, i) => {
      const shown = i % 2 ? toKatakana(k) : k
      return { prompt: 'Type how this is read (romaji or kana).', jp: shown, check: (x) => sameKana(x, k) || plain(x).toLowerCase() === toRomaji(k) || (k === 'を' && sameKana(x, 'お')), placeholder: 'e.g. ka', answer: toRomaji(k), why: `${shown} = ${toRomaji(k)}` }
    })
  },
  // です sentences: pick the natural word order (verb / です last).
  order: () => shuffle(TRANSLATE_ITEMS.filter((t) => t.polite.reading.split(/\s+/).length >= 3)).slice(0, 4).map((t) => {
    const blocks = t.polite.reading.replace(/[。？]/g, '').split(/\s+/)
    const right = blocks.join(' ')
    const wrong = new Set<string>()
    for (let n = 0; n < 12 && wrong.size < 3; n++) {
      const sh = shuffle(blocks)
      if (sh[sh.length - 1] !== blocks[blocks.length - 1]) wrong.add(sh.join(' '))
    }
    if (wrong.size < 1) wrong.add([...blocks].reverse().join(' '))
    return { prompt: `Which is natural Japanese for “${t.en}”?`, choices: shuffle([right, ...wrong]), answer: right, why: `${t.polite.jp} (${right}): the verb or です comes last.` }
  }),
  particles: () => shuffle(PARTICLE_ITEMS).slice(0, 5).map((p) => ({
    prompt: p.en, jp: p.before + p.answer + p.after, reading: p.reading.replace(/\s+/g, ''), blank: [p.before.length, p.answer.length] as [number, number],
    choices: shuffle(p.choices), answer: p.answer, accept: p.accept, why: p.why,
  })),
  // Typed recall: dictionary form → polite ます form.
  masu: () => shuffle(DRILL_WORDS.filter((w) => w.group === 'godan' || w.group === 'ichidan' || w.group === 'irregular')).slice(0, 5).map((w) => {
    const a = drillForms(w).masu!
    return { prompt: `Type the polite ます form of “${w.en}”.`, jp: w.jp, reading: w.kana, check: (x) => checkTyped(x, a), placeholder: 'e.g. tabemasu', answer: a.kana, why: `${w.jp} → ${a.jp} (${a.kana})` }
  }),
  numbers: () => {
    const nums = shuffle([3, 4, 7, 9, 10, 14, 20, 36, 99, 100, 300, 800, 1000, 3000, 8000, 10000]).slice(0, 2)
    const qs: Q[] = nums.map((n) => {
      const ans = numberReading(n)
      const near = [n + 1, n - 1, n * 10, Math.max(1, Math.round(n / 10))].filter((x) => x > 0 && x < 100000 && x !== n).map(numberReading)
      return { prompt: 'How do you say this number?', jp: String(n), choices: opts(ans, near), answer: ans, why: `${n} = ${ans}` }
    })
    for (const c of shuffle(DRILL_COUNTERS).slice(0, 2)) {
      const n = 1 + Math.floor(Math.random() * 10), ans = c.readings[n - 1][0]
      qs.push({ prompt: `Type how you say it (${c.for}).`, jp: `${n}${c.suffix}`, check: (x) => sameKana(x, ...c.readings[n - 1]), placeholder: 'romaji or kana', answer: ans, why: c.note })
    }
    return qs
  },
  adjectives: () => {
    const words = [...shuffle(DRILL_WORDS.filter((w) => w.group === 'adj-i')).slice(0, 3), ...shuffle(DRILL_WORDS.filter((w) => w.group === 'adj-na')).slice(0, 2)]
    return shuffle(words).map((w) => {
      const all = drillForms(w)
      const key = (['neg', 'past', 'masu'] as const)[Math.floor(Math.random() * 3)]
      const a = all[key]!
      // Wrong choices: the same form built the other adjective way, plus other forms.
      const other = w.group === 'adj-i' ? [w.kana + (key === 'neg' ? 'じゃない' : key === 'past' ? 'だった' : 'だ')] : [w.kana.replace(/$/, key === 'neg' ? 'くない' : key === 'past' ? 'かった' : 'いです')]
      const label = key === 'neg' ? 'Negative (“not …”)' : key === 'past' ? 'Past (“was …”)' : 'Polite (です)'
      return { prompt: `${label} of “${w.en}”`, jp: w.jp, reading: w.kana, choices: opts(a.kana, [...other, ...Object.values(all).map((x) => x.kana)]), answer: a.kana, why: `${w.jp} → ${a.jp} (${a.kana})` }
    })
  },
  // て-form first, then the plain forms.
  conjugation: () => shuffle(DRILL_WORDS.filter((w) => w.group !== 'adj-na' && w.group !== 'adj-i')).slice(0, 5).map((w, i) => {
    const all = drillForms(w)
    const key: FormKey = i < 3 ? 'te' : (['neg', 'past'] as const)[i % 2]
    const a = all[key]!
    if (i < 2) return { prompt: `Type the ${FORM_INFO[key].title} of “${w.en}”.`, jp: w.jp, reading: w.kana, check: (x: string) => checkTyped(x, a), placeholder: 'romaji or kana', answer: a.kana, why: `${w.jp} → ${a.jp} (${a.kana})` }
    return { prompt: `${FORM_INFO[key].title} of`, jp: w.jp, reading: w.kana, choices: opts(a.kana, Object.values(all).map((x) => x.kana)), answer: a.kana, why: `${w.jp} → ${a.jp} (${a.kana}), ${w.en}` }
  }),
  // Meaning → question word.
  questions: () => {
    const readings = Object.fromEntries(QWORDS.map((q) => [q.jp, q.reading.split(' / ')[0]]))
    return shuffle(QWORDS).slice(0, 5).map((q) => ({
      prompt: `Which word means “${q.en}”?`, choices: opts(q.jp, QWORDS.filter((x) => x.en !== q.en).map((x) => x.jp)), readings, answer: q.jp,
      why: `${q.jp} (${q.reading}) = ${q.en}. ${q.example} ${q.exampleEn}`,
    }))
  },
  // Situation → set phrase.
  chunks: () => {
    const pool = CHUNKS.filter((c, i, all) => all.findIndex((x) => x.en === c.en) === i)
    const readings = Object.fromEntries(pool.filter((c) => c.reading).map((c) => [c.jp, c.reading!]))
    return shuffle(pool).slice(0, 5).map((c) => ({
      prompt: `How do you say “${c.en}”?`, choices: opts(c.jp, pool.filter((x) => x.group === c.group || Math.random() < 0.2).map((x) => x.jp)), readings, answer: c.jp, why: c.note,
    }))
  },
  aizuchi: () => {
    const pool = AIZUCHI.filter((a, i, all) => all.findIndex((x) => x.en === a.en) === i)
    return shuffle(pool).slice(0, 5).map((a) => ({
      prompt: 'What does it mean?', jp: a.jp, reading: a.reading, choices: opts(a.en, pool.map((x) => x.en)), answer: a.en, why: a.note,
    }))
  },
  keigo: () => {
    const pool = KEIGO.filter((k) => k.respect !== '—' && k.humble !== '—')
    const readings = Object.fromEntries(KEIGO.flatMap((k) => [[k.respect, k.respectR], [k.humble, k.humbleR]]))
    return shuffle(pool).slice(0, 5).map((k, i) => {
      const humble = i % 2 === 1
      const ans = humble ? k.humble : k.respect
      const others = KEIGO.map((x) => (humble ? x.humble : x.respect)).filter((x) => x !== '—' && x !== ans)
      // The other direction of the same verb is the most tempting wrong answer.
      return {
        prompt: `${humble ? 'Humble (about yourself)' : 'Respectful (about others)'} form of “${k.en}”`, jp: k.plain, reading: k.plainR,
        choices: shuffle([ans, humble ? k.respect : k.humble, ...shuffle(others.filter((x) => x !== k.respect && x !== k.humble)).slice(0, 2)]).filter((x, n, all) => all.indexOf(x) === n),
        readings, answer: ans,
        why: `${k.plain}: respectful ${k.respect}, humble ${k.humble}.`,
      }
    })
  },
}

/** Japanese prompt with furigana; a blank hides [start, start+len) until answered. */
function Prompt({ jp, reading, blank, filled }: { jp: string; reading?: string; blank?: [number, number]; filled: string | null }) {
  if (!blank) return <Ruby jp={jp} reading={reading && reading !== jp ? reading : undefined} />
  let pieces = reading ? furigana(jp, reading) : [{ text: jp }]
  // No clean match: the whole reading would sit over the sentence and give the answer away.
  if (pieces.length === 1) pieces = [{ text: jp }]
  const [b0, b1] = [blank[0], blank[0] + blank[1]]
  const out: ReactNode[] = []
  let at = 0
  pieces.forEach((p, i) => {
    const from = at, to = at + p.text.length
    at = to
    if (p.rt || to <= b0 || from >= b1) { out.push(p.rt ? <ruby key={i}>{p.text}<rt className="text-[0.5em] font-normal text-muted">{p.rt}</rt></ruby> : <span key={i}>{p.text}</span>); return }
    out.push(<span key={i + 'a'}>{p.text.slice(0, Math.max(0, b0 - from))}</span>)
    if (from <= b0) out.push(<span key={i + 'b'} className={`mx-0.5 inline-grid min-w-8 place-items-center rounded-md border-2 px-1 align-middle ${filled ? `border-transparent ${ROLES.particle.text}` : 'border-dashed border-line text-muted'}`}>{filled ?? '？'}</span>)
    out.push(<span key={i + 'c'}>{p.text.slice(Math.min(p.text.length, b1 - from))}</span>)
  })
  return <>{out}</>
}

/** Where to go next from each step: practice tabs and Revise decks. */
const LINKS: Record<string, [string, string][]> = {
  hiragana: [['#/revise/hiragana', "Add hiragana to today's cards →"], ['#/revise/katakana', 'Katakana cards →'], ['#/practice/games', 'Kana typing game →'], ['#/write/', 'Write kana →']],
  order: [['#/practice/builder', 'Practice word order →'], ['#/practice/translate', 'Say it in Japanese →']],
  masu: [['#/practice/conjugation', 'Practice verb forms →'], ['#/learn/grammar', 'Grammar patterns →']],
  adjectives: [['#/practice/conjugation', 'Practice adjective forms →'], ['#/learn/grammar/copula', 'な-adjectives & です →']],
  aizuchi: [['#/practice/listening', 'Practice listening →']],
  particles: [['#/practice/particles', 'Practice particles →'], ['#/practice/builder', 'Sentence builder →']],
  keigo: [['#/practice/translate', 'Practice polite and casual →']],
  numbers: [['#/practice/numbers', 'Practice numbers and counters →']],
  conjugation: [['#/practice/conjugation', 'Practice conjugation →']],
  chunks: [['#/practice/translate', 'Practice saying it in Japanese →'], ['#/learn/travel', 'Travel phrases →']],
  questions: [['#/practice/listening', 'Practice listening →'], ['#/practice/translate', 'Practice translating →']],
  speak: [['#/practice/speaking', 'Practice speaking →'], ['#/practice/dictation', 'Dictation →']],
}

/** Footer of a Learn path step: completion state, a short "Check yourself" quiz (passing completes the step) and deep links. */
export function StepFooter({ topic }: { topic: string }) {
  const done = useLearnDone()[topic]
  const make = MAKERS[topic]
  const links = LINKS[topic] ?? []
  return (
    <section className="mt-8 rounded-2xl border border-line bg-card p-4" aria-label="Check yourself">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-bold">{done ? 'Step complete ✓' : 'Check yourself'}</h2>
        {done && <button onClick={() => markLearned(topic, false)} className="text-xs text-muted underline hover:text-ink">Mark as not done</button>}
      </div>
      {!done && make && <><p className="text-sm text-muted">Get all but one right to complete this step.</p><Quiz key={topic} make={make} onPass={() => markLearned(topic)} /></>}
      {links.length > 0 && (
        <p className="mt-3 flex flex-wrap gap-2 border-t border-line pt-3 text-sm">
          {links.map(([href, label]) => <a key={href} href={href} className="inline-flex min-h-11 items-center rounded-full border border-line px-3 py-1 hover:border-ink sm:min-h-0">{label}</a>)}
        </p>
      )}
    </section>
  )
}

/** 4–5 questions; passing (at most one miss) completes the step. */
function Quiz({ make, onPass }: { make: () => Q[]; onPass: () => void }) {
  const [qs, setQs] = useState(make)
  const [i, setI] = useState(0)
  const [picks, setPicks] = useState<string[]>([])
  const [oks, setOks] = useState<boolean[]>([])
  const [xp, setXp] = useState<number[]>([])
  const [typed, setTyped] = useState('')
  const score = oks.filter(Boolean).length
  const pass = score >= qs.length - 1

  if (i >= qs.length) {
    return (
      <div className="mt-2">
        <p className="text-2xl font-bold">{score} / {qs.length}</p>
        <p className="text-sm text-muted">{pass ? 'Nice: this step is ticked off.' : 'Almost. Read the step again and have another go: new questions each time.'}</p>
        {!pass && (
          <div className="mt-3 flex flex-wrap gap-2">
            <button onClick={() => { setQs(make()); setI(0); setPicks([]); setOks([]); setXp([]); setTyped('') }} className="min-h-11 rounded-full bg-ink px-5 py-2 text-card">Try again</button>
          </div>
        )}
      </div>
    )
  }

  const q = qs[i]
  const picked = picks[i] ?? null
  const ok = oks[i] ?? false
  const submit = (c: string) => {
    if (picked !== null || !c.trim()) return
    const right = q.check ? q.check(c) : c === q.answer || !!q.accept?.includes(c)
    setPicks([...picks, c]); setOks([...oks, right])
    setXp([...xp, award('quiz', right ? 'right' : 'wrong')])
    play(right ? 'correct' : 'wrong')
  }
  const next = () => {
    const n = i + 1
    setI(n); setTyped('')
    if (n >= qs.length && oks.filter(Boolean).length >= qs.length - 1) { onPass(); play('level') }
  }
  const sayText = q.jp ? (q.reading && !q.blank ? q.reading : q.jp) : ''
  return (
    <div className="mt-2">
      <p className="text-xs text-muted">Question {i + 1} of {qs.length}</p>
      <p className="mt-1 text-sm">{q.prompt}</p>
      {q.jp && (
        <button type="button" onClick={() => speak(sayText)} lang="ja" className="mt-1 font-display text-3xl leading-loose font-extrabold">
          <Prompt jp={q.jp} reading={q.reading} blank={q.blank} filled={picked !== null ? q.answer : null} />
        </button>
      )}
      {q.check ? (
        <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); submit(typed) }}>
          <input value={typed} onChange={(e) => setTyped(e.target.value)} disabled={picked !== null} autoFocus aria-label="Your answer"
            autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false} placeholder={q.placeholder}
            className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-paper px-3 py-2 text-lg outline-none focus:border-ink disabled:opacity-70" />
          {picked === null && <button type="submit" className="min-h-11 rounded-full bg-ink px-5 py-2 text-card">Check</button>}
        </form>
      ) : (
        <div className="mt-2 grid grid-cols-2 gap-2">
          {q.choices!.map((c) => (
            <Choice key={c} state={choiceState(c, q.answer, picked, q.accept)} onClick={() => submit(c)} disabled={picked !== null} className="min-h-11 text-center">
              <span lang="ja" className="font-bold"><Ruby jp={c} reading={q.readings?.[c]} /></span>
            </Choice>
          ))}
        </div>
      )}
      {picked !== null && (
        <>
          <Verdict ok={ok}>
            {q.check && !ok && <p>Answer: <b lang="ja">{q.answer}</b></p>}
            <p>{q.why}</p>
          </Verdict>
          <div className="mt-3 flex items-center justify-end gap-2">
            <XpTag xp={xp[i]} />
            <button autoFocus onClick={next} className="min-h-11 rounded-full bg-ink px-5 py-2 text-card">{i + 1 < qs.length ? 'Next →' : 'See result'}</button>
          </div>
        </>
      )}
    </div>
  )
}
