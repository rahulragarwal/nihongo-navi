import type { ReactNode } from 'react'
import { BookmarkButton } from '../mywords/BookmarkButton'
import { goLearn } from '../../lib/route'
import { CultureTopic, GrammarTopic, KatakanaExtraTopic, PitchTopic, TimeTopic, TypingTopic } from './MoreTopics'
import { TravelTopic } from './Travel'
import { AizuchiTopic, ChunksTopic, ConjugationTopic, KanaTopic, KeigoTopic, NumbersTopic, OrderTopic, ParticlesTopic, QuestionsTopic, SpeakTopic } from './Topics'

type Topic = { key: string; title: string; jp: string; blurb: string; render: (arg?: string) => ReactNode }

/** Follows the learning path: kana → order → listening → particles → politeness → … → speaking. */
const TOPICS: Topic[] = [
  { key: 'hiragana', title: 'Hiragana & katakana', jp: 'ひらがな', blurb: 'Every sound, tap to hear it', render: () => <KanaTopic /> },
  { key: 'order', title: 'Word order', jp: '語順', blurb: 'The verb goes last', render: () => <OrderTopic /> },
  { key: 'aizuchi', title: 'Aizuchi', jp: '相槌', blurb: 'Sounds that show you are listening', render: () => <AizuchiTopic /> },
  { key: 'particles', title: 'Particles', jp: '助詞', blurb: 'は が を に で and friends', render: () => <ParticlesTopic /> },
  { key: 'keigo', title: 'Keigo', jp: '敬語', blurb: 'Polite, honorific and humble speech', render: () => <KeigoTopic /> },
  { key: 'numbers', title: 'Numbers & counters', jp: '数字', blurb: 'Any number, and how to count things', render: () => <NumbersTopic /> },
  { key: 'conjugation', title: 'Conjugation', jp: '活用', blurb: 'Every form of a verb or adjective', render: (w) => <ConjugationTopic initial={w} /> },
  { key: 'chunks', title: 'Chunks', jp: '決まり文句', blurb: 'Set phrases for daily life', render: () => <ChunksTopic /> },
  { key: 'questions', title: 'Questions', jp: '質問', blurb: 'Question words and how to ask', render: () => <QuestionsTopic /> },
  { key: 'speak', title: 'Speak', jp: '話す', blurb: 'Listen, shadow, record yourself', render: () => <SpeakTopic /> },
  // Go further (after the path)
  { key: 'travel', title: 'Travel phrases', jp: '旅行', blurb: 'Stations, hotels, ordering, shopping, emergencies', render: () => <TravelTopic /> },
  { key: 'grammar', title: 'Grammar patterns', jp: '文法', blurb: 'たい, てもいい, たら, あげる/くれる and more', render: (k) => <GrammarTopic initial={k} /> },
  { key: 'time', title: 'Time & dates', jp: '日付', blurb: 'Days, months, clock times, last week', render: () => <TimeTopic /> },
  { key: 'katakana-extra', title: 'Katakana for foreign sounds', jp: '外来語', blurb: 'ティ, ファ, ヴ and made-in-Japan English', render: () => <KatakanaExtraTopic /> },
  { key: 'pitch', title: 'Pitch accent', jp: 'アクセント', blurb: 'High and low: 箸 vs 橋', render: () => <PitchTopic /> },
  { key: 'culture', title: 'Social rules', jp: '文化', blurb: 'In-group, saying no, names, Kansai-ben', render: () => <CultureTopic /> },
  { key: 'typing', title: 'Typing Japanese', jp: '入力', blurb: 'Set up a keyboard, romaji input', render: () => <TypingTopic /> },
]
/** The first PATH topics are the numbered learning path; the rest are "Go further". */
const PATH = 10

export function Learn({ topic }: { topic: string }) {
  const [key, arg] = topic.split('/')
  const i = TOPICS.findIndex((t) => t.key === key)
  const t = TOPICS[i]

  if (!t) {
    return (
      <div>
        <h1 className="text-2xl font-bold">Learn</h1>
        <p className="mt-1 text-muted">Ten steps, in the order that helps most. Every Japanese example can be played aloud.</p>
        <h2 className="mt-5 text-xs font-bold tracking-widest text-muted uppercase">The path</h2>
        <ol className="mt-2 grid gap-2 sm:grid-cols-2">
          {TOPICS.slice(0, PATH).map((t, n) => (
            <li key={t.key}>
              <button onClick={() => goLearn(t.key)} className="flex w-full items-center gap-4 rounded-2xl border border-line bg-card p-4 text-left hover:border-ink">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink font-bold text-card">{n + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline gap-2"><b>{t.title}</b><span lang="ja" className="font-display text-sm text-muted">{t.jp}</span></span>
                  <span className="block text-sm text-muted">{t.blurb}</span>
                </span>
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
                {n < PATH ? <span className="font-bold">{n + 1}</span> : <span aria-hidden>+</span>}{x.title}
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
                {n < PATH ? <span className="font-bold">{n + 1}</span> : <span aria-hidden>+</span>}{x.title}
              </button>
            </li>
          ))}
        </ol>
      </nav>
      <section className="min-w-0">
        <p className="text-sm text-muted">{i < PATH ? `Step ${i + 1} of ${PATH}` : 'Go further'}</p>
        <div className="flex items-center justify-between gap-3">
          <h1 className="flex flex-wrap items-baseline gap-x-3 text-2xl font-bold">{t.title}<span lang="ja" className="font-display text-lg text-muted">{t.jp}</span></h1>
          <BookmarkButton id={t.key} title={t.title} />
        </div>
        <div key={topic} className="mt-4">{t.render(arg ? decodeURIComponent(arg) : undefined)}</div>
        <div className="mt-8 flex justify-between gap-3 text-sm">
          {i > 0 ? <button onClick={() => goLearn(TOPICS[i - 1].key)} className="rounded-full border border-line px-4 py-2 hover:border-ink">← {TOPICS[i - 1].title}</button> : <span />}
          {i < TOPICS.length - 1 && <button onClick={() => goLearn(TOPICS[i + 1].key)} className="rounded-full bg-ink px-4 py-2 text-card">{TOPICS[i + 1].title} →</button>}
        </div>
      </section>
    </div>
  )
}
