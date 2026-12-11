import { useState } from 'react'
import { toRomaji } from 'wanakana'
import { shuffle } from '../../data/practice'
import { KANA_ROWS, MATCH_WORDS, toKatakana } from '../../data/practice-drills'
import { award, bonus, BONUS } from '../../lib/progress'
import { getJSON, isObject, setJSON } from '../../lib/storage'
import { RoundSummary } from '../today/Xp'
import { play } from '../../lib/sfx'
import { speak } from '../../lib/speech'
import { Card, Pills, Ruby } from './ui'

type Mode = 'hira' | 'kata' | 'words'
type CardT = { id: number; pair: number; text: string; reading?: string; ja: boolean }

const PAIRS = 6
const BEST_KEY = 'nihongo-navi:memory-best'

function deal(mode: Mode): CardT[] {
  const pairs: [string, string, string?][] = mode === 'words'
    ? shuffle(MATCH_WORDS).slice(0, PAIRS).map(([jp, r, en]) => [jp, en, r])
    : shuffle(KANA_ROWS.slice(0, 10).flat()).slice(0, PAIRS).map((k) => [mode === 'kata' ? toKatakana(k) : k, toRomaji(k)])
  return shuffle(pairs.flatMap(([ja, other, reading], i) => [
    { id: i * 2, pair: i, text: ja, reading, ja: true },
    { id: i * 2 + 1, pair: i, text: other, ja: false },
  ]))
}

function loadBest(): Partial<Record<Mode, number>> {
  return getJSON(BEST_KEY, {}, isObject)
}

export function MemoryMatch() {
  const [mode, setMode] = useState<Mode>('hira')
  const [cards, setCards] = useState(() => deal('hira'))
  const [open, setOpen] = useState<number[]>([])
  const [done, setDone] = useState<number[]>([]) // matched pair numbers
  const [moves, setMoves] = useState(0)
  const [earned, setEarned] = useState(0)
  const [bonusXp, setBonusXp] = useState(0)
  const [best, setBest] = useState(loadBest)

  const reset = (m = mode) => { setMode(m); setCards(deal(m)); setOpen([]); setDone([]); setMoves(0); setEarned(0); setBonusXp(0) }

  const flip = (c: CardT) => {
    if (open.length === 2 || open.includes(c.id) || done.includes(c.pair)) return
    play('flip')
    if (c.ja) speak(c.text)
    const now = [...open, c.id]
    setOpen(now)
    if (now.length < 2) return
    setMoves((m) => m + 1)
    const [a, b] = now.map((id) => cards.find((x) => x.id === id)!)
    if (a.pair === b.pair) {
      const d = [...done, a.pair]
      window.setTimeout(() => {
        setDone(d); setOpen([])
        const xp = award('practice', 'right')
        setEarned((e) => e + xp)
        if (d.length === PAIRS) {
          setBonusXp(bonus(BONUS.finish))
          play('level')
          const total = moves + 1
          if (!best[mode] || total < best[mode]!) { const nb = { ...best, [mode]: total }; setBest(nb); setJSON(BEST_KEY, nb) }
        } else play('correct')
      }, 350)
    } else {
      window.setTimeout(() => { setOpen([]); play('wrong') }, 900)
    }
  }

  const finished = done.length === PAIRS
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <Pills label="Cards" value={mode} onChange={(m) => reset(m)} options={[{ key: 'hira', label: 'ひらがな ↔ romaji' }, { key: 'kata', label: 'カタカナ ↔ romaji' }, { key: 'words', label: 'Words ↔ meaning' }]} />
      </div>
      <div className="flex items-center gap-4 text-sm text-muted">
        <span>Moves <b className="text-ink">{moves}</b></span>
        <span>Pairs <b className="text-ink">{done.length}</b> / {PAIRS}</span>
        {best[mode] && <span>Best <b className="text-ink">{best[mode]}</b> moves</span>}
        <button onClick={() => reset()} className="ml-auto rounded-full border border-line bg-card px-3 py-1.5 hover:border-ink">Shuffle</button>
      </div>
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {cards.map((c) => {
          const shown = open.includes(c.id) || done.includes(c.pair)
          const matched = done.includes(c.pair)
          return (
            <li key={c.id}>
              <button type="button" onClick={() => (shown ? c.ja && speak(c.text) : flip(c))} aria-label={shown ? c.text : 'Hidden card'}
                className={`grid h-24 w-full place-items-center rounded-2xl border p-2 text-center transition-colors sm:h-28 ${
                  matched ? 'border-r-action bg-r-action/10' : shown ? 'border-ink bg-card' : 'border-line bg-faint hover:border-ink'}`}>
                {shown
                  ? <span lang={c.ja ? 'ja' : 'en'} className={c.ja ? 'font-display text-2xl leading-loose font-extrabold sm:text-3xl' : 'text-sm font-bold sm:text-base'}>{c.ja ? <Ruby jp={c.text} reading={c.reading} /> : c.text}</span>
                  : <span lang="ja" className="font-display text-2xl text-muted opacity-50">？</span>}
              </button>
            </li>
          )
        })}
      </ul>
      {finished && (
        <Card>
          <p className="text-xl font-bold">All pairs found in {moves} moves. よくできました！</p>
          <RoundSummary xp={earned} extra={[{ label: 'Round finished', xp: bonusXp }]} />
          <button onClick={() => reset()} className="mt-3 min-h-11 rounded-full bg-ink px-5 py-2 text-card">Play again</button>
        </Card>
      )}
    </div>
  )
}
