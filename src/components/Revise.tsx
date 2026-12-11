import { useEffect, useMemo, useState } from 'react'
import { KANA_BASIC, KANA_COMBO, KANA_VOICED, kanaOf } from '../data/learn'
import { KANJI, KANJI_TIPS, type Kanji } from '../data/kanji'
import { exportRows, type ExportRow } from '../lib/anki'
import { KANJI_LEVELS, levelLabel, loadKanjiChars, loadKanjiLevel, type KanjiLevel } from '../lib/kanjiDeck'
import { cardId, useMyWords, type MyWord } from '../lib/mywords'
import { useNotes } from '../lib/notes'
import { recordActivity } from '../lib/progress'
import { play } from '../lib/sfx'
import { answer, counts, getNewPerDay, leeches, preview, queue, setNewPerDay, statusOf, type Grade } from '../lib/srs'
import { Ruby } from './practice/ui'
import { ProgressPanel } from './ProgressPanel'
import { RevisionList } from './RevisionList'
import { Speak } from './Speak'
import { StrokeOrder } from './StrokeOrder'

type Deck = 'hiragana' | 'katakana' | 'kanji' | 'words' | 'leeches'
type View = 'review' | 'list' | 'study'
type Card = { id: string; front: string; answer: string; say: string; kanji?: Kanji; word?: MyWord; reading?: string; tags: string[] }

const DECKS: [Deck, string][] = [['hiragana', 'ひらがな'], ['katakana', 'カタカナ'], ['kanji', '漢字 Kanji'], ['words', '単語 My words']]

function kanaCards(deck: 'hiragana' | 'katakana'): Card[] {
  const rows = [...KANA_BASIC, ...KANA_VOICED, ...KANA_COMBO]
  return rows.flat().filter((r) => r && r !== 'di' && r !== 'du').map((r) => ({
    id: `${deck[0]}:${r}`, front: kanaOf(r, deck === 'katakana'), answer: r === 'nn' ? 'n' : r === 'wo' ? 'o (wo)' : r, say: kanaOf(r, deck === 'katakana'),
    tags: ['nihongo-navi', deck],
  }))
}

const kanjiCards = (ks: Kanji[], level = ''): Card[] => ks.map((k) => ({
  id: 'kj:' + k.k, front: k.k, answer: k.meaning, say: k.words[0]?.r ?? k.k, kanji: k,
  reading: [k.on, k.kun].filter(Boolean).join(' / '), tags: ['nihongo-navi', 'kanji', level || (k.jlpt ? `n${k.jlpt}` : '')].filter(Boolean),
}))

const wordCards = (ws: MyWord[]): Card[] => ws.map((w) => ({
  id: cardId(w.jp), front: w.jp, answer: w.en, say: w.reading || w.jp, word: w, reading: w.reading, tags: ['nihongo-navi', 'my-words', ...(w.tags ?? [])],
}))

function shuffle<T>(a: T[]): T[] { return a.map((x) => [Math.random(), x] as const).sort((p, q) => p[0] - q[0]).map((p) => p[1]) }

const days = (n: number) => (n === 0 ? '<1d' : n < 30 ? `${n}d` : n < 365 ? `${Math.round(n / 30)}mo` : `${Math.round(n / 365)}y`)

/** Deck chosen through the URL: #/revise/words, #/revise/leeches, #/revise/kanji-n3 … */
function deckFromHash(): { deck?: Deck; level?: KanjiLevel } {
  const m = window.location.hash.match(/^#\/revise\/([\w-]+)/)
  if (!m) return {}
  const [d, l] = m[1].split('-') as [Deck, KanjiLevel | undefined]
  if (!DECKS.some(([x]) => x === d) && d !== 'leeches') return {}
  return { deck: d, level: l && KANJI_LEVELS.includes(l) ? l : undefined }
}

export function KanjiCard({ k }: { k: Kanji }) {
  const notes = useNotes()
  const mine = notes.stories[k.k]
  const story = mine || k.story
  return (
    <div className="rounded-2xl border border-line bg-card p-4">
      <div className="flex flex-wrap items-start gap-4">
        <a href={`#/kanji/${encodeURIComponent(k.k)}`} lang="ja" className="font-display text-6xl leading-none font-extrabold hover:underline" title="Open in the kanji explorer">{k.k}</a>
        <div className="min-w-0 flex-1">
          <p className="text-lg font-bold">{k.meaning}</p>
          <p className="text-xs text-muted">{k.strokes} strokes{k.jlpt ? ` · JLPT N${k.jlpt}` : ''}{k.kind ? ` · ${k.kind === 'picture' ? 'picture' : 'built from parts'}` : ''}</p>
          <p lang="ja" className="mt-1 text-sm">{k.on && <><span className="text-muted">on</span> {k.on}</>}{k.kun && <> · <span className="text-muted">kun</span> {k.kun}</>}</p>
        </div>
        {k.paths?.length ? <StrokeOrder key={k.k} paths={k.paths} size={110} /> : null}
      </div>
      {k.parts && k.parts.length > 0 && (
        <p className="mt-3 flex flex-wrap items-center gap-1.5 text-sm">
          {k.parts.map((p, i) => (
            <span key={i} className="flex items-center gap-1.5">
              {i > 0 && <span className="text-muted">+</span>}
              <span className="rounded-lg border border-line px-2 py-0.5"><b lang="ja" className="font-display text-lg">{p.k}</b> <span className="text-muted">{p.m}</span></span>
            </span>
          ))}
          <span className="text-muted">=</span><b lang="ja" className="font-display text-lg">{k.k}</b>
        </p>
      )}
      {story && <p className="mt-3 rounded-xl bg-faint px-3 py-2 text-sm">💡 {mine && <span className="text-xs font-bold text-muted">Your story: </span>}{story}</p>}
      <ul className="mt-3 space-y-1 text-sm">
        {k.words.map((w) => (
          <li key={w.w} className="flex items-center gap-2">
            <a href={`#/word/${encodeURIComponent(w.w)}`} lang="ja" className="font-display text-base font-bold hover:underline">{w.w}</a><span lang="ja" className="text-muted">{w.r}</span><span className="min-w-0 truncate">{w.en}</span>
            <span className="ml-auto"><Speak text={w.r} size="sm" slow={false} /></span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs"><a href={`#/kanji/${encodeURIComponent(k.k)}`} className="text-muted underline hover:text-ink">{mine ? 'Edit your story' : 'Write your own story'} · more words →</a></p>
    </div>
  )
}

function WordCard({ w }: { w: MyWord }) {
  return (
    <div className="rounded-2xl border border-line bg-card p-4 text-center">
      <p lang="ja" className="font-display text-3xl font-bold"><Ruby jp={w.jp} reading={w.reading !== w.jp ? w.reading : undefined} /></p>
      <p className="mt-2 flex items-center justify-center gap-2 text-lg"><b>{w.en}</b><Speak text={w.reading || w.jp} size="sm" slow={false} /></p>
      {w.note && <p className="mt-2 rounded-xl bg-faint px-3 py-2 text-left text-sm">📝 {w.note}</p>}
      <a href={`#/word/${encodeURIComponent(w.jp)}`} className="mt-2 inline-block text-xs text-muted underline hover:text-ink">Look it up →</a>
    </div>
  )
}

/** One review session over today's queue; falls back to free practice when nothing is due. */
function Session({ cards, onChange, drill = false }: { cards: Card[]; onChange: () => void; drill?: boolean }) {
  const ids = useMemo(() => cards.map((c) => c.id), [cards])
  const byId = useMemo(() => new Map(cards.map((c) => [c.id, c])), [cards])
  const [style, setStyle] = useState<'choice' | 'flip'>('choice')
  // A drill (leeches) goes through every card, whether due or not.
  const fresh = () => { if (drill) return shuffle(ids); const x = queue(ids); return [...x.due, ...x.fresh] }
  const [q, setQ] = useState(fresh)
  const [extra, setExtra] = useState(false)
  const [chosen, setChosen] = useState<string | null>(null)
  const [flipped, setFlipped] = useState(false)
  const [done, setDone] = useState(0)

  // A new deck resets the session (render-time reset instead of an effect).
  const [deckKey, setDeckKey] = useState(ids.join())
  if (deckKey !== ids.join()) { setDeckKey(ids.join()); setQ(fresh()); setExtra(false); setChosen(null); setFlipped(false) }

  const current = q.length ? byId.get(q[0]) : undefined
  const options = useMemo(() => {
    if (!current) return []
    const others = [...new Set(cards.filter((c) => c.answer !== current.answer).map((c) => c.answer))]
    return shuffle([current.answer, ...shuffle(others).slice(0, 3)])
  }, [current, cards])

  const choose = (o: string) => {
    if (chosen !== null || !current) return
    setChosen(o)
    play(o === current.answer ? 'correct' : 'wrong')
  }

  const grade = (g: Grade) => {
    if (!current) return
    if (extra) recordActivity('practice')
    else answer(current.id, g)
    if (style === 'flip') play(g === 'again' ? 'wrong' : 'correct')
    // "Again" puts the card back a few places later in today's session.
    const rest = q.slice(1)
    if (g === 'again') rest.splice(Math.min(3, rest.length), 0, current.id)
    if (!rest.length) window.setTimeout(() => play('level'), 300)
    setQ(rest); setChosen(null); setFlipped(false); setDone(done + 1); onChange()
  }

  if (!current) {
    return (
      <div className="rounded-2xl border border-line bg-card p-6 text-center">
        <p className="text-4xl">🎉</p>
        <p className="mt-2 text-lg font-bold">{drill ? 'Drill finished' : 'All done for today'}</p>
        <p className="mt-1 text-sm text-muted">{done ? `${done} reviews this session. ` : ''}{drill ? 'Tricky cards come back sooner, so they will stick.' : 'New cards and due reviews will be waiting tomorrow.'}</p>
        <button onClick={() => { setQ(shuffle(ids).slice(0, 20)); setExtra(true) }} className="mt-4 rounded-full border border-line px-4 py-2 text-sm hover:border-ink">Extra practice (doesn't change your schedule)</button>
      </div>
    )
  }

  const revealed = style === 'choice' ? chosen !== null : flipped
  const long = [...current.front].length
  return (
    <div className="rounded-2xl border border-line bg-card p-5 text-center">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
        <span>{extra ? 'Extra practice' : `${q.length} left${drill ? '' : ' today'}`}</span>
        <div className="flex rounded-full border border-line p-0.5">
          {(['choice', 'flip'] as const).map((s) => (
            <button key={s} onClick={() => { setStyle(s); setChosen(null); setFlipped(false) }} className={`min-h-11 rounded-full px-2.5 py-0.5 sm:min-h-0 ${style === s ? 'bg-ink text-card' : 'hover:text-ink'}`}>{s === 'choice' ? 'Choices' : 'Flip card'}</button>
          ))}
        </div>
      </div>
      <p lang="ja" className={`my-5 font-display font-extrabold break-words ${long <= 2 ? 'text-7xl sm:text-8xl' : long <= 5 ? 'text-5xl sm:text-6xl' : 'text-3xl sm:text-4xl'}`}>{current.front}</p>

      {style === 'choice' && (
        <div className="grid grid-cols-2 gap-2">
          {options.map((o) => {
            const st = chosen === null ? '' : o === current.answer ? 'border-r-action bg-r-action/10 text-r-action' : o === chosen ? 'border-r-particle bg-r-particle/10 text-r-particle' : 'opacity-50'
            return <button key={o} onClick={() => choose(o)} className={`min-h-11 rounded-xl border border-line px-3 py-3 text-base sm:text-lg ${st} ${chosen === null ? 'hover:border-ink' : ''}`}>{o}</button>
          })}
        </div>
      )}
      {style === 'flip' && !flipped && (
        <button onClick={() => { setFlipped(true); play('flip') }} className="min-h-11 w-full rounded-full bg-ink py-2.5 text-card">Show answer</button>
      )}

      {revealed && (
        <div className="mt-4 text-left">
          {current.kanji ? <KanjiCard k={current.kanji} /> : current.word ? <WordCard w={current.word} /> : (
            <p className="flex items-center justify-center gap-2 text-lg"><b>{current.answer}</b><Speak text={current.say} size="sm" slow={false} /></p>
          )}
          {style === 'choice' ? (
            <button onClick={() => grade(chosen === current.answer ? 'good' : 'again')} autoFocus className="mt-3 min-h-11 w-full rounded-full bg-ink py-2.5 text-card">Next →</button>
          ) : (
            <div className="mt-3 grid grid-cols-4 gap-1.5 text-sm">
              {(['again', 'hard', 'good', 'easy'] as Grade[]).map((g) => (
                <button key={g} onClick={() => grade(g)}
                  className={`min-h-11 rounded-xl border py-2 ${g === 'good' ? 'border-ink bg-ink text-card' : 'border-line hover:border-ink'}`}>
                  <span className="block font-bold capitalize">{g}</span>
                  {!extra && <span className="text-xs opacity-70">{days(preview(current.id, g))}</span>}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/** Cards for the leech drill: whatever deck each forgotten card came from. */
function useLeechCards(on: boolean, words: MyWord[]): Card[] {
  const [kanji, setKanji] = useState<Kanji[]>([])
  const ids = on ? leeches() : []
  const kanjiKey = ids.filter((id) => id.startsWith('kj:')).join()
  useEffect(() => {
    if (!kanjiKey) return
    let live = true
    loadKanjiChars(kanjiKey.split(',').map((id) => id.slice(3))).then((k) => live && setKanji(k))
    return () => { live = false }
  }, [kanjiKey])
  return useMemo(() => {
    if (!on) return []
    const pool = new Map([...kanaCards('hiragana'), ...kanaCards('katakana'), ...kanjiCards(kanji), ...wordCards(words)].map((c) => [c.id, c]))
    return leeches().map((id) => pool.get(id)).filter((c): c is Card => !!c)
  }, [on, kanji, words])
}

export function Revise() {
  const [init] = useState(deckFromHash)
  const [deck, setDeck] = useState<Deck>(init.deck ?? 'hiragana')
  const [view, setView] = useState<View>('review')
  const [level, setLevel] = useState<KanjiLevel>(init.level ?? 'starter')
  const [kanji, setKanji] = useState<Kanji[]>(KANJI)
  const [loaded, setLoaded] = useState<KanjiLevel | null>(null)
  const loading = loaded !== level
  const words = useMyWords()
  const [, bump] = useState(0)

  useEffect(() => {
    let live = true
    loadKanjiLevel(level).then((k) => { if (live) { setKanji(k); setLoaded(level) } })
    return () => { live = false }
  }, [level])

  const leechCards = useLeechCards(deck === 'leeches', words)
  const cards = useMemo(() => (
    deck === 'kanji' ? kanjiCards(kanji, level === 'starter' ? 'starter' : level)
      : deck === 'words' ? wordCards(words)
        : deck === 'leeches' ? leechCards
          : kanaCards(deck)
  ), [deck, kanji, level, words, leechCards])
  const ids = cards.map((c) => c.id)
  const q = queue(ids)
  const c = counts(ids)
  const seg = (on: boolean) => `min-h-11 rounded-full px-3 py-1 text-sm whitespace-nowrap sm:min-h-0 ${on ? 'bg-ink text-card' : 'text-muted hover:text-ink'}`

  const pickDeck = (d: Deck) => {
    setDeck(d)
    if (d !== 'kanji' && view === 'study') setView('review')
    window.history.replaceState(null, '', `#/revise/${d}${d === 'kanji' ? `-${level}` : ''}`)
  }
  const pickLevel = (l: KanjiLevel) => { setLevel(l); window.history.replaceState(null, '', `#/revise/kanji-${l}`) }

  const deckName = deck === 'kanji' ? `kanji-${level}` : deck === 'words' ? 'my-words' : deck
  const exportDeck = (format: 'anki' | 'csv') => {
    const rows: ExportRow[] = cards.map((x) => ({ front: x.front, back: x.answer, reading: x.reading ?? '', tags: x.tags }))
    exportRows(deckName, rows, format)
  }

  return (
    <div className={`mx-auto ${view === 'review' ? 'max-w-2xl' : 'max-w-4xl'}`}>
      <h1 className="text-2xl font-bold print:hidden">Revise</h1>
      <div className="mt-3 print:hidden"><ProgressPanel /></div>

      <div className="mt-4 flex flex-wrap items-center gap-2 print:hidden">
        <div className="flex flex-wrap rounded-2xl border border-line bg-card p-0.5 sm:rounded-full">
          {DECKS.map(([d, label]) => (
            <button key={d} onClick={() => pickDeck(d)} className={seg(deck === d)}>{label}</button>
          ))}
          {deck === 'leeches' && <button className={seg(true)}>Leeches</button>}
        </div>
        {deck === 'kanji' && (
          <div className="flex flex-wrap rounded-2xl border border-line bg-card p-0.5 sm:rounded-full">
            {KANJI_LEVELS.map((l) => (
              <button key={l} onClick={() => pickLevel(l)} className={seg(level === l)}>{levelLabel(l)}</button>
            ))}
          </div>
        )}
        <div className="flex flex-wrap rounded-2xl border border-line bg-card p-0.5 sm:rounded-full">
          <button onClick={() => setView('review')} className={seg(view === 'review')}>Review {q.due.length + q.fresh.length > 0 && deck !== 'leeches' && <b>· {q.due.length + q.fresh.length}</b>}</button>
          <button onClick={() => setView('list')} className={seg(view === 'list')}>List</button>
          {deck === 'kanji' && <button onClick={() => setView('study')} className={seg(view === 'study')}>How to remember</button>}
        </div>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted print:hidden">
        <span>
          {cards.length} cards · <span className="text-r-action">{c.known} known</span> · <span className="text-r-particle">{c.practise} practising</span> · {c.new} new
          {deck !== 'leeches' && <>{' · '}due today {q.due.length}, new today {q.fresh.length}</>}
        </span>
        <label className="whitespace-nowrap">new per day
          <select defaultValue={getNewPerDay()} onChange={(e) => { setNewPerDay(Number(e.target.value)); bump((n) => n + 1) }} className="ml-1 rounded border border-line bg-card px-1">
            {[5, 10, 20, 30, 50].map((n) => <option key={n}>{n}</option>)}
          </select>
        </label>
        {cards.length > 0 && (
          <span className="ml-auto flex items-center gap-1 whitespace-nowrap">
            Export
            <button onClick={() => exportDeck('anki')} title="Tab-separated text for Anki: File → Import" className="rounded-full border border-line bg-card px-2.5 py-0.5 hover:border-ink">Anki</button>
            <button onClick={() => exportDeck('csv')} className="rounded-full border border-line bg-card px-2.5 py-0.5 hover:border-ink">CSV</button>
          </span>
        )}
      </div>

      {deck === 'kanji' && level !== 'starter' && kanji.length === 0 && (
        <p className="mt-4 rounded-2xl border border-dashed border-line p-4 text-sm text-muted">{loading ? 'Loading kanji…' : 'JLPT kanji data isn\'t available yet. The Starter set works meanwhile.'}</p>
      )}
      {deck === 'words' && words.length === 0 && (
        <p className="mt-4 rounded-2xl border border-dashed border-line p-4 text-sm text-muted">
          No saved words yet. Look a word up and tap ☆ to save it, then come back here to revise. <a href="#/words" className="underline">My words →</a>
        </p>
      )}
      {deck === 'leeches' && cards.length === 0 && (
        <p className="mt-4 rounded-2xl border border-dashed border-line p-4 text-sm text-muted">No leeches: no card has been forgotten 4 or more times. Nice!</p>
      )}

      {view === 'review' && cards.length > 0 && <div className="mt-4"><Session cards={cards} drill={deck === 'leeches'} onChange={() => bump((n) => n + 1)} /></div>}

      {view === 'list' && (deck === 'kanji' || deck === 'hiragana' || deck === 'katakana') && (
        <div className="mt-5"><RevisionList deck={deck} kanji={kanji} status={statusOf} renderCard={(k) => <KanjiCard k={k} />} /></div>
      )}
      {view === 'list' && (deck === 'words' || deck === 'leeches') && (
        <ul className="mt-5 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card">
          {cards.map((x) => (
            <li key={x.id} className="flex items-center gap-3 px-4 py-2">
              <span lang="ja" className="font-display text-2xl font-bold">{x.front}</span>
              <span className="min-w-0 flex-1"><span lang="ja" className="block text-sm text-muted">{x.reading}</span><span className="block truncate">{x.answer}</span></span>
              <span className="text-xs text-muted">{statusOf(x.id)}</span>
            </li>
          ))}
        </ul>
      )}

      {view === 'study' && (
        <div className="mt-5">
          <div className="rounded-2xl border border-line bg-card p-4">
            <p className="font-bold">How to remember kanji</p>
            <ol className="mt-2 space-y-2 text-sm">
              {KANJI_TIPS.map((t, i) => <li key={t.title} className="flex gap-2"><b className="shrink-0">{i + 1}.</b><span><b>{t.title}.</b> <span className="text-muted">{t.body}</span></span></li>)}
            </ol>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">{kanji.slice(0, 120).map((k) => <KanjiCard key={k.k} k={k} />)}</div>
          {kanji.length > 120 && <p className="mt-3 text-sm text-muted">Showing the 120 most frequent. Browse them all in the <a href="#/kanji/" className="underline">kanji explorer</a>.</p>}
        </div>
      )}
    </div>
  )
}
