import type { ReactNode } from 'react'
import { BUILDER_SENTENCES, PARTICLE_ITEMS, READING_TEXTS, TRANSLATE_ITEMS, listeningPool } from '../../data/practice'
import { SAMPLES } from '../../data/samples'
import { SentenceBuilder } from './Builder'
import { Listening } from './Listening'
import { ParticleQuiz } from './Particles'
import { Reading } from './Reading'
import { Translate } from './Translate'

type Tab = { key: string; title: string; jp: string; icon: string; blurb: string; count: () => string; render: () => ReactNode }

const TABS: Tab[] = [
  { key: 'particles', title: 'Particle quiz', jp: '助詞', icon: 'は', blurb: 'Fill the gap: は or が, に or で…', count: () => `${PARTICLE_ITEMS.length} questions`, render: () => <ParticleQuiz /> },
  { key: 'builder', title: 'Sentence builder', jp: '並べ替え', icon: '語', blurb: 'Tap the blocks into Japanese order', count: () => `${SAMPLES.flatMap((e) => e.sentences).length + BUILDER_SENTENCES.length} sentences`, render: () => <SentenceBuilder /> },
  { key: 'listening', title: 'Listening', jp: '聞き取り', icon: '聞', blurb: 'Hear a sentence, pick its meaning', count: () => `${listeningPool().length} sentences`, render: () => <Listening /> },
  { key: 'translate', title: 'Translate', jp: '翻訳', icon: '訳', blurb: 'Say it in Japanese, polite or casual', count: () => `${TRANSLATE_ITEMS.length} sentences`, render: () => <Translate /> },
  { key: 'reading', title: 'Reading', jp: '読解', icon: '読', blurb: 'Short texts with tap-for-meaning words', count: () => `${READING_TEXTS.length} texts`, render: () => <Reading /> },
]

const go = (tab: string) => { window.location.hash = tab ? `#/practice/${tab}` : '#/practice'; window.scrollTo({ top: 0 }) }

export function Practice({ tab }: { tab: string }) {
  const t = TABS.find((x) => x.key === tab)

  if (!t) {
    return (
      <div>
        <h1 className="text-2xl font-bold">Practice</h1>
        <p className="mt-1 text-muted">Short rounds with instant feedback. Each answer counts towards your daily goal.</p>
        <ul className="mt-5 grid gap-2 sm:grid-cols-2">
          {TABS.map((x) => (
            <li key={x.key}>
              <button onClick={() => go(x.key)} className="flex w-full items-center gap-4 rounded-2xl border border-line bg-card p-4 text-left hover:border-ink">
                <span lang="ja" className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-ink font-display text-2xl font-extrabold text-card">{x.icon}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-baseline gap-x-2"><b>{x.title}</b><span lang="ja" className="font-display text-sm text-muted">{x.jp}</span></span>
                  <span className="block text-sm text-muted">{x.blurb}</span>
                  <span className="block text-xs text-muted">{x.count()}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    )
  }

  return (
    <div>
      <nav className="nn-fade-x -mx-3 overflow-x-auto px-3 [scrollbar-width:none]">
        <ul className="flex gap-1.5 pr-10 sm:pr-0">
          <li className="shrink-0"><button onClick={() => go('')} className="rounded-full border border-line bg-card px-3 py-1.5 text-sm text-muted hover:text-ink">← All</button></li>
          {TABS.map((x) => (
            <li key={x.key} className="shrink-0">
              <button onClick={() => go(x.key)} className={`rounded-full px-3 py-1.5 text-sm whitespace-nowrap ${x.key === t.key ? 'bg-ink text-card' : 'border border-line bg-card text-muted hover:text-ink'}`}>{x.title}</button>
            </li>
          ))}
        </ul>
      </nav>
      <h1 className="mt-4 flex items-baseline gap-3 text-2xl font-bold">{t.title}<span lang="ja" className="font-display text-lg text-muted">{t.jp}</span></h1>
      <div key={t.key} className="mt-4">{t.render()}</div>
    </div>
  )
}
