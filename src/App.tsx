import { lazy, Suspense, useMemo, useState } from 'react'
import { Forms } from './components/Forms'
import { Guide } from './components/Guide'
import { History } from './components/History'
import { Celebrations, StreakChip } from './components/ProgressPanel'
import { Result } from './components/Result'
import { Credits } from './components/Credits'
import { DictView } from './components/DictView'
import { Wave } from './components/Wave'
import { MadeInIndia } from './components/MadeInIndia'
import { ColourDemo } from './components/ColourDemo'
import { SearchBar } from './components/SearchBar'
import { Sentences } from './components/Sentences'
import { SettingsMenu } from './components/SettingsMenu'
import { findSample } from './data/samples'
import { useHistory } from './lib/history'
import { convert } from './lib/romaji'
import { goWord, useRoute } from './lib/route'
import { useAutoSpeak } from './lib/speech'
import { useT } from './lib/i18n'
import { tourDone } from './components/demo/tour'
import { useSettings } from './lib/settings'

// Bigger pages load on first visit.
const Learn = lazy(() => import('./components/learn/Learn').then((m) => ({ default: m.Learn })))
const Revise = lazy(() => import('./components/Revise').then((m) => ({ default: m.Revise })))
const Practice = lazy(() => import('./components/practice/Practice').then((m) => ({ default: m.Practice })))
const PAGE_VIEWS = {
  words: lazy(() => import('./components/mywords/MyWords').then((m) => ({ default: m.MyWords }))),
  kanji: lazy(() => import('./components/kanji/KanjiPage').then((m) => ({ default: m.KanjiPage }))),
  stats: lazy(() => import('./components/stats/Stats').then((m) => ({ default: m.Stats }))),
  print: lazy(() => import('./components/print/Print').then((m) => ({ default: m.Print }))),
  write: lazy(() => import('./components/write/Write').then((m) => ({ default: m.Write }))),
  read: lazy(() => import('./components/reader/Reader').then((m) => ({ default: m.Reader }))),
  tutor: lazy(() => import('./components/tutor/Tutor').then((m) => ({ default: m.Tutor }))),
  share: lazy(() => import('./components/share/Share').then((m) => ({ default: m.Share }))),
  play: lazy(() => import('./components/demo/Quest').then((m) => ({ default: () => <m.Quest /> }))),
  help: lazy(() => import('./components/Manual').then((m) => ({ default: () => <m.Manual /> }))),
}

const TOOLS: [string, string, string][] = [
  ['#/words', '単語帳', 'My words'],
  ['#/kanji/', '漢字', 'Kanji explorer'],
  ['#/write/', '書く', 'Writing practice'],
  ['#/read', '読む', 'Reader'],
  ['#/stats', '記録', 'Your stats'],
  ['#/print', '印刷', 'Print worksheets'],
  ['#/tutor', '先生', 'AI tutor'],
  ['#/learn/travel', '旅行', 'Travel phrases'],
]

/** One line at the top of each section saying what it is for. */
const INTRO: Record<string, string> = {
  word: 'Look up: type romaji, kana or kanji, a word or a whole sentence. See its reading, meaning, colour-coded parts and other ways to say it.',
  learn: 'Learn: a 10-step path from kana to real sentences, plus short topics on grammar, politeness, numbers and more.',
  revise: 'Revise: flashcards that come back just before you forget them (spaced repetition) for kana, kanji and your own words.',
  practice: 'Practice: quizzes and games for particles, word order, listening, conjugation, numbers, speaking and more.',
  credits: 'Credits: the open dictionaries and data this app is built on.',
  words: 'My words: every word you saved with ☆, with notes, flashcards and export to Anki.',
  kanji: 'Kanji explorer: browse kanji by level or by parts, with stroke order, readings and words that use them.',
  write: 'Writing practice: trace or write kana and kanji with your finger or mouse; each stroke is checked.',
  read: 'Reader: paste Japanese or a photo of it and tap any word for its reading and meaning.',
  stats: 'Your stats: daily activity, accuracy and the cards you find hardest.',
  print: 'Print worksheets: tracing sheets, vocab lists and kanji practice pages to print.',
  tutor: 'AI tutor: an optional chat tutor that runs entirely in your browser. Nothing is sent anywhere.',
  share: 'Shared text: Japanese sent to this app from another app.',
  help: 'User manual: every feature and how to use it.',
  play: "Navi's Quest: a two-minute game that shows how the app works.",
}

const EXAMPLES = ['taberu', 'arigatou', 'sensei', 'ko-hi-', 'sumimasen', 'kitte']

export default function App() {
  const route = useRoute()
  const t = useT()
  const [{ lang }] = useSettings()
  const routeWord = route.view === 'word' ? route.word : ''
  const [text, setText] = useState(routeWord)
  const [guide, setGuide] = useState(false)
  const history = useHistory()

  // Back/forward and shared links update the box.
  const [lastRoute, setLastRoute] = useState(routeWord)
  // Searches visited in this session, so a word opened from a sentence can go back to it.
  const [trail, setTrail] = useState<string[]>(routeWord ? [routeWord] : [])
  if (routeWord !== lastRoute) {
    setLastRoute(routeWord)
    setText(routeWord)
    if (routeWord) setTrail((t) => (t.at(-2) === routeWord ? t.slice(0, -1) : t.at(-1) === routeWord ? t : [...t.slice(-19), routeWord]))
  }
  const previous = route.view === 'word' && trail.at(-1) === routeWord ? trail.at(-2) : undefined

  const conv = useMemo(() => convert(text), [text])
  const entry = conv && !conv.incomplete ? findSample(conv.hiragana) : undefined
  useAutoSpeak(entry ? entry.kanji ?? entry.key : undefined)

  const commit = (w: string) => {
    goWord(w)
    const c = convert(w)
    if (c && !c.incomplete) history.add(w)
  }
  const pick = (w: string) => { setText(w); commit(w) }

  const tab = (on: boolean) => `flex-1 rounded-full px-3 py-1.5 text-center text-sm whitespace-nowrap transition sm:flex-none ${on ? 'bg-ink text-card' : 'text-muted hover:text-ink'}`

  return (
    <div className="mx-auto min-h-dvh max-w-5xl px-3 pb-16 sm:px-6 print:max-w-none print:px-0 print:pb-0">
      <header className="flex flex-wrap items-center gap-2 py-4 sm:gap-3 sm:py-5 print:hidden">
        <a href="#/" className="mr-auto flex items-baseline gap-2">
          <Wave text="日本語ナビ" play={route.view === 'word' && !conv} className="font-display text-2xl font-extrabold" />
          <span className="hidden text-sm text-muted md:inline">nihongo-navi</span>
        </a>
        <div className="contents sm:flex sm:items-center sm:gap-2">
          <nav className="order-last flex w-full rounded-full border border-line bg-card p-0.5 sm:order-none sm:w-auto" aria-label="Main">
            <a href={text ? `#/word/${encodeURIComponent(text)}` : '#/'} className={tab(route.view === 'word')}>{t('Look up')}</a>
            <a href="#/learn/" className={tab(route.view === 'learn')}>{t('Learn')}</a>
            <a href="#/revise" className={tab(route.view === 'revise')}>{t('Revise')}</a>
            <a href="#/practice" className={tab(route.view === 'practice')}>{t('Practice')}</a>
          </nav>
          <StreakChip />
          <button onClick={() => setGuide(true)} title="Guide: word order, colours, particles"
            className="grid h-9 w-9 place-items-center rounded-full border border-line bg-card font-bold hover:border-ink" aria-label="Open guide">?</button>
          <SettingsMenu />
        </div>
      </header>

      {INTRO[route.view] && (() => {
        const [name, ...rest] = t(INTRO[route.view]).split(': ')
        return (
          <p className="-mt-1 mb-5 max-w-3xl border-l-2 border-line pl-3 text-sm text-muted sm:-mt-2 print:hidden">
            <b className="font-bold text-ink">{name}</b> · {rest.join(': ')}
          </p>
        )
      })()}

      <Suspense fallback={<p className="py-10 text-center text-muted">Loading…</p>}>
        {route.view === 'learn' && <Learn topic={route.topic} />}
        {route.view === 'revise' && <Revise />}
        {'arg' in route && (() => {
          const View = PAGE_VIEWS[route.view]
          return <View arg={route.arg} />
        })()}
      </Suspense>
      {route.view === 'credits' && <Credits />}
      {route.view === 'practice' && <Practice tab={route.tab} />}

      {route.view === 'word' && (
        <>
          {/* Input */}
          <div className="sticky top-0 z-20 -mx-3 bg-paper/90 px-3 pt-1 pb-2 backdrop-blur sm:static sm:mx-0 sm:bg-transparent sm:px-0 sm:backdrop-blur-none">
            <SearchBar value={text} onChange={setText} onCommit={commit} />
            {previous && (
              <button type="button" onClick={() => window.history.back()}
                className="mt-2 inline-flex min-h-10 max-w-full items-center gap-1.5 rounded-full border border-line bg-card px-3 py-1 text-sm text-muted hover:border-ink hover:text-ink sm:min-h-0">
                <span aria-hidden>←</span> {t('Back to')} <b lang="ja" className="truncate font-display text-ink">{previous}</b>
              </button>
            )}
            <div className="mt-2"><History items={history.items} onPick={pick} onClear={history.clear} layout="chips" /></div>
          </div>

          {/* Output */}
          <main className="mt-3 space-y-6">
            {!conv && (
              <section className="py-10 text-center sm:py-16">
                <p className="font-display text-5xl font-extrabold sm:text-6xl"><Wave text="ようこそ" /></p>
                <p className="mt-3 text-muted">{t('Type a word in romaji, kana or kanji. It turns into Japanese as you type.')}</p>
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  {EXAMPLES.map((w) => (
                    <button key={w} onClick={() => pick(w)} className="rounded-full border border-line bg-card px-3 py-1 hover:border-ink">{w}</button>
                  ))}
                </div>
                {/* First visit: the tour game is the first thing to do. */}
                <a href="#/play" className={`mx-auto mt-6 mb-6 flex max-w-xl items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left transition hover:border-ink ${tourDone() ? 'border-line bg-card' : 'border-ink bg-card shadow-sm'}`}>
                  <span aria-hidden className="text-3xl">🧭</span>
                  <span className="flex-1">
                    <b className="block">{tourDone() ? t("Play Navi's Quest again") : t("New here? Play Navi's Quest")}</b>
                    <span className="text-sm text-muted">{t('A 2-minute game that shows you how everything works.')}</span>
                  </span>
                  <span aria-hidden className="text-xl">→</span>
                </a>
                <ColourDemo onTry={pick} />
                <div className="mt-8 flex flex-wrap justify-center gap-2 text-sm">
                  <a href="#/learn/" className="rounded-full bg-ink px-4 py-2 text-card">{t('Start the 10-step path →')}</a>
                  <a href="#/revise" className="rounded-full border border-line bg-card px-4 py-2 hover:border-ink">{t('Revise kana & kanji')}</a>
                  <a href="#/practice" className="rounded-full border border-line bg-card px-4 py-2 hover:border-ink">{t('Practice')}</a>
                </div>
                <nav aria-label="Tools" className="mx-auto mt-6 grid max-w-2xl grid-cols-2 gap-2 text-left text-sm sm:grid-cols-4">
                  {TOOLS.map(([href, jp, en]) => (
                    <a key={href} href={href} className="rounded-2xl border border-line bg-card px-3 py-2 hover:border-ink">
                      <span className="block font-display text-base text-ink">{jp}</span>
                      <span className="text-muted">{t(en)}</span>
                    </a>
                  ))}
                </nav>
              </section>
            )}

            {conv && entry && (
              <>
                <Result conv={conv} entry={entry} sample />
                <Sentences items={entry.sentences} onGuide={() => setGuide(true)} />
                <Forms entry={entry} />
              </>
            )}

            {conv && !entry && <DictView conv={conv} onGuide={() => setGuide(true)} />}
          </main>
        </>
      )}

      {/* Shown on every page and theme. */}
      <footer className="relative z-10 mt-12 border-t border-line pt-4 pb-8 text-xs leading-relaxed text-muted print:hidden">
        <p>
          <b className="text-ink">{t('Disclaimer:')}</b> {lang === 'hi' ? t('disclaimer-body') : <>日本語ナビ is a free learning aid. Readings, meanings, sentence breakdowns, other ways to say
          things and English searches are made automatically from open dictionaries and simple rules, so they can be wrong or
          sound unnatural. Check anything important with a teacher or native speaker. Speech uses your device's voice; speaking
          checks, translation and the AI tutor depend on your browser.</>}
        </p>
        <p className="mt-2">
          <a href="#/help" className="underline underline-offset-2 hover:text-ink">{t('User manual')}</a>
          {' · '}
          <a href="#/credits" className="underline underline-offset-2 hover:text-ink">{t('Credits & licences')}</a>
          {' · '}
          <a href="https://github.com/rahulragarwal/nihongo-navi" target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-ink">{t('Source on GitHub')}</a>
          {' · '}{t('No account, no tracking: your progress stays on this device.')}
        </p>
        <p className="mt-3"><MadeInIndia /></p>
      </footer>

      <Guide open={guide} onClose={() => setGuide(false)} />
      <div className="print:hidden"><Celebrations /></div>
    </div>
  )
}
