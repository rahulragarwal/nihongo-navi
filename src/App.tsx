import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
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
import { InApp } from './components/InApp'
import { Sentences } from './components/Sentences'
import { SettingsMenu } from './components/SettingsMenu'
import { Sheet } from './components/Sheet'
import { findSample, type Entry } from './data/samples'
import { useHistory } from './lib/history'
import { convert } from './lib/romaji'
import { goWord, useRoute, type Route } from './lib/route'
import { useAutoSpeak } from './lib/speech'
import { useT } from './lib/i18n'
import { tourDone } from './components/demo/tour'
import { useSettings } from './lib/settings'
import { hasActivity } from './lib/progress'
import { TodayCard } from './components/today/TodayCard'
import { SceneLayer } from './components/scene/SceneLayer'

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
  book: lazy(() => import('./components/book/Book').then((m) => ({ default: m.Book }))),
  help: lazy(() => import('./components/Manual').then((m) => ({ default: () => <m.Manual /> }))),
}

/** Tools listed in the More menu: link, Japanese, English, the view that marks it current. */
const TOOLS: [string, string, string, string][] = [
  ['#/words', '単語帳', 'My words', 'words'],
  ['#/kanji/', '漢字', 'Kanji explorer', 'kanji'],
  ['#/write/', '書く', 'Writing practice', 'write'],
  ['#/read', '読む', 'Reader', 'read'],
  ['#/stats', '記録', 'Your stats', 'stats'],
  ['#/print', '印刷', 'Print worksheets', 'print'],
  ['#/tutor', '先生', 'AI tutor', 'tutor'],
  ['#/learn/travel', '旅行', 'Travel phrases', 'travel'],
  ['#/book', '教科書', 'Textbook companion', 'book'],
]
const MORE_VIEWS = ['words', 'kanji', 'write', 'read', 'stats', 'print', 'tutor', 'help', 'credits', 'share', 'play', 'book']

/**
 * One line saying what a section is for, only on pages that have no heading and subtitle
 * of their own (Learn, Revise, Practice and most tools do).
 */
const INTRO: Record<string, string> = {
  credits: 'Credits: the open dictionaries and data this app is built on.',
  write: 'Writing practice: trace or write kana and kanji with your finger or mouse; each stroke is checked.',
  share: 'Shared text: Japanese sent to this app from another app.',
}

/** A word, a phrase, a sentence and an English request. */
const EXAMPLES = ['taberu', 'arigatou', 'namae wa nan desu ka', 'where is the station']

/** The colour legend is shown with the first result ever, then lives in the Guide. */
const LEGEND_KEY = 'nihongo-navi:seenLegend'
const seenLegend = () => { try { return !!localStorage.getItem(LEGEND_KEY) } catch { return true } }

// WebGPU is needed for the AI tutor's on-device model.
const hasGpu = typeof navigator !== 'undefined' && 'gpu' in navigator

/** Polite and plain first; honorific, humble, formal and very casual behind "More forms". */
function SplitForms({ entry }: { entry: Entry }) {
  const t = useT()
  const main = entry.forms.filter((f) => f.level === 'polite' || f.level === 'plain')
    .sort((a, b) => Number(a.level === 'plain') - Number(b.level === 'plain'))
  const rest = entry.forms.filter((f) => !main.includes(f))
  if (!main.length || !rest.length) return <Forms entry={entry} />
  return (
    <div className="space-y-2">
      <Forms entry={{ ...entry, forms: main }} />
      <details className="group rounded-2xl border border-line bg-card">
        <summary className="flex min-h-11 cursor-pointer items-center justify-between px-4 text-sm font-bold">
          {t('More forms')} <span className="font-normal text-muted">{t('honorific, humble, very casual')}</span>
        </summary>
        <div className="-mt-px"><Forms entry={{ ...entry, forms: rest }} /></div>
      </details>
    </div>
  )
}

function Notice({ route }: { route: Route }) {
  const t = useT()
  if (!route.missing) return null
  return (
    <p role="status" className="mb-4 rounded-2xl border border-line bg-card px-4 py-3 text-sm">
      <b>{t("That page doesn't exist")}</b> ({route.missing.replace(/^#/, '')}). {route.view === 'learn' ? t("Here are all the lessons.") : t("Here's the home page.")}
    </p>
  )
}

export default function App() {
  const route = useRoute()
  const t = useT()
  const [{ lang }] = useSettings()
  const routeWord = route.view === 'word' ? route.word : ''
  const [text, setText] = useState(routeWord)
  const [guide, setGuide] = useState(false)
  const [more, setMore] = useState(false)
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

  // Results follow the box only after Enter, a pick, or a 1 s pause in typing, so half-typed
  // words don't flash "No dictionary entry" while the user is still typing.
  const [settled, setSettled] = useState(text)
  if (text === routeWord && settled !== text) setSettled(text)
  useEffect(() => {
    if (text === settled) return
    const id = setTimeout(() => setSettled(text), 1000)
    return () => clearTimeout(id)
  }, [text, settled])
  const shown = text === routeWord || !text.trim() ? text : settled

  const conv = useMemo(() => convert(shown), [shown])
  const entry = conv && !conv.incomplete ? findSample(conv.hiragana) : undefined
  useAutoSpeak(entry ? entry.kanji ?? entry.key : undefined)

  // The first result ever also shows how to read the colours.
  const [legendFor, setLegendFor] = useState<string | null>(() => (seenLegend() ? null : ''))
  if (legendFor === '' && conv && !conv.incomplete && shown === routeWord && routeWord) setLegendFor(routeWord)
  useEffect(() => { if (legendFor) try { localStorage.setItem(LEGEND_KEY, '1') } catch { /* private mode */ } }, [legendFor])

  // The Help page's "How to read colours" link opens the guide.
  useEffect(() => {
    const open = () => setGuide(true)
    window.addEventListener('nn-open-guide', open)
    return () => window.removeEventListener('nn-open-guide', open)
  }, [])

  const commit = (w: string) => {
    setSettled(w)
    goWord(w)
    const c = convert(w)
    if (c && !c.incomplete) history.add(w)
  }
  const pick = (w: string) => { setText(w); commit(w) }
  const focusSearch = () => {
    const el = document.getElementById('nn-search')
    el?.scrollIntoView({ block: 'center' })
    el?.focus()
  }

  const home = route.view === 'word' && !conv
  const tab = (on: boolean) => `flex min-h-11 flex-1 items-center justify-center rounded-full px-2 py-1 text-center text-sm whitespace-nowrap transition sm:min-h-8 sm:flex-none sm:px-3 ${on ? 'bg-ink text-card' : 'text-muted hover:text-ink'}`
  const current = (on: boolean) => (on ? ('page' as const) : undefined)
  const inMore = MORE_VIEWS.includes(route.view) || (route.view === 'learn' && route.topic.startsWith('travel'))
  const footLink = 'inline-flex min-h-11 items-center underline underline-offset-2 hover:text-ink sm:min-h-0'

  return (
    <div className="mx-auto min-h-dvh max-w-5xl px-3 pb-16 sm:px-6 print:max-w-none print:px-0 print:pb-0">
      <a href="#main" onClick={(e) => { e.preventDefault(); const m = document.getElementById('main'); m?.focus(); m?.scrollIntoView() }}
        className="sr-only z-50 rounded-full bg-ink px-4 py-2 text-card focus:not-sr-only focus:fixed focus:top-2 focus:left-2">{t('Skip to content')}</a>
      {/* Animated scenery themes draw behind the page; nothing for the other themes. */}
      <SceneLayer />
      <header className="flex flex-wrap items-center gap-2 py-3 [[data-size=xl]_&]:gap-1.5 sm:gap-3 sm:py-5 print:hidden">
        <a href="#/" className="mr-auto flex min-w-0 items-baseline gap-2" aria-label={`日本語ナビ nihongo-navi: ${t('日本語ナビ home')}`}>
          <Wave text="日本語ナビ" play={home} className="font-display text-2xl font-extrabold whitespace-nowrap [[data-size=xl]_&]:text-xl" />
          <span className="hidden text-sm text-muted md:inline">nihongo-navi</span>
        </a>
        <div className="contents sm:flex sm:items-center sm:gap-2">
          <nav className="order-last flex w-full flex-wrap gap-0.5 rounded-3xl border border-line bg-card p-0.5 sm:order-none sm:w-auto sm:flex-nowrap sm:rounded-full" aria-label={t('Main')}>
            <a href={route.view === 'word' ? '#/' : text ? `#/word/${encodeURIComponent(text)}` : '#/'} aria-current={current(route.view === 'word')}
              onClick={() => { if (route.view === 'word') { setText(''); setSettled('') } }}
              className={tab(route.view === 'word')}>{t('Look up')}</a>
            <a href="#/learn/" aria-current={current(route.view === 'learn' && !inMore)} className={tab(route.view === 'learn' && !inMore)}>{t('Learn')}</a>
            <a href="#/revise" aria-current={current(route.view === 'revise')} className={tab(route.view === 'revise')}>{t('Flashcards')}</a>
            <a href="#/practice" aria-current={current(route.view === 'practice')} className={tab(route.view === 'practice')}>{t('Quizzes')}</a>
            <button type="button" onClick={() => setMore(true)} aria-haspopup="dialog" aria-expanded={more}
              className={tab(inMore)}>{t('More')}<span aria-hidden className="ml-1 text-xs">▾</span></button>
          </nav>
          {/* Shrinks before the buttons wrap with extra-large text. */}
          <div className="flex min-w-0 shrink [[data-size=xl]_&]:max-w-[5.5rem] [[data-size=xl]_&]:overflow-hidden"><StreakChip /></div>
          <a href="#/help" aria-label={t('Help')} title={t('Help')} aria-current={current(route.view === 'help')}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line bg-card font-bold hover:border-ink sm:h-9 sm:w-9">?</a>
          <SettingsMenu />
        </div>
      </header>

      <Sheet open={more} onClose={() => setMore(false)} title={t('More')} closeLabel={t('Close')}>
        <ul className="mt-3 grid grid-cols-2 gap-2 text-sm">
          {TOOLS.map(([href, jp, en, view]) => {
            const noGpu = view === 'tutor' && !hasGpu
            return (
              <li key={href}>
                <a href={href} onClick={() => setMore(false)}
                  className="flex min-h-14 flex-col justify-center rounded-2xl border border-line bg-card px-3 py-2 hover:border-ink">
                  <span lang="ja" className="font-display text-base text-ink">{jp}</span>
                  <span className="text-muted">{t(en)}</span>
                  {noGpu && <span className="text-xs text-muted">{t('desktop Chrome/Edge only')}</span>}
                </a>
              </li>
            )
          })}
        </ul>
        <ul className="mt-3 space-y-1 border-t border-line pt-3 text-sm">
          <li><a href="#/help" onClick={() => setMore(false)} className="flex min-h-11 items-center rounded-xl px-3 hover:bg-faint">{t('Help: user manual')}</a></li>
          <li><button type="button" onClick={() => { setMore(false); setGuide(true) }} className="flex min-h-11 w-full items-center rounded-xl px-3 text-left hover:bg-faint">{t('How to read colours')}</button></li>
          <li><button type="button" onClick={() => { setMore(false); setTimeout(() => window.dispatchEvent(new Event('nn-open-settings')), 0) }} className="flex min-h-11 w-full items-center rounded-xl px-3 text-left hover:bg-faint">{t('Settings')}</button></li>
        </ul>
      </Sheet>

      <main id="main" tabIndex={-1} className="outline-none">
        <Notice route={route} />

        {INTRO[route.view] && (() => {
          const [name, ...rest] = t(INTRO[route.view]).split(': ')
          return (
            <p className="-mt-1 mb-5 max-w-3xl border-l-2 border-line pl-3 text-sm text-muted sm:-mt-2 print:hidden">
              <b className="font-bold text-ink">{name}</b> · {rest.join(': ')}
            </p>
          )
        })()}

        <Suspense fallback={<p className="py-10 text-center text-muted">{t('Loading…')}</p>}>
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
            <h1 className="sr-only">{t('Look up Japanese words and sentences')}</h1>
            {/* Only the box sticks on phones; history and "Back to" scroll away. */}
            <div className="sticky top-0 z-20 -mx-3 bg-paper/90 px-3 pt-1 pb-2 backdrop-blur sm:static sm:mx-0 sm:bg-transparent sm:px-0 sm:pb-0 sm:backdrop-blur-none">
              <SearchBar value={text} onChange={setText} onCommit={commit} />
            </div>
            {previous && (
              <button type="button" onClick={() => window.history.back()}
                className="mt-1 inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-full border border-line bg-card px-3 py-1 text-sm text-muted hover:border-ink hover:text-ink sm:mt-2 sm:min-h-0">
                <span aria-hidden>←</span> {t('Back to')} <b lang="ja" className="truncate font-display text-ink">{previous}</b>
              </button>
            )}
            <div className="mt-2"><History items={history.items} onPick={pick} onClear={history.clear} layout="chips" /></div>

            {/* Output */}
            <div className="mt-3 space-y-6">
              {conv && <InApp query={shown} />}
              {!conv && (
                <section className="pt-2 pb-6">
                  {/* Returning learners: what to do today comes first. */}
                  {hasActivity() && <div className="mx-auto mb-5 max-w-2xl"><TodayCard /></div>}
                  <div className="mx-auto grid max-w-2xl gap-2 sm:grid-cols-2">
                    <a href={tourDone() || hasActivity() ? '#/learn/' : '#/play'}
                      className="flex min-h-16 items-center gap-3 rounded-2xl border-2 border-ink bg-card px-4 py-3 text-left shadow-sm transition hover:bg-faint">
                      <span aria-hidden className="text-2xl">🧭</span>
                      <span className="flex-1">
                        <b className="block">{hasActivity() ? t('Continue learning') : t("I'm new: start here")}</b>
                        <span className="text-sm text-muted">{tourDone() || hasActivity() ? t('The 10-step path from kana to real sentences.') : t('A 2-minute game that shows you how everything works.')}</span>
                      </span>
                      <span aria-hidden className="text-xl">→</span>
                    </a>
                    <button type="button" onClick={focusSearch}
                      className="flex min-h-16 items-center gap-3 rounded-2xl border border-line bg-card px-4 py-3 text-left transition hover:border-ink">
                      <span aria-hidden className="font-display text-2xl text-muted">あ</span>
                      <span className="flex-1">
                        <b className="block">{t('Look something up')}</b>
                        <span className="text-sm text-muted">{t('A word or sentence in romaji, kana, kanji or English.')}</span>
                      </span>
                    </button>
                  </div>
                  <div className="mx-auto mt-5 flex max-w-2xl flex-wrap items-center justify-center gap-2 text-sm">
                    <span className="text-muted">{t('Try:')}</span>
                    {EXAMPLES.map((w) => (
                      <button key={w} type="button" onClick={() => pick(w)} className="min-h-11 rounded-full border border-line bg-card px-3 py-1 hover:border-ink sm:min-h-9">{w}</button>
                    ))}
                  </div>
                  {!tourDone() && hasActivity() && (
                    <p className="mt-4 text-center text-sm"><a href="#/play" className="inline-flex min-h-11 items-center text-muted underline underline-offset-4 hover:text-ink sm:min-h-0">{t("Play Navi's Quest: a 2-minute tour")}</a></p>
                  )}
                </section>
              )}

              {conv && entry && (
                <>
                  <Result conv={conv} entry={entry} sample />
                  <Sentences items={entry.sentences} onGuide={() => setGuide(true)} />
                  <SplitForms entry={entry} />
                </>
              )}

              {conv && !entry && <DictView conv={conv} onGuide={() => setGuide(true)} />}

              {conv && legendFor && legendFor === shown && (
                <div className="relative">
                  <ColourDemo onTry={pick} />
                  <button type="button" onClick={() => setLegendFor(null)}
                    className="absolute top-9 right-2 min-h-11 rounded-full px-3 text-sm text-muted hover:text-ink sm:min-h-8">{t('Got it')}</button>
                </div>
              )}
            </div>
          </>
        )}
      </main>

      {/* Shown on every page and theme. */}
      <footer className="relative z-10 mt-12 border-t border-line pt-4 pb-8 text-xs leading-relaxed text-muted print:hidden">
        <details>
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1 sm:min-h-0 [&::-webkit-details-marker]:hidden">
            <span><b className="text-ink">{t('Disclaimer:')}</b> {t('a free learning aid; results are made automatically and can be wrong.')}</span>
            <span className="ml-1 underline underline-offset-2">{t('More')}</span>
          </summary>
          <p className="mt-1">
            {lang === 'hi' ? t('disclaimer-body') : <>日本語ナビ is a free learning aid. Readings, meanings, sentence breakdowns, other ways to say
            things and English searches are made automatically from open dictionaries and simple rules, so they can be wrong or
            sound unnatural. Check anything important with a teacher or native speaker. Speech uses your device's voice; speaking
            checks, translation and the AI tutor depend on your browser.</>}
          </p>
        </details>
        <p className="mt-2 flex flex-wrap items-center gap-x-3">
          <a href="#/help" className={footLink}>{t('User manual')}</a>
          <a href="#/credits" className={footLink}>{t('Credits & licences')}</a>
          <span>{t('No account, no tracking: your progress stays on this device.')}</span>
          <span>{t('Decorative themes load their display fonts from Google Fonts.')}</span>
        </p>
        <p className="mt-3"><MadeInIndia /></p>
      </footer>

      <Guide open={guide} onClose={() => setGuide(false)} />
      <div className="print:hidden"><Celebrations /></div>
    </div>
  )
}
