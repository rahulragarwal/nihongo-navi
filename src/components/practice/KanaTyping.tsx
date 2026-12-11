import { useCallback, useEffect, useRef, useState } from 'react'
import { toHiragana, toRomaji } from 'wanakana'
import { KANA_ROWS, toHira, toKatakana } from '../../data/practice-drills'
import { recordActivity } from '../../lib/progress'
import { getJSON, isObject, setJSON } from '../../lib/storage'
import { play } from '../../lib/sfx'
import { speak } from '../../lib/speech'
import { RoundSummary } from '../today/Xp'
import { Card, Pills } from './ui'

type Script = 'hira' | 'kata' | 'both'
const BEST_KEY = 'nihongo-navi:kana-best'
const PER_LEVEL = 8
const LIVES = 3

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** Kana available at a level: two rows at level 1, one more row per level. */
function poolFor(level: number, script: Script): string[] {
  const hira = KANA_ROWS.slice(0, Math.min(KANA_ROWS.length, level + 1)).flat()
  return script === 'hira' ? hira : script === 'kata' ? hira.map(toKatakana) : [...hira, ...hira.map(toKatakana)]
}
const secondsFor = (level: number) => Math.max(1.8, 5 - 0.4 * (level - 1))

function loadBest(): Record<Script, number> {
  return { hira: 0, kata: 0, both: 0, ...getJSON<Record<string, number>>(BEST_KEY, {}, isObject) }
}

export function KanaTyping() {
  const [script, setScript] = useState<Script>('hira')
  const [phase, setPhase] = useState<'menu' | 'play' | 'over'>('menu')
  const [level, setLevel] = useState(1)
  const [score, setScore] = useState(0)
  const [lives, setLives] = useState(LIVES)
  const [kana, setKana] = useState('')
  const [n, setN] = useState(0) // question counter: restarts the timer + animation
  const [text, setText] = useState('')
  const [missed, setMissed] = useState<string | null>(null)
  const [best, setBest] = useState(loadBest)
  const [newBest, setNewBest] = useState(false)
  const [earned, setEarned] = useState(0)
  const fall = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)

  const nextKana = useCallback((lvl: number, prev: string) => {
    const pool = poolFor(lvl, script).filter((k) => k !== prev)
    setKana(pool[Math.floor(Math.random() * pool.length)])
    setText('')
    setN((x) => x + 1)
  }, [script])

  const start = () => {
    play('level')
    setLevel(1); setScore(0); setLives(LIVES); setMissed(null); setNewBest(false); setPhase('play')
    nextKana(1, '')
    window.setTimeout(() => input.current?.focus(), 0)
  }

  const end = useCallback((finalScore: number) => {
    setPhase('over')
    // Every 4 kana typed count as one practice answer (2 XP each); a game with no right answers pays nothing.
    const n = finalScore > 0 ? Math.max(1, Math.round(finalScore / 4)) : 0
    if (n) recordActivity('practice', n, n) // 1 XP per correct kana
    setEarned(n * 2)
    if (finalScore > best[script]) {
      const b = { ...best, [script]: finalScore }
      setBest(b); setNewBest(true); setJSON(BEST_KEY, b); play('level')
    }
  }, [best, script])

  const miss = useCallback(() => {
    play('wrong')
    setMissed(kana)
    speak(kana)
    const left = lives - 1
    setLives(left)
    if (left <= 0) end(score)
    else nextKana(level, kana)
  }, [kana, lives, score, level, end, nextKana])

  const missRef = useRef(miss)
  useEffect(() => { missRef.current = miss })

  // Timer + falling animation for the current kana.
  useEffect(() => {
    if (phase !== 'play' || !kana) return
    const ms = secondsFor(level) * 1000
    const anim = fall.current?.animate(
      reduced() ? [{ opacity: 1 }, { opacity: 0.35 }] : [{ transform: 'translateY(0)' }, { transform: 'translateY(9.5rem)' }],
      { duration: ms, easing: 'linear', fill: 'forwards' },
    )
    const t = window.setTimeout(() => missRef.current(), ms)
    return () => { window.clearTimeout(t); anim?.cancel() }
  }, [n, phase, kana, level])

  const type = (v: string) => {
    setText(v)
    if (toHira(toHiragana(v.trim().toLowerCase())) !== toHira(kana)) return
    const s = score + 1
    setScore(s)
    setMissed(null)
    if (s % PER_LEVEL === 0) { setLevel(level + 1); play('level'); nextKana(level + 1, kana) } else { play('correct'); nextKana(level, kana) }
  }

  if (phase !== 'play') {
    return (
      <Card>
        {phase === 'over' && (
          <div className="mb-4">
            <p className="text-xs font-bold tracking-widest text-muted uppercase">Game over</p>
            <p className="mt-1 text-3xl font-bold">{score} kana{newBest && <span className="ml-2 text-base text-r-action">New best! 🎉</span>}</p>
            <p className="text-muted">Reached level {level}.{missed && <> The last one was <button lang="ja" onClick={() => speak(missed)} className="font-display font-bold text-ink underline">{missed}</button> = {toRomaji(missed)}.</>}</p>
            <RoundSummary xp={earned} />
          </div>
        )}
        <p className="font-bold">Type the romaji before the kana reaches the bottom.</p>
        <p className="mt-1 text-sm text-muted">Every {PER_LEVEL} right answers you level up: new kana rows join and the clock gets faster. Three misses and it's over.</p>
        <div className="mt-3"><Pills label="Script" value={script} onChange={setScript} options={[{ key: 'hira', label: 'ひらがな' }, { key: 'kata', label: 'カタカナ' }, { key: 'both', label: 'Both' }]} /></div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button onClick={start} className="min-h-11 rounded-full bg-ink px-5 py-2 text-card">{phase === 'over' ? 'Play again' : 'Start'}</button>
          <span className="text-sm text-muted">Best: <b className="text-ink">{best[script]}</b></span>
        </div>
      </Card>
    )
  }

  return (
    <Card>
      <div className="flex items-center gap-3 text-sm text-muted">
        <span>Level <b className="text-ink">{level}</b></span>
        <span>Score <b className="text-ink">{score}</b></span>
        <span className="ml-auto" aria-label={`${lives} lives left`}>{'●'.repeat(lives)}<span className="opacity-30">{'●'.repeat(LIVES - lives)}</span></span>
      </div>
      <div className="relative mt-3 h-52 overflow-hidden rounded-xl bg-faint">
        <div ref={fall} key={n} className="absolute inset-x-0 top-3 text-center">
          <span lang="ja" className="font-display text-6xl font-extrabold">{kana}</span>
        </div>
        <div className="absolute inset-x-0 bottom-0 h-1 bg-r-particle/40" aria-hidden />
      </div>
      <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) miss() }} className="mt-3">
        <input ref={input} value={text} onChange={(e) => type(e.target.value)} autoFocus autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false}
          aria-label="Romaji for the falling kana" placeholder="type romaji…" className="w-full rounded-xl border border-line bg-paper px-3 py-2.5 text-center text-2xl outline-none focus:border-ink" />
      </form>
      <p className="mt-2 min-h-6 text-center text-sm text-muted" aria-live="polite">
        {missed ? <>Missed <span lang="ja" className="font-display font-bold text-ink">{missed}</span> = <b className="text-ink">{toRomaji(missed)}</b></> : 'Answers are checked as you type.'}
      </p>
      <div className="flex justify-end"><button onClick={() => end(score)} className="rounded-full border border-line px-4 py-2 text-sm hover:border-ink">Stop</button></div>
    </Card>
  )
}
