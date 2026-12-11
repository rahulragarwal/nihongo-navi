import { useEffect, useMemo, useState } from 'react'
import { toHiragana } from 'wanakana'
import { KANA_BASIC, KANA_COMBO, KANA_VOICED, kanaOf } from '../data/learn'
import { KANJI, KANJI_TIPS, type Kanji } from '../data/kanji'
import { exportRows, type ExportRow } from '../lib/anki'
import { KANJI_LEVELS, levelLabel, loadKanjiChars, loadKanjiLevel, loadVocab, type KanjiLevel, type VocabWord } from '../lib/kanjiDeck'
import { cardId, list as listWords, useMyWords, type MyWord } from '../lib/mywords'
import { useNotes } from '../lib/notes'
import { play } from '../lib/sfx'
import { onProgress, payRoundBonus, stats, type RoundBonus } from '../lib/progress'
import { answer, counts, getNewPerDay, getState, leeches, newToday, onSrsChange, practise, preview, queue, setNewPerDay, STATUS_LABEL as STATUS_TEXT, statusOf, type Grade } from '../lib/srs'
import { getRaw, setRaw } from '../lib/storage'
import { dueAll, lastDeck, setLastDeck } from '../lib/today'
import { RoundSummary, XpTag } from './today/Xp'
import { TodayCard } from './today/TodayCard'
import { Ruby } from './practice/ui'
import { ProgressPanel } from './ProgressPanel'
import { RevisionList } from './RevisionList'
import { Speak } from './Speak'
import { StrokeOrder } from './StrokeOrder'

type Deck = 'hiragana' | 'katakana' | 'kanji' | 'vocab' | 'words' | 'leeches' | 'due'
type View = 'review' | 'list' | 'study'
/** a = the usual direction (Japanese → meaning / kana → sound); b = kanji readings, or meaning → Japanese. */
type Dir = 'a' | 'b'
/**
 * How a card is answered. `typed` holds the accepted answers, already in hiragana (see norm()).
 * `front` is shown big; `en` fronts are English prompts (production cards).
 */
type Card = {
  id: string; front: string; frontEn?: boolean; prompt: string; answer: string; say: string
  kanji?: Kanji; word?: MyWord; reading?: string; tags: string[]
  typed?: string[]; typeLabel?: string
}

const DECKS: [Deck, string][] = [['hiragana', 'ひらがな'], ['katakana', 'カタカナ'], ['kanji', '漢字 Kanji'], ['vocab', '単語 N5 words'], ['words', '私の My words']]
const DIRS: Partial<Record<Deck, [string, string]>> = {
  kanji: ['Meaning', 'Reading'],
  vocab: ['Japanese → English', 'English → Japanese'],
  words: ['Japanese → English', 'English → Japanese'],
}

/** Typed answers compare in hiragana: romaji, katakana and spaces don't matter. */
const norm = (s: string) => toHiragana(s.trim().toLowerCase().replace(/[\s・.-]/g, ''))
const hasKanji = (s: string) => /[一-龯㐀-䶿々]/.test(s)

function kanaCards(deck: 'hiragana' | 'katakana'): Card[] {
  const rows = [...KANA_BASIC, ...KANA_VOICED, ...KANA_COMBO]
  return rows.flat().filter((r) => r && r !== 'di' && r !== 'du').map((r) => {
    const front = kanaOf(r, deck === 'katakana')
    return {
      id: `${deck[0]}:${r}`, front, prompt: 'How is this read?', answer: r === 'nn' ? 'n' : r === 'wo' ? 'o (wo)' : r, say: front,
      tags: ['nihongo-navi', deck], typed: [norm(front), ...(r === 'wo' ? ['お'] : [])], typeLabel: 'Type it in romaji (or kana)',
    }
  })
}

/** Kanji readings in hiragana: ニチ → にち, た.べる / た(べる) → たべる and た, -び → び. */
function readingsOf(k: Kanji): string[] {
  const out = new Set<string>()
  for (const r of `${k.on}・${k.kun}`.split(/[・、,\s/]+/)) {
    const x = r.replace(/^-|-$/g, '')
    if (!x) continue
    // Okurigana are marked as た.べる or い(きる): accept the whole word and the stem.
    out.add(norm(x.replace(/[.()（）]/g, '')))
    const stem = x.split(/[.(（]/)[0]
    if (stem !== x) out.add(norm(stem))
  }
  out.delete('')
  return [...out]
}

const kanjiCards = (ks: Kanji[], level = '', dir: Dir = 'a'): Card[] => ks.map((k) => {
  const reading = [k.on, k.kun].filter(Boolean).join(' / ')
  const tags = ['nihongo-navi', 'kanji', level || (k.jlpt ? `n${k.jlpt}` : '')].filter(Boolean)
  return dir === 'a'
    ? { id: 'kj:' + k.k, front: k.k, prompt: 'What does it mean?', answer: k.meaning, say: k.words[0]?.r ?? k.k, kanji: k, reading, tags }
    : { id: 'kjr:' + k.k, front: k.k, prompt: 'How can it be read?', answer: reading, say: k.words[0]?.r ?? k.k, kanji: k, reading, tags: [...tags, 'reading'],
      typed: readingsOf(k), typeLabel: 'Type any reading (on or kun), in romaji or kana' }
})

/** My words and N5 vocabulary: recognise (Japanese → meaning) or produce (meaning → Japanese). */
function wordCard(w: MyWord, prefix: 'my' | 'v', dir: Dir, tags: string[]): Card {
  const reading = w.reading || w.jp
  const accept = [...new Set([norm(reading), norm(w.jp)])]
  if (dir === 'b') {
    return {
      id: (prefix === 'my' ? cardId(w.jp, 'produce') : 'vp:' + w.jp), front: w.en, frontEn: true, prompt: 'Say it in Japanese', answer: w.jp, say: reading, word: w, reading, tags: [...tags, 'production'],
      typed: accept, typeLabel: 'Type it in Japanese (romaji or kana)',
    }
  }
  return {
    id: prefix === 'my' ? cardId(w.jp) : 'v:' + w.jp, front: w.jp, prompt: 'What does it mean?', answer: w.en, say: reading, word: w, reading, tags,
    // Typing the reading only tests something when the word is written with kanji.
    ...(hasKanji(w.jp) ? { typed: accept, typeLabel: 'Type the reading (romaji or kana)' } : {}),
  }
}
const wordCards = (ws: MyWord[], dir: Dir = 'a'): Card[] => ws.map((w) => wordCard(w, 'my', dir, ['nihongo-navi', 'my-words', ...(w.tags ?? [])]))
const asWord = (v: VocabWord): MyWord => ({ jp: v.jp, reading: v.kana, en: v.en, added: '' })
const vocabCards = (vs: VocabWord[], dir: Dir = 'a'): Card[] => vs.map((v) => wordCard(asWord(v), 'v', dir, ['nihongo-navi', 'n5-vocab']))

function shuffle<T>(a: T[]): T[] { return a.map((x) => [Math.random(), x] as const).sort((p, q) => p[0] - q[0]).map((p) => p[1]) }

const days = (n: number) => (n === 0 ? '<1d' : n < 30 ? `${n}d` : n < 365 ? `${Math.round(n / 30)}mo` : `${Math.round(n / 365)}y`)

/** Deck chosen through the URL (#/revise/words, #/revise/leeches, #/revise/due, #/revise/kanji-n3 …), else the last one used. */
function deckFromHash(): { deck?: Deck; level?: KanjiLevel } {
  const m = window.location.hash.match(/^#\/revise\/([\w-]+)/)
  return parseDeck(m ? m[1] : lastDeck())
}
function parseDeck(name: string): { deck?: Deck; level?: KanjiLevel } {
  const [d, l] = name.split('-') as [Deck, KanjiLevel | undefined]
  if (!DECKS.some(([x]) => x === d) && d !== 'leeches' && d !== 'due') return {}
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

type Style = 'auto' | 'choice' | 'type' | 'flip'
const STYLE_KEY = 'nihongo-navi:revise-style'
const STYLES: [Style, string][] = [['auto', 'Auto'], ['choice', 'Choices'], ['type', 'Type'], ['flip', 'Flip']]

/**
 * How this card is asked. Auto: brand-new cards start with 4 choices; once a card has been remembered,
 * it is typed (kana, readings, production) or flipped, so guessing can't inflate its interval.
 */
function modeFor(style: Style, c: Card): 'choice' | 'type' | 'flip' {
  if (style === 'choice' || style === 'flip') return style
  if (style === 'type') return c.typed ? 'type' : 'flip'
  return !getState(c.id)?.seen ? 'choice' : c.typed ? 'type' : 'flip'
}

/** One review session over today's queue; falls back to free practice when nothing is due. */
function Session({ cards, onChange, drill = false }: { cards: Card[]; onChange: () => void; drill?: boolean }) {
  const ids = useMemo(() => cards.map((c) => c.id), [cards])
  const byId = useMemo(() => new Map(cards.map((c) => [c.id, c])), [cards])
  const [style, setStyleState] = useState<Style>(() => (STYLES.some(([s]) => s === getRaw(STYLE_KEY)) ? getRaw(STYLE_KEY) as Style : 'auto'))
  // A drill (leeches) goes through every card, whether due or not.
  const fresh = () => { if (drill) return shuffle(ids); const x = queue(ids); return [...x.due, ...x.fresh] }
  const [q, setQ] = useState(fresh)
  const [extra, setExtra] = useState(false)
  const [chosen, setChosen] = useState<string | null>(null)
  const [flipped, setFlipped] = useState(false)
  const [typed, setTyped] = useState('')
  const [checked, setChecked] = useState<boolean | null>(null)
  const [done, setDone] = useState(0)
  // XP: this session's answers, the last answer (shown as +N XP), misses, and the end-of-session bonus.
  const [xp, setXp] = useState(0)
  const [lastXp, setLastXp] = useState<number | null>(null)
  const [misses, setMisses] = useState(0)
  const [roundBonus, setRoundBonus] = useState<RoundBonus | null>(null)
  // Extra practice pays a card at most once per session, and never more than a real review.
  const [paidExtra] = useState(() => new Set<string>())
  // The mode is fixed when a card comes up (answering changes its state, which would flip "auto").
  const [mode, setMode] = useState<'choice' | 'type' | 'flip' | null>(null)

  const clear = () => { setChosen(null); setFlipped(false); setTyped(''); setChecked(null); setMode(null) }

  // A new deck resets the session (render-time reset instead of an effect).
  const [deckKey, setDeckKey] = useState(ids.join())
  if (deckKey !== ids.join()) {
    setDeckKey(ids.join()); setQ(fresh()); setExtra(false); clear()
    setDone(0); setXp(0); setLastXp(null); setMisses(0); setRoundBonus(null)
  }

  const current = q.length ? byId.get(q[0]) : undefined
  const cardMode = mode ?? (current ? modeFor(style, current) : 'flip')
  if (current && mode === null) setMode(cardMode)
  const setStyle = (s: Style) => { setStyleState(s); setRaw(STYLE_KEY, s); clear() }

  const options = useMemo(() => {
    if (!current) return []
    // Distractors from the same kind of card (same id prefix), so the choices look alike.
    const kind = current.id.slice(0, current.id.indexOf(':') + 1)
    const others = [...new Set(cards.filter((c) => c.answer !== current.answer && c.id.startsWith(kind)).map((c) => c.answer))]
    let pool = shuffle(others)
    // Kana sounds: offer the ones easily mixed up (same vowel or consonant: ka / ki / ga / sa),
    // not random ones that can be ruled out at a glance (a / pyo / gya).
    const sound = /^[a-z]{1,4}$/
    const a = current.answer
    if (sound.test(a)) {
      const near = (o: string) => (o.at(-1) === a.at(-1) ? 2 : 0) + (o[0] === a[0] ? 2 : 0) + (o.length === a.length ? 1 : 0)
      pool = shuffle(pool.filter((o) => sound.test(o)).sort((x, y) => near(y) - near(x)).slice(0, 6))
    }
    return shuffle([a, ...pool.slice(0, 3)])
  }, [current, cards])

  /** Saves the answer (schedule + XP) as soon as it is known, so the verdict can show what it earned. */
  const record = (g: Grade) => {
    if (!current) return
    let got: number
    if (!extra) got = answer(current.id, g)
    else if (g !== 'again' && !paidExtra.has(current.id)) { paidExtra.add(current.id); got = practise(current.id, true) }
    else got = practise(current.id, false)
    setXp((x) => x + got); setLastXp(got)
    if (g === 'again') setMisses((m) => m + 1)
    onChange()
  }

  const choose = (o: string) => {
    if (chosen !== null || !current) return
    setChosen(o)
    const ok = o === current.answer
    play(ok ? 'correct' : 'wrong')
    // A right pick among 4 may be a guess: once a card has been learnt it counts as Hard at most.
    record(!ok ? 'again' : getState(current.id)?.seen ? 'hard' : 'good')
  }

  const check = () => {
    if (!current?.typed || checked !== null || !typed.trim()) return
    const ok = current.typed.includes(norm(typed)) || typed.trim() === current.answer
    setChecked(ok)
    play(ok ? 'correct' : 'wrong')
  }

  const advance = (g: Grade) => {
    if (!current) return
    // "Again" puts the card back a few places later in today's session (it pays no XP the second time).
    const rest = q.slice(1)
    if (g === 'again') rest.splice(Math.min(3, rest.length), 0, current.id)
    if (!rest.length) {
      window.setTimeout(() => play('level'), 300)
      // Finishing a real session pays the round bonus (extra practice doesn't).
      if (!extra) { const answers = done + 1, missed = misses + (cardMode !== 'choice' && g === 'again' ? 1 : 0); setRoundBonus(payRoundBonus(answers - missed, answers)) }
    }
    setQ(rest); clear(); setDone(done + 1)
  }

  const grade = (g: Grade) => {
    if (!current) return
    record(g)
    if (cardMode === 'flip') play(g === 'again' ? 'wrong' : 'correct')
    advance(g)
  }

  if (!current) {
    return (
      <div className="rounded-2xl border border-line bg-card p-6 text-center">
        <p className="text-4xl">🎉</p>
        <p className="mt-2 text-lg font-bold">{drill ? 'Drill finished' : 'All done for today'}</p>
        <p className="mt-1 text-sm text-muted">{done ? `${done} ${extra ? 'answers' : 'reviews'} this session. ` : ''}{drill ? 'Tricky cards come back sooner, so they will stick.' : 'New cards and due reviews will be waiting tomorrow.'}</p>
        {done > 0 && <div className="mx-auto max-w-sm text-left"><RoundSummary xp={xp} extra={[{ label: 'Session finished', xp: roundBonus?.finish ?? 0 }, { label: 'No misses', xp: roundBonus?.perfect ?? 0 }]} /></div>}
        <button onClick={() => { setQ(shuffle(ids).slice(0, 20)); setExtra(true); setDone(0); setXp(0); setMisses(0); setRoundBonus(null); setLastXp(null); clear() }} className="mt-4 min-h-11 rounded-full border border-line px-4 py-2 text-sm hover:border-ink">Extra practice (doesn't change your schedule)</button>
      </div>
    )
  }

  const revealed = cardMode === 'choice' ? chosen !== null : cardMode === 'type' ? checked !== null : flipped
  const long = [...current.front].length
  const big = current.frontEn ? 'text-2xl sm:text-3xl font-bold' : `font-display font-extrabold ${long <= 2 ? 'text-7xl sm:text-8xl' : long <= 5 ? 'text-5xl sm:text-6xl' : 'text-3xl sm:text-4xl'}`
  const gradeButtons = (gs: Grade[], primary: Grade) => (
    <div className={`mt-3 grid gap-1.5 text-sm ${gs.length === 4 ? 'grid-cols-4' : gs.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
      {gs.map((g) => (
        <button key={g} onClick={() => grade(g)} autoFocus={g === primary}
          className={`min-h-11 rounded-xl border py-2 ${g === primary ? 'border-ink bg-ink text-card' : 'border-line hover:border-ink'}`}>
          <span className="block font-bold capitalize">{g}</span>
          {!extra && <span className="text-xs opacity-70">{days(preview(current.id, g))}</span>}
        </button>
      ))}
    </div>
  )
  return (
    <div className="rounded-2xl border border-line bg-card p-4 text-center sm:p-5" data-session-active>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
        <span className="flex items-center gap-2">{extra ? 'Extra practice' : `${q.length} left${drill ? '' : ' today'}`}{cardMode !== 'choice' && <XpTag xp={lastXp} />}</span>
        <div className="flex rounded-full border border-line p-0.5" role="group" aria-label="How to answer">
          {STYLES.map(([s, label]) => (
            <button key={s} onClick={() => setStyle(s)} aria-pressed={style === s} title={s === 'auto' ? 'New cards: choices. Cards you have learnt: type or flip.' : undefined}
              className={`min-h-11 rounded-full px-2.5 py-0.5 sm:min-h-0 ${style === s ? 'bg-ink text-card' : 'hover:text-ink'}`}>{label}</button>
          ))}
        </div>
      </div>
      <p className="mt-3 text-sm text-muted">{current.prompt}</p>
      <p lang={current.frontEn ? 'en' : 'ja'} className={`my-4 break-words ${big}`}>{current.front}</p>

      {cardMode === 'choice' && (
        <div className="grid grid-cols-2 gap-2">
          {options.map((o) => {
            const st = chosen === null ? '' : o === current.answer ? 'border-r-action bg-r-action/10 text-r-action' : o === chosen ? 'border-r-particle bg-r-particle/10 text-r-particle' : 'opacity-50'
            return <button key={o} onClick={() => choose(o)} lang={current.frontEn ? 'ja' : undefined} className={`min-h-11 rounded-xl border border-line px-3 py-3 text-base sm:text-lg ${st} ${chosen === null ? 'hover:border-ink' : ''}`}>{o}</button>
          })}
        </div>
      )}
      {cardMode === 'type' && (
        <form onSubmit={(e) => { e.preventDefault(); check() }} className="text-left">
          <label className="block text-xs text-muted" htmlFor="rv-typed">{current.typeLabel}</label>
          <div className="mt-1 flex gap-2">
            <input id="rv-typed" key={current.id} value={typed} onChange={(e) => setTyped(e.target.value)} disabled={checked !== null} autoFocus
              autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false} lang="ja"
              className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-paper px-3 py-2 text-lg outline-none focus:border-ink disabled:opacity-70" />
            {checked === null && <button type="submit" disabled={!typed.trim()} className="min-h-11 rounded-full bg-ink px-4 py-2 text-card disabled:opacity-50">Check</button>}
          </div>
          <p lang="ja" className="mt-1 min-h-6 text-lg text-muted" aria-live="polite">{typed.trim() && checked === null ? norm(typed) : ''}</p>
          {checked === null && <button type="button" onClick={() => { setChecked(false); play('flip') }} className="text-xs text-muted underline hover:text-ink">I don't know: show me</button>}
        </form>
      )}
      {cardMode === 'flip' && !flipped && (
        <button onClick={() => { setFlipped(true); play('flip') }} className="min-h-11 w-full rounded-full bg-ink py-2.5 text-card">Show answer</button>
      )}

      {revealed && (
        <div className="mt-4 text-left">
          {cardMode === 'type' && (
            <p className={`mb-3 rounded-xl border p-2.5 text-sm font-bold ${checked ? 'border-r-action bg-r-action/10 text-r-action' : 'border-r-particle bg-r-particle/10 text-r-particle'}`}>
              {checked ? '✓ Correct' : typed.trim() ? <>✗ Not quite: you typed <span lang="ja">{typed.trim()}</span></> : 'Here is the answer'}
            </p>
          )}
          {current.kanji ? <KanjiCard k={current.kanji} /> : current.word ? <WordCard w={current.word} /> : (
            <p className="flex items-center justify-center gap-2 text-lg"><b>{current.answer}</b><Speak text={current.say} size="sm" slow={false} /></p>
          )}
          {cardMode === 'choice' ? (
            <div className="mt-3 flex items-center gap-2">
              <XpTag xp={lastXp} />
              <button onClick={() => advance(chosen === current.answer ? 'good' : 'again')} autoFocus className="min-h-11 flex-1 rounded-full bg-ink py-2.5 text-card">Next →</button>
            </div>
          ) : cardMode === 'type' ? (
            checked ? gradeButtons(['hard', 'good', 'easy'], 'good') : (
              <>
                {gradeButtons(['again'], 'again')}
                {typed.trim() && <button onClick={() => grade('hard')} className="mt-2 w-full text-xs text-muted underline hover:text-ink">I was right (a typo or another correct answer)</button>}
              </>
            )
          ) : gradeButtons(['again', 'hard', 'good', 'easy'], 'good')}
        </div>
      )}
    </div>
  )
}

/** Cards from any deck by id (leech drill, all due cards): kana, kanji and vocab (loaded on demand) and saved words. */
function useMixedCards(ids: string[], words: MyWord[]): Card[] {
  const [kanji, setKanji] = useState<Kanji[]>([])
  const [vocab, setVocab] = useState<VocabWord[]>([])
  const kanjiKey = [...new Set(ids.filter((id) => id.startsWith('kj:') || id.startsWith('kjr:')).map((id) => id.slice(id.indexOf(':') + 1)))].join()
  const needVocab = ids.some((id) => id.startsWith('v:') || id.startsWith('vp:'))
  useEffect(() => {
    if (!kanjiKey) return
    let live = true
    loadKanjiChars(kanjiKey.split(',')).then((k) => live && setKanji(k))
    return () => { live = false }
  }, [kanjiKey])
  useEffect(() => {
    if (!needVocab) return
    let live = true
    loadVocab().then((v) => live && setVocab(v))
    return () => { live = false }
  }, [needVocab])
  const key = ids.join()
  return useMemo(() => {
    if (!key) return []
    const pool = new Map([
      ...kanaCards('hiragana'), ...kanaCards('katakana'), ...kanjiCards(kanji, '', 'a'), ...kanjiCards(kanji, '', 'b'),
      ...vocabCards(vocab, 'a'), ...vocabCards(vocab, 'b'), ...wordCards(words, 'a'), ...wordCards(words, 'b'),
    ].map((c) => [c.id, c]))
    return key.split(',').map((id) => pool.get(id)).filter((c): c is Card => !!c)
  }, [key, kanji, vocab, words])
}

/** One line on phones: streak, goal and due cards; the full Today + progress panels fold out. */
function SummaryLine({ due }: { due: number }) {
  const [s, setS] = useState(stats)
  useEffect(() => onProgress(() => setS(stats())), [])
  return (
    <details className="group mt-2 rounded-2xl border border-line bg-card print:hidden">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 px-4 py-2 text-sm">
        <span className={s.mood === 'none' ? 'grayscale' : ''} aria-hidden>🔥</span><span><b>{s.streak}</b>-day streak</span>
        <span className="text-muted">·</span><span>Goal <b>{s.done}/{s.goal}</b>{s.done >= s.goal ? ' ✓' : ''}</span>
        <span className="hidden text-muted sm:inline">·</span><span className="hidden sm:inline"><b>{due}</b> due</span>
        <span aria-hidden className="ml-auto text-muted transition group-open:rotate-180">▾</span>
        <span className="sr-only">Show today's plan and progress</span>
      </summary>
      <div className="space-y-3 border-t border-line p-3">
        <TodayCard compact />
        <ProgressPanel />
      </div>
    </details>
  )
}

export function Revise() {
  const [init] = useState(deckFromHash)
  const [deck, setDeck] = useState<Deck>(init.deck ?? 'hiragana')
  const [view, setView] = useState<View>('review')
  const [level, setLevel] = useState<KanjiLevel>(init.level ?? 'starter')
  const [dir, setDir] = useState<Dir>('a')
  const [kanji, setKanji] = useState<Kanji[]>(KANJI)
  const [loaded, setLoaded] = useState<KanjiLevel | null>(null)
  const loading = loaded !== level
  const [vocab, setVocab] = useState<VocabWord[] | null>(null)
  const words = useMyWords()
  const [, bump] = useState(0)
  // Answers in another tab move cards here too.
  useEffect(() => onSrsChange(() => bump((n) => n + 1)), [])

  useEffect(() => {
    let live = true
    loadKanjiLevel(level).then((k) => { if (live) { setKanji(k); setLoaded(level) } })
    return () => { live = false }
  }, [level])
  useEffect(() => {
    if (deck !== 'vocab' || vocab) return
    let live = true
    loadVocab().then((v) => { if (live) setVocab(v) })
    return () => { live = false }
  }, [deck, vocab])

  // All-due deck: a snapshot taken when it is opened, so the session doesn't reshuffle as cards are answered.
  const [dueSnap, setDueSnap] = useState<string[]>(() => (init.deck === 'due' ? dueAll(listWords()) : []))
  const leechCards = useMixedCards(deck === 'leeches' ? leeches() : [], words)
  const dueCards = useMixedCards(deck === 'due' ? dueSnap : [], words)
  const cards = useMemo(() => (
    deck === 'kanji' ? kanjiCards(kanji, level === 'starter' ? 'starter' : level, dir)
      : deck === 'words' ? wordCards(words, dir)
        : deck === 'vocab' ? vocabCards(vocab ?? [], dir)
          : deck === 'leeches' ? leechCards
            : deck === 'due' ? dueCards
              : kanaCards(deck)
  ), [deck, kanji, level, words, vocab, dir, leechCards, dueCards])
  const ids = cards.map((c) => c.id)
  const q = queue(ids)
  const c = counts(ids)
  const seg = (on: boolean) => `min-h-11 rounded-full px-3 py-1 text-sm whitespace-nowrap sm:min-h-0 ${on ? 'bg-ink text-card' : 'text-muted hover:text-ink'}`

  const pickDeck = (d: Deck, lvl = level) => {
    setDeck(d); setDir('a')
    if (d === 'kanji') setLevel(lvl)
    if (d === 'due') setDueSnap(dueAll(words))
    if (d !== 'kanji' && view === 'study') setView('review')
    const name = `${d}${d === 'kanji' ? `-${lvl}` : ''}`
    if (d !== 'due' && d !== 'leeches') setLastDeck(name) // remembered for next time
    window.history.replaceState(null, '', `#/revise/${name}`)
  }
  const pickLevel = (l: KanjiLevel) => { setLevel(l); setLastDeck(`kanji-${l}`); window.history.replaceState(null, '', `#/revise/kanji-${l}`) }
  const allDue = dueAll(words).length

  // Links like the Today card's "Review all due" change the hash while this page is open.
  useEffect(() => {
    const on = () => {
      if (!/^#\/revise\/[\w-]/.test(window.location.hash)) return
      const x = deckFromHash()
      if (!x.deck) return
      setDeck(x.deck); setView('review'); setDir('a')
      if (x.level) setLevel(x.level)
      if (x.deck === 'due') setDueSnap(dueAll(listWords()))
    }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])

  const deckName = deck === 'kanji' ? `kanji-${level}` : deck === 'words' ? 'my-words' : deck === 'vocab' ? 'n5-vocab' : deck
  const exportDeck = (format: 'anki' | 'csv') => {
    const rows: ExportRow[] = cards.map((x) => ({ front: x.front, back: x.answer, reading: x.reading ?? '', tags: x.tags }))
    exportRows(deckName + (dir === 'b' ? '-reverse' : ''), rows, format)
  }
  const dirs = DIRS[deck]
  const budget = getNewPerDay()

  return (
    <div className={`mx-auto ${view === 'review' ? 'max-w-2xl' : 'max-w-4xl'}`}>
      <h1 className="text-2xl font-bold print:hidden">Flashcards</h1>
      <SummaryLine due={allDue} />

      {/* Deck pickers: a compact select on phones keeps the card above the fold; pills from sm up. */}
      <div className="mt-3 flex items-center gap-2 sm:hidden print:hidden">
        <label className="sr-only" htmlFor="rv-deck">Deck</label>
        <select id="rv-deck" value={deck} onChange={(e) => pickDeck(e.target.value as Deck)} className="min-h-11 min-w-0 flex-1 rounded-full border border-line bg-card px-3 text-sm">
          <option value="due">All due ({allDue})</option>
          {DECKS.map(([d, label]) => <option key={d} value={d}>{label}</option>)}
          {deck === 'leeches' && <option value="leeches">Leeches</option>}
        </select>
        {deck === 'kanji' && (
          <select aria-label="Kanji level" value={level} onChange={(e) => pickLevel(e.target.value as KanjiLevel)} className="min-h-11 rounded-full border border-line bg-card px-3 text-sm">
            {KANJI_LEVELS.map((l) => <option key={l} value={l}>{levelLabel(l)}</option>)}
          </select>
        )}
        <select aria-label="View" value={view} onChange={(e) => setView(e.target.value as View)} className="min-h-11 rounded-full border border-line bg-card px-3 text-sm">
          <option value="review">Review</option><option value="list">List</option>{deck === 'kanji' && <option value="study">Tips</option>}
        </select>
      </div>
      <div className="mt-4 hidden flex-wrap items-center gap-2 sm:flex print:hidden">
        <div className="flex flex-wrap rounded-2xl border border-line bg-card p-0.5 sm:rounded-full">
          <button onClick={() => pickDeck('due')} className={seg(deck === 'due')}>All due{allDue > 0 && <b> · {allDue}</b>}</button>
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
      {dirs && (
        <div className="mt-2 flex print:hidden" role="group" aria-label="Direction">
          <div className="flex rounded-full border border-line bg-card p-0.5">
            {dirs.map((label, i) => {
              const d: Dir = i ? 'b' : 'a'
              return <button key={label} onClick={() => setDir(d)} aria-pressed={dir === d} className={seg(dir === d)}>{label}</button>
            })}
          </div>
        </div>
      )}

      {deck === 'kanji' && level !== 'starter' && kanji.length === 0 && (
        <p className="mt-4 rounded-2xl border border-dashed border-line p-4 text-sm text-muted">{loading ? 'Loading kanji…' : 'JLPT kanji data isn\'t available yet. The Starter set works meanwhile.'}</p>
      )}
      {deck === 'vocab' && cards.length === 0 && (
        <p className="mt-4 rounded-2xl border border-dashed border-line p-4 text-sm text-muted">{vocab === null ? 'Loading N5 words…' : 'The N5 word list isn\'t available (offline, or not in this version yet). Kana, kanji and My words work meanwhile.'}</p>
      )}
      {deck === 'words' && words.length === 0 && (
        <p className="mt-4 rounded-2xl border border-dashed border-line p-4 text-sm text-muted">
          No saved words yet. Look a word up and tap ☆ to save it, then come back here to revise. <a href="#/words" className="underline">My words →</a>
        </p>
      )}
      {deck === 'due' && cards.length === 0 && dueSnap.length === 0 && (
        <p className="mt-4 rounded-2xl border border-dashed border-line p-4 text-sm text-muted">Nothing is due right now. Pick a deck above to learn new cards. <button onClick={() => { const x = parseDeck(lastDeck()); if (x.deck && x.deck !== 'due') pickDeck(x.deck, x.level ?? level) }} className="underline">Open your last deck →</button></p>
      )}
      {deck === 'leeches' && cards.length === 0 && (
        <p className="mt-4 rounded-2xl border border-dashed border-line p-4 text-sm text-muted">No leeches: no card has been forgotten 4 or more times. Nice!</p>
      )}

      {view === 'review' && cards.length > 0 && <div className="mt-3"><Session cards={cards} drill={deck === 'leeches'} onChange={() => bump((n) => n + 1)} /></div>}

      <div className="mt-3 text-sm text-muted print:hidden">
        <p>
          {cards.length} cards · <span className="text-r-action">{c.known} known</span> · {c.young} young · <span className="text-r-particle">{c.practise} learning</span> · {c.new} new
          {deck !== 'leeches' && <>{' · '}due today {q.due.length}, new today {q.fresh.length}</>}
        </p>
        <details className="mt-1">
          <summary className="inline-flex min-h-11 cursor-pointer items-center underline hover:text-ink sm:min-h-0">Deck options</summary>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-line bg-card p-3">
            <label className="whitespace-nowrap">New cards per day (all decks together)
              <select defaultValue={budget} onChange={(e) => { setNewPerDay(Number(e.target.value)); bump((n) => n + 1) }} className="ml-1 min-h-9 rounded border border-line bg-card px-1">
                {[5, 10, 20, 30, 50].map((n) => <option key={n}>{n}</option>)}
              </select>
              <span className="ml-1">· {Math.min(newToday(), budget)} used today</span>
            </label>
            {cards.length > 0 && (
              <span className="flex items-center gap-1 whitespace-nowrap">
                Export
                <button onClick={() => exportDeck('anki')} title="Tab-separated text for Anki: File → Import" className="min-h-9 rounded-full border border-line bg-card px-2.5 py-0.5 hover:border-ink">Anki</button>
                <button onClick={() => exportDeck('csv')} className="min-h-9 rounded-full border border-line bg-card px-2.5 py-0.5 hover:border-ink">CSV</button>
              </span>
            )}
          </div>
        </details>
      </div>

      {view === 'list' && (deck === 'kanji' || deck === 'hiragana' || deck === 'katakana') && (
        <div className="mt-5"><RevisionList deck={deck} kanji={kanji} status={statusOf} renderCard={(k) => <KanjiCard k={k} />} /></div>
      )}
      {view === 'list' && (deck === 'words' || deck === 'vocab' || deck === 'leeches' || deck === 'due') && (
        <ul className="mt-5 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card">
          {cards.map((x) => (
            <li key={x.id} className="flex items-center gap-3 px-4 py-2">
              <span lang={x.frontEn ? 'en' : 'ja'} className={x.frontEn ? 'font-bold' : 'font-display text-2xl font-bold'}>{x.front}</span>
              <span className="min-w-0 flex-1"><span lang="ja" className="block text-sm text-muted">{x.reading}</span><span className="block truncate">{x.answer}</span></span>
              <span className="text-xs text-muted">{STATUS_TEXT[statusOf(x.id)]}</span>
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
