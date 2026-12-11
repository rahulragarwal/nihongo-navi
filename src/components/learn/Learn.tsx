import type { ReactNode } from 'react'
import { DRILL_WORDS, type DrillWord } from '../../data/practice-drills'
import { drillForms } from '../../lib/drills'
import { BookmarkButton } from '../mywords/BookmarkButton'
import { Ruby } from '../practice/ui'
import { Speak } from '../Speak'
import { goLearn } from '../../lib/route'
import { LEARN_PATH, useLearnDone } from '../../lib/today'
import { StepFooter } from './CheckYourself'
import { CultureTopic, GrammarTopic, KatakanaExtraTopic, PitchTopic, TimeTopic, TypingTopic } from './MoreTopics'
import { TravelTopic } from './Travel'
import { AizuchiTopic, ChunksTopic, ConjugationTopic, KanaTopic, KeigoTopic, NumbersTopic, OrderTopic, ParticlesTopic, QuestionsTopic, SpeakTopic } from './Topics'

type Topic = { key: string; title: string; jp: string; blurb: string; render: (arg?: string) => ReactNode }

const MASU_VERBS = ['食べる', '飲む', '行く', '見る', '書く', '起きる', 'する', '来る']
const ADJ_WORDS = ['高い', '大きい', '新しい', 'いい', '静か', '好き', '有名', 'きれい']
const pick = (jps: string[]) => jps.map((jp) => DRILL_WORDS.find((w) => w.jp === jp)).filter((w): w is DrillWord => !!w)

/** One row: dictionary form → polite (and more) forms, with readings and a play button. */
function FormTable({ words, cols }: { words: DrillWord[]; cols: { key: 'masu' | 'neg' | 'past'; label: string }[] }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-line bg-card">
      <table className="w-full text-left text-sm">
        <thead className="text-xs text-muted"><tr><th className="px-3 py-2">Dictionary form</th>{cols.map((c) => <th key={c.key} className="px-3 py-2">{c.label}</th>)}</tr></thead>
        <tbody className="divide-y divide-line">
          {words.map((w) => {
            const f = drillForms(w)
            return (
              <tr key={w.jp}>
                <td className="px-3 py-2"><span lang="ja" className="font-display text-lg font-bold"><Ruby jp={w.jp} reading={w.kana} /></span><span className="block text-xs text-muted">{w.en}</span></td>
                {cols.map((c) => f[c.key] && (
                  <td key={c.key} className="px-3 py-2"><span className="flex items-center gap-1.5"><span lang="ja" className="font-display text-lg font-bold"><Ruby jp={f[c.key]!.jp} reading={f[c.key]!.kana} /></span><Speak text={f[c.key]!.kana} size="sm" slow={false} /></span></td>
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

/** Step: polite verbs (ます form), built from the conjugation drill words. */
function MasuTopic() {
  return (
    <div className="space-y-3">
      <div className="rounded-2xl border border-line bg-card p-4 text-sm">
        <p><b>Verbs end the sentence.</b> In polite Japanese they end in <b lang="ja">ます</b> (do / will do), <b lang="ja">ません</b> (don't), <b lang="ja">ました</b> (did).</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-muted">
          <li><b className="text-ink">る-verbs</b> (ichidan): drop る, add ます. <span lang="ja">食べる → 食べます</span></li>
          <li><b className="text-ink">う-verbs</b> (godan): the last sound moves to the い-row. <span lang="ja">飲む → 飲みます, 書く → 書きます</span></li>
          <li><b className="text-ink">Two irregulars</b>: <span lang="ja">する → します, 来る → 来ます (きます)</span></li>
        </ul>
      </div>
      <FormTable words={pick(MASU_VERBS)} cols={[{ key: 'masu', label: 'Polite (ます)' }]} />
      <p className="text-sm text-muted">Every other form (ない, た, て …) comes later in the <button onClick={() => goLearn('conjugation')} className="underline hover:text-ink">て-form & conjugation</button> step.</p>
    </div>
  )
}

/** Step: い- and な-adjectives, with a link to the grammar pattern for な-adjectives and です. */
function AdjectivesTopic() {
  return (
    <div className="space-y-3">
      <div className="rounded-2xl border border-line bg-card p-4 text-sm">
        <p><b>Two kinds of adjective.</b> <b lang="ja">い</b>-adjectives end in い and change that い: <span lang="ja">高い → 高くない (not expensive) → 高かった (was expensive)</span>.</p>
        <p className="mt-2"><b lang="ja">な</b>-adjectives work like nouns: <span lang="ja">静かです, 静かじゃない, 静かだった</span>. Before a noun they take な: <span lang="ja">静かな部屋</span> (a quiet room).</p>
        <p className="mt-2 text-muted">Watch out: <span lang="ja">きれい</span> and <span lang="ja">有名</span> end in い-sounds but are な-adjectives. <span lang="ja">いい</span> changes to よ-: <span lang="ja">よくない, よかった</span>.</p>
      </div>
      <FormTable words={pick(ADJ_WORDS)} cols={[{ key: 'masu', label: 'Polite' }, { key: 'neg', label: 'Not' }, { key: 'past', label: 'Was' }]} />
      <p className="text-sm"><a href="#/learn/grammar/copula" className="underline hover:text-ink">Grammar pattern: な-adjectives & だ / です →</a></p>
    </div>
  )
}

/** Every topic. The numbered path comes from LEARN_PATH (lib/today.ts) so the header, Today card and this page agree. */
const ALL: Record<string, Omit<Topic, 'key'>> = {
  hiragana: { title: 'Hiragana & katakana', jp: 'ひらがな', blurb: 'Every sound, tap to hear it', render: () => <KanaTopic /> },
  order: { title: 'です & basic sentences', jp: '語順', blurb: 'X は Y です, and the verb goes last', render: () => <OrderTopic /> },
  particles: { title: 'Particles', jp: '助詞', blurb: 'は が を に で and other particles', render: () => <ParticlesTopic /> },
  masu: { title: 'ます verbs', jp: 'ます形', blurb: 'Polite verbs: します, 食べます, 行きました', render: () => <MasuTopic /> },
  numbers: { title: 'Numbers & counters', jp: '数字', blurb: 'Any number, and how to count things', render: () => <NumbersTopic /> },
  adjectives: { title: 'Adjectives', jp: '形容詞', blurb: 'い and な adjectives: 高い, 静か', render: () => <AdjectivesTopic /> },
  conjugation: { title: 'て-form & conjugation', jp: '活用', blurb: 'て-form and every other form of a verb', render: (w) => <ConjugationTopic initial={w} /> },
  questions: { title: 'Questions', jp: '質問', blurb: 'Question words and how to ask', render: () => <QuestionsTopic /> },
  chunks: { title: 'Set phrases', jp: '決まり文句', blurb: 'Set phrases for daily life', render: () => <ChunksTopic /> },
  aizuchi: { title: 'Aizuchi', jp: '相槌', blurb: 'Sounds that show you are listening', render: () => <AizuchiTopic /> },
  keigo: { title: 'Keigo', jp: '敬語', blurb: 'Polite, honorific and humble speech', render: () => <KeigoTopic /> },
}
const FURTHER: Topic[] = [
  { key: 'speak', title: 'Speak', jp: '話す', blurb: 'Listen, shadow, record yourself', render: () => <SpeakTopic /> },
  { key: 'travel', title: 'Travel phrases', jp: '旅行', blurb: 'Stations, hotels, ordering, shopping, emergencies', render: (g) => <TravelTopic initial={g} /> },
  { key: 'grammar', title: 'Grammar patterns', jp: '文法', blurb: 'たい, てもいい, たら, あげる/くれる and more', render: (k) => <GrammarTopic initial={k} /> },
  { key: 'time', title: 'Time & dates', jp: '日付', blurb: 'Days, months, clock times, last week', render: () => <TimeTopic /> },
  { key: 'katakana-extra', title: 'Katakana for foreign sounds', jp: '外来語', blurb: 'ティ, ファ, ヴ and made-in-Japan English', render: () => <KatakanaExtraTopic /> },
  { key: 'pitch', title: 'Pitch accent', jp: 'アクセント', blurb: 'High and low: 箸 vs 橋', render: () => <PitchTopic /> },
  { key: 'culture', title: 'Social rules', jp: '文化', blurb: 'In-group, saying no, names, Kansai-ben', render: () => <CultureTopic /> },
  { key: 'typing', title: 'Typing Japanese', jp: '入力', blurb: 'Set up a keyboard, romaji input', render: () => <TypingTopic /> },
]
/** Path order: kana → です → particles → ます → numbers → adjectives → て-form → questions → chunks → aizuchi → keigo. */
const TOPICS: Topic[] = [...LEARN_PATH.map((p) => ({ key: p.key, ...ALL[p.key] })), ...FURTHER]
/** The first PATH topics are the numbered learning path; the rest are "Go further". */
const PATH = LEARN_PATH.length

export function Learn({ topic }: { topic: string }) {
  const [key, arg] = topic.split('/')
  const i = TOPICS.findIndex((t) => t.key === key)
  const t = TOPICS[i]
  const learned = useLearnDone()
  const stepsDone = TOPICS.slice(0, PATH).filter((x) => learned[x.key]).length
  const nextKey = TOPICS.slice(0, PATH).find((x) => !learned[x.key])?.key

  if (!t) {
    return (
      <div>
        <h1 className="text-2xl font-bold">Learn</h1>
        <p className="mt-1 text-muted">{PATH} short steps, in the order that helps most. Every Japanese example can be played aloud.</p>
        <div className="mt-5 flex items-center gap-3">
          <h2 className="text-xs font-bold tracking-widest text-muted uppercase">The path</h2>
          <span className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-faint" aria-hidden><span className="block h-full rounded-full bg-r-action" style={{ width: `${(stepsDone / PATH) * 100}%` }} /></span>
          <span className="text-sm text-muted">{stepsDone} / {PATH} done</span>
        </div>
        <ol className="mt-2 grid gap-2 sm:grid-cols-2">
          {TOPICS.slice(0, PATH).map((t, n) => (
            <li key={t.key}>
              <button onClick={() => goLearn(t.key)} className={`flex w-full items-center gap-4 rounded-2xl border bg-card p-4 text-left hover:border-ink ${t.key === nextKey ? 'border-ink' : 'border-line'}`}>
                <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full font-bold ${learned[t.key] ? 'bg-r-action text-card' : 'bg-ink text-card'}`} aria-label={learned[t.key] ? `Step ${n + 1}, done` : `Step ${n + 1}`}>{learned[t.key] ? '✓' : n + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline gap-2"><b>{t.title}</b><span lang="ja" className="font-display text-sm text-muted">{t.jp}</span></span>
                  <span className="block text-sm text-muted">{t.blurb}</span>
                </span>
                {t.key === nextKey && <span className="shrink-0 rounded-full bg-faint px-2 py-0.5 text-xs font-bold">Next</span>}
              </button>
            </li>
          ))}
        </ol>
        <h2 className="mt-8 text-xs font-bold tracking-widest text-muted uppercase">Go further</h2>
        <p className="mt-1 text-sm text-muted">Once the path feels comfortable, dip into these in any order.</p>
        <ul className="mt-2 grid gap-2 sm:grid-cols-2">
          {TOPICS.slice(PATH).map((t) => (
            <li key={t.key}>
              <button onClick={() => goLearn(t.key)} className="flex w-full items-center gap-4 rounded-2xl border border-line bg-card p-4 text-left hover:border-ink">
                <span lang="ja" className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line font-display text-sm font-bold">{t.jp.slice(0, 1)}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline gap-2"><b>{t.title}</b><span lang="ja" className="font-display text-sm text-muted">{t.jp}</span></span>
                  <span className="block text-sm text-muted">{t.blurb}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    )
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
      {/* Phones and tablets: all topics in a fold-out grid, no sideways scrolling. */}
      <details className="group rounded-2xl border border-line bg-card lg:hidden">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-4 py-2 text-sm">
          <span><span className="text-muted">Topics · </span><b>{t.title}</b></span>
          <span aria-hidden className="text-muted transition group-open:rotate-180">▾</span>
        </summary>
        <ol className="grid grid-cols-2 gap-1.5 border-t border-line p-2 sm:grid-cols-3">
          {TOPICS.map((x, n) => (
            <li key={x.key} className={n === PATH ? 'col-span-full mt-1 border-t border-line pt-2' : ''}>
              {n === PATH && <p className="px-1 pb-1 text-xs font-bold tracking-widest text-muted uppercase">Go further</p>}
              <button onClick={(e) => { (e.currentTarget.closest('details') as HTMLDetailsElement).open = false; goLearn(x.key) }}
                className={`flex min-h-11 w-full items-center gap-2 rounded-xl px-3 py-1.5 text-left text-sm ${x.key === t.key ? 'bg-ink text-card' : 'border border-line text-ink hover:border-ink'}`}>
                {n < PATH ? <span className="font-bold">{learned[x.key] ? '✓' : n + 1}</span> : <span aria-hidden>+</span>}{x.title}
              </button>
            </li>
          ))}
        </ol>
      </details>
      {/* Desktop: sidebar */}
      <nav className="hidden lg:block">
        <ol className="flex gap-1.5 pr-10 lg:sticky lg:top-24 lg:flex-col lg:pr-0">
          {TOPICS.map((x, n) => (
            <li key={x.key} className={`shrink-0 ${n === PATH ? 'lg:mt-3 lg:border-t lg:border-line lg:pt-3' : ''}`}>
              <button onClick={() => goLearn(x.key)}
                className={`flex w-full items-center gap-2 rounded-full px-3 py-1.5 text-left text-sm whitespace-nowrap lg:rounded-xl ${x.key === t.key ? 'bg-ink text-card' : 'border border-line bg-card text-muted hover:text-ink lg:border-transparent lg:bg-transparent'}`}>
                {n < PATH ? <span className="font-bold">{learned[x.key] ? '✓' : n + 1}</span> : <span aria-hidden>+</span>}{x.title}
              </button>
            </li>
          ))}
        </ol>
      </nav>
      <section className="min-w-0">
        <p className="text-sm text-muted">{i < PATH ? <>Step {i + 1} of {PATH}{learned[t.key] ? ' · done ✓' : ''} · {stepsDone} / {PATH} done</> : 'Go further'}</p>
        <div className="flex items-center justify-between gap-3">
          <h1 className="flex flex-wrap items-baseline gap-x-3 text-2xl font-bold">{t.title}<span lang="ja" className="font-display text-lg text-muted">{t.jp}</span></h1>
          <BookmarkButton id={t.key} title={t.title} />
        </div>
        <div key={`body:${topic}`} className="mt-4">{t.render(arg ? decodeURIComponent(arg) : undefined)}</div>
        {i < PATH && <StepFooter key={`footer:${t.key}`} topic={t.key} />}
        <div className="mt-8 flex justify-between gap-3 text-sm">
          {i > 0 ? <button onClick={() => goLearn(TOPICS[i - 1].key)} className="rounded-full border border-line px-4 py-2 hover:border-ink">← {TOPICS[i - 1].title}</button> : <span />}
          {i < TOPICS.length - 1 && <button onClick={() => goLearn(TOPICS[i + 1].key)} className="rounded-full bg-ink px-4 py-2 text-card">{TOPICS[i + 1].title} →</button>}
        </div>
      </section>
    </div>
  )
}
