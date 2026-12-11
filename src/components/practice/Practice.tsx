import type { ReactNode } from 'react'
import { BUILDER_SENTENCES, PARTICLE_ITEMS, READING_TEXTS, TRANSLATE_ITEMS, listeningPool } from '../../data/practice'
import { DRILL_WORDS } from '../../data/practice-drills'
import { SAMPLES } from '../../data/samples'
import { FORM_KEYS } from '../../lib/drills'
import { Conjugation } from './Conjugation'
import { Dictation } from './Dictation'
import { Games } from './Games'
import { Numbers } from './Numbers'
import { Speaking } from './Speaking'
import { SentenceBuilder } from './Builder'
import { Listening } from './Listening'
import { ParticleQuiz } from './Particles'
import { Reading } from './Reading'
import { Translate } from './Translate'

type Group = 'grammar' | 'ears' | 'read' | 'play'
const GROUPS: { key: Group; title: string }[] = [
  { key: 'grammar', title: 'Words & grammar' },
  { key: 'ears', title: 'Listening & speaking' },
  { key: 'read', title: 'Reading & numbers' },
  { key: 'play', title: 'Games' },
]

type Tab = { key: string; group: Group; title: string; jp: string; icon: string; blurb: string; count: () => string; render: () => ReactNode }

const TABS: Tab[] = [
  { key: 'particles', group: 'grammar', title: 'Particle quiz', jp: '助詞', icon: 'は', blurb: 'Fill the gap: は or が, に or で…', count: () => `${PARTICLE_ITEMS.length} questions`, render: () => <ParticleQuiz /> },
  { key: 'conjugation', group: 'grammar', title: 'Conjugation drills', jp: '活用', icon: '活', blurb: 'Type ます, ない, て, past, potential and more', count: () => `${DRILL_WORDS.length} verbs and adjectives · ${FORM_KEYS.length} forms`, render: () => <Conjugation /> },
  { key: 'builder', group: 'grammar', title: 'Sentence builder', jp: '並べ替え', icon: '語', blurb: 'Tap the blocks into Japanese order', count: () => `${SAMPLES.flatMap((e) => e.sentences).length + BUILDER_SENTENCES.length} sentences`, render: () => <SentenceBuilder /> },
  { key: 'listening', group: 'ears', title: 'Listening', jp: '聞き取り', icon: '聞', blurb: 'Hear a sentence, pick its meaning', count: () => `${listeningPool().length} sentences`, render: () => <Listening /> },
  { key: 'translate', group: 'grammar', title: 'Translate', jp: '翻訳', icon: '訳', blurb: 'Say it in Japanese, polite or casual', count: () => `${TRANSLATE_ITEMS.length} sentences`, render: () => <Translate /> },
  { key: 'reading', group: 'read', title: 'Reading', jp: '読解', icon: '読', blurb: 'Short texts with tap-for-meaning words', count: () => `${READING_TEXTS.length} texts`, render: () => <Reading /> },
  { key: 'dictation', group: 'ears', title: 'Dictation & cloze', jp: '書き取り', icon: '書', blurb: 'Type what you hear, or fill in the missing word', count: () => `${listeningPool().length} sentences`, render: () => <Dictation /> },
  { key: 'speaking', group: 'ears', title: 'Speaking check', jp: '発音', icon: '話', blurb: 'Say a sentence and see how close it was', count: () => 'Chrome, Edge or Safari', render: () => <Speaking /> },
  { key: 'numbers', group: 'read', title: 'Numbers, time & counters', jp: '数字', icon: '数', blurb: 'Prices, 4時, はつか, さんぼん… read and hear', count: () => '5 topics · both directions', render: () => <Numbers /> },
  { key: 'games', group: 'play', title: 'Games', jp: 'ゲーム', icon: '遊', blurb: 'Kana typing, memory match, daily challenge', count: () => 'New daily challenge every day', render: () => <Games /> },
]

/** Tabs in the order of their groups (the nav row and the hub both use this). */
const ORDERED = GROUPS.flatMap((g) => TABS.filter((x) => x.group === g.key))

const go = (tab: string) => { window.location.hash = tab ? `#/practice/${tab}` : '#/practice'; window.scrollTo({ top: 0 }) }

function TabCard({ x }: { x: Tab }) {
  return (
    <button onClick={() => go(x.key)} className="flex h-full w-full items-center gap-3 rounded-2xl border border-line bg-card p-3 text-left hover:border-ink sm:gap-4 sm:p-4">
      <span lang="ja" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-ink font-display text-xl font-extrabold text-card sm:h-12 sm:w-12 sm:text-2xl">{x.icon}</span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-baseline gap-x-2"><b>{x.title}</b><span lang="ja" className="font-display text-sm text-muted">{x.jp}</span></span>
        <span className="block text-sm text-muted">{x.blurb}</span>
        <span className="block text-xs text-muted">{x.count()}</span>
      </span>
    </button>
  )
}

export function Practice({ tab }: { tab: string }) {
  const t = TABS.find((x) => x.key === tab)

  if (!t) {
    return (
      <div>
        <h1 className="text-2xl font-bold">Quizzes</h1>
        <p className="mt-1 text-muted">Short rounds with instant feedback. Each answer counts towards your daily goal.</p>
        {GROUPS.map((g) => (
          <section key={g.key} className="mt-6">
            <h2 className="text-xs font-bold tracking-widest text-muted uppercase">{g.title}</h2>
            <ul className="mt-2 grid gap-2 sm:grid-cols-2">
              {TABS.filter((x) => x.group === g.key).map((x) => <li key={x.key}><TabCard x={x} /></li>)}
            </ul>
          </section>
        ))}
      </div>
    )
  }

  return (
    <div>
      <nav aria-label="Practice exercises">
        <ul className="flex flex-wrap gap-1.5">
          <li className="shrink-0"><button onClick={() => go('')} className="rounded-full border border-line bg-card px-3 py-1.5 text-sm text-muted hover:text-ink">← All</button></li>
          {ORDERED.map((x) => (
            <li key={x.key} className="shrink-0">
              <button onClick={() => go(x.key)} aria-current={x.key === t.key ? 'page' : undefined} className={`rounded-full px-3 py-1.5 text-sm whitespace-nowrap ${x.key === t.key ? 'bg-ink text-card' : 'border border-line bg-card text-muted hover:text-ink'}`}>{x.title}</button>
            </li>
          ))}
        </ul>
      </nav>
      <h1 className="mt-4 flex flex-wrap items-baseline gap-x-3 text-2xl font-bold">{t.title}<span lang="ja" className="font-display text-lg text-muted">{t.jp}</span></h1>
      <div key={t.key} className="mt-4">{t.render()}</div>
    </div>
  )
}
