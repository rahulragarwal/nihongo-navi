import { useEffect, useMemo, useState } from 'react'
import { KANA_BASIC, KANA_COMBO, KANA_VOICED, kanaOf } from '../data/learn'
import { KANJI, KANJI_TIPS, type Kanji } from '../data/kanji'
import { loadKanjiLevel, type KanjiLevel } from '../lib/kanjiDeck'
import { recordActivity } from '../lib/progress'
import { answer, counts, getNewPerDay, preview, queue, setNewPerDay, statusOf, type Grade } from '../lib/srs'
import { ProgressPanel } from './ProgressPanel'
import { RevisionList } from './RevisionList'
import { Speak } from './Speak'
import { StrokeOrder } from './StrokeOrder'

type Deck = 'hiragana' | 'katakana' | 'kanji'
type View = 'review' | 'list' | 'study'
type Card = { id: string; front: string; answer: string; say: string; kanji?: Kanji }

function kanaCards(deck: 'hiragana' | 'katakana'): Card[] {
  const rows = [...KANA_BASIC, ...KANA_VOICED, ...KANA_COMBO]
  return rows.flat().filter((r) => r && r !== 'di' && r !== 'du').map((r) => ({
    id: `${deck[0]}:${r}`, front: kanaOf(r, deck === 'katakana'), answer: r === 'nn' ? 'n' : r === 'wo' ? 'o (wo)' : r, say: kanaOf(r, deck === 'katakana'),
  }))
}

const kanjiCards = (ks: Kanji[]): Card[] => ks.map((k) => ({ id: 'kj:' + k.k, front: k.k, answer: k.meaning, say: k.words[0]?.r ?? k.k, kanji: k }))

function shuffle<T>(a: T[]): T[] { return a.map((x) => [Math.random(), x] as const).sort((p, q) => p[0] - q[0]).map((p) => p[1]) }

const days = (n: number) => (n === 0 ? '<1d' : n < 30 ? `${n}d` : n < 365 ? `${Math.round(n / 30)}mo` : `${Math.round(n / 365)}y`)

export function KanjiCard({ k }: { k: Kanji }) {
  return (
    <div className="rounded-2xl border border-line bg-card p-4">
      <div className="flex flex-wrap items-start gap-4">
        <p lang="ja" className="font-display text-6xl leading-none font-extrabold">{k.k}</p>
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
      {k.story && <p className="mt-3 rounded-xl bg-faint px-3 py-2 text-sm">💡 {k.story}</p>}
      <ul className="mt-3 space-y-1 text-sm">
        {k.words.map((w) => (
          <li key={w.w} className="flex items-center gap-2">
            <b lang="ja" className="font-display text-base">{w.w}</b><span lang="ja" className="text-muted">{w.r}</span><span className="min-w-0 truncate">{w.en}</span>
            <span className="ml-auto"><Speak text={w.r} size="sm" slow={false} /></span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** One review session over today's queue; falls back to free practice when nothing is due. */
function Session({ cards, onChange }: { cards: Card[]; onChange: () => void }) {
  const ids = useMemo(() => cards.map((c) => c.id), [cards])
  const byId = useMemo(() => new Map(cards.map((c) => [c.id, c])), [cards])
  const [style, setStyle] = useState<'choice' | 'flip'>('choice')
  const [q, setQ] = useState(() => { const x = queue(ids); return [...x.due, ...x.fresh] })
  const [extra, setExtra] = useState(false)
  const [chosen, setChosen] = useState<string | null>(null)
  const [flipped, setFlipped] = useState(false)
  const [done, setDone] = useState(0)

  const startQueue = () => { const x = queue(ids); setQ([...x.due, ...x.fresh]); setExtra(false) }
  // A new deck resets the session (render-time reset instead of an effect).
  const [deckKey, setDeckKey] = useState(ids.join())
  if (deckKey !== ids.join()) { setDeckKey(ids.join()); startQueue(); setChosen(null); setFlipped(false) }

  const current = q.length ? byId.get(q[0]) : undefined
  const options = useMemo(() => {
    if (!current) return []
    return shuffle([current.answer, ...shuffle(cards.filter((c) => c.answer !== current.answer)).slice(0, 3).map((c) => c.answer)])
  }, [current, cards])

  const grade = (g: Grade) => {
    if (!current) return
    if (extra) recordActivity('practice')
    else answer(current.id, g)
    // "Again" puts the card back a few places later in today's session.
    const rest = q.slice(1)
    if (g === 'again') rest.splice(Math.min(3, rest.length), 0, current.id)
    setQ(rest); setChosen(null); setFlipped(false); setDone(done + 1); onChange()
  }

  if (!current) {
    return (
      <div className="rounded-2xl border border-line bg-card p-6 text-center">
        <p className="text-4xl">🎉</p>
        <p className="mt-2 text-lg font-bold">All done for today</p>
        <p className="mt-1 text-sm text-muted">{done ? `${done} reviews this session. ` : ''}New cards and due reviews will be waiting tomorrow.</p>
        <button onClick={() => { setQ(shuffle(ids).slice(0, 20)); setExtra(true) }} className="mt-4 rounded-full border border-line px-4 py-2 text-sm hover:border-ink">Extra practice (doesn't change your schedule)</button>
      </div>
    )
  }

  const revealed = style === 'choice' ? chosen !== null : flipped
  return (
    <div className="rounded-2xl border border-line bg-card p-5 text-center">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
        <span>{extra ? 'Extra practice' : `${q.length} left today`}</span>
        <div className="flex rounded-full border border-line p-0.5">
          {(['choice', 'flip'] as const).map((s) => (
            <button key={s} onClick={() => { setStyle(s); setChosen(null); setFlipped(false) }} className={`rounded-full px-2.5 py-0.5 ${style === s ? 'bg-ink text-card' : 'hover:text-ink'}`}>{s === 'choice' ? 'Choices' : 'Flip card'}</button>
          ))}
        </div>
      </div>
      <p lang="ja" className="my-5 font-display text-7xl font-extrabold sm:text-8xl">{current.front}</p>

      {style === 'choice' && (
        <div className="grid grid-cols-2 gap-2">
          {options.map((o) => {
            const st = chosen === null ? '' : o === current.answer ? 'border-r-action bg-r-action/10 text-r-action' : o === chosen ? 'border-r-particle bg-r-particle/10 text-r-particle' : 'opacity-50'
            return <button key={o} onClick={() => chosen === null && setChosen(o)} className={`rounded-xl border border-line px-3 py-3 text-base sm:text-lg ${st} ${chosen === null ? 'hover:border-ink' : ''}`}>{o}</button>
          })}
        </div>
      )}
      {style === 'flip' && !flipped && (
        <button onClick={() => setFlipped(true)} className="w-full rounded-full bg-ink py-2.5 text-card">Show answer</button>
      )}

      {revealed && (
        <div className="mt-4 text-left">
          {current.kanji ? <KanjiCard k={current.kanji} /> : (
            <p className="flex items-center justify-center gap-2 text-lg"><b>{current.answer}</b><Speak text={current.say} size="sm" slow={false} /></p>
          )}
          {style === 'choice' ? (
            <button onClick={() => grade(chosen === current.answer ? 'good' : 'again')} autoFocus className="mt-3 w-full rounded-full bg-ink py-2.5 text-card">Next →</button>
          ) : (
            <div className="mt-3 grid grid-cols-4 gap-1.5 text-sm">
              {(['again', 'hard', 'good', 'easy'] as Grade[]).map((g) => (
                <button key={g} onClick={() => grade(g)}
                  className={`rounded-xl border py-2 ${g === 'good' ? 'border-ink bg-ink text-card' : 'border-line hover:border-ink'}`}>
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

export function Revise() {
  const [deck, setDeck] = useState<Deck>('hiragana')
  const [view, setView] = useState<View>('review')
  const [level, setLevel] = useState<KanjiLevel>('starter')
  const [kanji, setKanji] = useState<Kanji[]>(KANJI)
  const [, bump] = useState(0)

  useEffect(() => { let live = true; loadKanjiLevel(level).then((k) => live && setKanji(k)); return () => { live = false } }, [level])

  const cards = useMemo(() => (deck === 'kanji' ? kanjiCards(kanji) : kanaCards(deck)), [deck, kanji])
  const ids = cards.map((c) => c.id)
  const q = queue(ids)
  const c = counts(ids)
  const seg = (on: boolean) => `rounded-full px-3 py-1 text-sm whitespace-nowrap ${on ? 'bg-ink text-card' : 'text-muted hover:text-ink'}`

  return (
    <div className={`mx-auto ${view === 'review' ? 'max-w-2xl' : 'max-w-4xl'}`}>
      <h1 className="text-2xl font-bold print:hidden">Revise</h1>
      <div className="mt-3 print:hidden"><ProgressPanel /></div>

      <div className="mt-4 flex flex-wrap items-center gap-2 print:hidden">
        <div className="flex rounded-full border border-line bg-card p-0.5">
          {(['hiragana', 'katakana', 'kanji'] as Deck[]).map((d) => (
            <button key={d} onClick={() => { setDeck(d); if (d !== 'kanji' && view === 'study') setView('review') }} className={seg(deck === d)}>
              {d === 'hiragana' ? 'ひらがな' : d === 'katakana' ? 'カタカナ' : '漢字 Kanji'}
            </button>
          ))}
        </div>
        {deck === 'kanji' && (
          <div className="flex rounded-full border border-line bg-card p-0.5">
            {(['starter', 'n5', 'n4'] as KanjiLevel[]).map((l) => (
              <button key={l} onClick={() => setLevel(l)} className={seg(level === l)}>{l === 'starter' ? 'Starter' : l.toUpperCase()}</button>
            ))}
          </div>
        )}
        <div className="flex max-w-full overflow-x-auto rounded-full border border-line bg-card p-0.5 [scrollbar-width:none]">
          <button onClick={() => setView('review')} className={seg(view === 'review')}>Review {q.due.length + q.fresh.length > 0 && <b>· {q.due.length + q.fresh.length}</b>}</button>
          <button onClick={() => setView('list')} className={seg(view === 'list')}>List</button>
          {deck === 'kanji' && <button onClick={() => setView('study')} className={seg(view === 'study')}>How to remember</button>}
        </div>
      </div>

      <p className="mt-2 text-sm text-muted print:hidden">
        {cards.length} cards · <span className="text-r-action">{c.known} known</span> · <span className="text-r-particle">{c.practise} practising</span> · {c.new} new
        {' · '}due today {q.due.length}, new today {q.fresh.length}
        <label className="ml-2 whitespace-nowrap">new per day
          <select defaultValue={getNewPerDay()} onChange={(e) => { setNewPerDay(Number(e.target.value)); bump((n) => n + 1) }} className="ml-1 rounded border border-line bg-card px-1">
            {[5, 10, 20, 30, 50].map((n) => <option key={n}>{n}</option>)}
          </select>
        </label>
      </p>

      {deck === 'kanji' && level !== 'starter' && kanji.length === 0 && (
        <p className="mt-4 rounded-2xl border border-dashed border-line p-4 text-sm text-muted">JLPT kanji data isn't available yet. The Starter set works meanwhile.</p>
      )}

      {view === 'review' && cards.length > 0 && <div className="mt-4"><Session cards={cards} onChange={() => bump((n) => n + 1)} /></div>}

      {view === 'list' && (
        <div className="mt-5"><RevisionList deck={deck} kanji={kanji} status={statusOf} renderCard={(k) => <KanjiCard k={k} />} /></div>
      )}

      {view === 'study' && (
        <div className="mt-5">
          <div className="rounded-2xl border border-line bg-card p-4">
            <p className="font-bold">How to remember kanji</p>
            <ol className="mt-2 space-y-2 text-sm">
              {KANJI_TIPS.map((t, i) => <li key={t.title} className="flex gap-2"><b className="shrink-0">{i + 1}.</b><span><b>{t.title}.</b> <span className="text-muted">{t.body}</span></span></li>)}
            </ol>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">{kanji.map((k) => <KanjiCard key={k.k} k={k} />)}</div>
        </div>
      )}
    </div>
  )
}
