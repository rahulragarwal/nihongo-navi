import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { ROLES } from '../../data/roles'
import { checkAchievements } from '../../lib/achievements'
import { lookup } from '../../lib/dictionary'
import { bonus, recordActivity } from '../../lib/progress'
import { setRaw } from '../../lib/storage'
import { useSettings } from '../../lib/settings'
import { convert } from '../../lib/romaji'
import { play } from '../../lib/sfx'
import { canSpeak, hasJapaneseVoice, speak } from '../../lib/speech'
import { SaveWord } from '../mywords/SaveWord'

// "Navi's Quest": a 2-minute tour of the app played as a game. Six short stages, each
// teaching one move you'll use every day. Finishing earns XP and the Navigator badge.

import { TOUR_KEY, tourDone } from './tour'

type StageProps = { onWin: () => void }
type Stage = { key: string; title: string; jp: string; skill: string; render: (p: StageProps) => ReactNode }

const STAGES: Stage[] = [
  { key: 'type', title: 'Magic keyboard', jp: '入力', skill: 'Type romaji and it turns into Japanese', render: (p) => <TypeStage {...p} /> },
  { key: 'colours', title: 'Colour detective', jp: '色', skill: 'Colours show the job of each word', render: (p) => <ColourStage {...p} /> },
  { key: 'listen', title: 'Sharp ears', jp: '聞く', skill: 'Tap Japanese to hear it', render: (p) => <ListenStage {...p} /> },
  { key: 'polite', title: 'Polite or casual?', jp: '敬語', skill: 'Pick the right form for the person', render: (p) => <PoliteStage {...p} /> },
  { key: 'card', title: 'Flashcard flip', jp: '復習', skill: 'Revise with cards that come back at the right time', render: (p) => <CardStage {...p} /> },
  { key: 'save', title: 'Your word bag', jp: '単語帳', skill: 'Save words to study later', render: (p) => <SaveStage {...p} /> },
]

const XP_PER_STAGE = 10

/** Navi, the guide, with a speech bubble. */
function Navi({ children, mood = '🧭' }: { children: ReactNode; mood?: string }) {
  return (
    <div className="flex items-start gap-3">
      <span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-full border-2 border-line bg-card text-2xl">{mood}</span>
      <div className="relative rounded-2xl rounded-tl-sm border border-line bg-faint px-4 py-2.5 text-[0.95rem] leading-relaxed">{children}</div>
    </div>
  )
}

export function Quest() {
  const [stage, setStage] = useState(() => (tourDone() ? STAGES.length : 0))
  const [won, setWon] = useState(false)
  const [xp, setXp] = useState(0)
  const [paid, setPaid] = useState(0) // XP the current stage actually paid (0 on a replay)
  const [{ game }] = useSettings()
  const done = stage >= STAGES.length

  // Stages call onWin from effects; the ref makes sure each stage pays out once.
  const [paidFor, setPaidFor] = useState(-1)
  const win = useCallback(() => {
    if (paidFor === stage) return
    setPaidFor(stage)
    setWon(true)
    // Counts as one answer; the stage XP is paid once per stage ever, so replays don't farm XP.
    recordActivity('practice', 1, 0)
    const got = tourDone() ? 0 : bonus(XP_PER_STAGE, 'quest:' + STAGES[stage].key)
    setPaid(got)
    setXp((x) => x + got)
    play('correct')
  }, [stage, paidFor])
  const replay = () => { setPaidFor(-1); setStage(0); setXp(0); setWon(false) }
  const next = () => {
    setWon(false)
    const n = stage + 1
    setStage(n)
    window.scrollTo({ top: 0, behavior: 'smooth' })
    if (n >= STAGES.length) {
      setRaw(TOUR_KEY, 'done')
      play('level')
      checkAchievements()
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <header>
        <h1 className="text-2xl font-bold">Navi's Quest <span lang="ja" className="font-display text-muted">ナビの冒険</span></h1>
        <p className="mt-1 text-sm text-muted">A two-minute game that shows you how 日本語ナビ works. No wrong moves: just try things.</p>
      </header>

      {/* Progress: one stone per stage */}
      <div className="flex items-center gap-2" aria-label={`Stage ${Math.min(stage + 1, STAGES.length)} of ${STAGES.length}`}>
        <ol className="flex flex-1 gap-1.5">
          {STAGES.map((s, i) => (
            <li key={s.key} title={s.title}
              className={`h-2.5 flex-1 rounded-full transition ${i < stage || (i === stage && won) ? 'bg-r-action' : i === stage ? 'bg-ink/40' : 'bg-line'}`} />
          ))}
        </ol>
        {game && <span className="shrink-0 rounded-full border border-line bg-card px-2.5 py-0.5 text-sm font-bold">{xp} XP</span>}
      </div>

      {!done ? (
        <section className="rounded-2xl border border-line bg-card p-4 sm:p-6">
          <p className="text-xs font-bold tracking-widest text-muted uppercase">Stage {stage + 1} of {STAGES.length}</p>
          <h2 className="mt-1 flex items-baseline gap-2 text-xl font-bold">
            {STAGES[stage].title} <span lang="ja" className="font-display text-base text-muted">{STAGES[stage].jp}</span>
          </h2>
          <div key={STAGES[stage].key} className="mt-4 space-y-4">{STAGES[stage].render({ onWin: win })}</div>
          {won && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-r-action/40 bg-r-action/10 px-4 py-3">
              <p>{game && <><b>+{paid} XP</b>{paid === 0 && <span className="text-muted"> (already earned)</span>} · </>}You learned: {STAGES[stage].skill}.</p>
              <button onClick={next} autoFocus className="rounded-full bg-ink px-5 py-2 text-card">
                {stage === STAGES.length - 1 ? 'Finish the quest →' : 'Next stage →'}
              </button>
            </div>
          )}
        </section>
      ) : (
        <Finish onReplay={replay} />
      )}
    </div>
  )
}

function Finish({ onReplay }: { onReplay: () => void }) {
  const paths: [string, string, string][] = [
    ['#/learn/', '学ぶ', 'Start the 10-step path: best for complete beginners'],
    ['#/', '検索', 'Look up anything: romaji, kana, kanji or English'],
    ['#/revise', '復習', 'Revise flashcards for a few minutes a day'],
    ['#/practice', '練習', 'Play quizzes and games'],
  ]
  return (
    <section className="rounded-2xl border border-line bg-card p-5 text-center sm:p-8">
      <p aria-hidden className="text-5xl">🧭</p>
      <h2 className="mt-2 text-2xl font-bold">Quest complete!</h2>
      <p className="mt-1 text-muted">You earned the <b className="text-ink">Navigator</b> badge. よくできました! (Well done!)</p>
      <div className="mt-6 grid gap-2 text-left sm:grid-cols-2">
        {paths.map(([href, jp, en]) => (
          <a key={href} href={href} className="rounded-2xl border border-line px-4 py-3 hover:border-ink">
            <span lang="ja" className="block font-display text-lg">{jp}</span>
            <span className="text-sm text-muted">{en}</span>
          </a>
        ))}
      </div>
      <p className="mt-5 text-sm text-muted">
        Want the details? Read the <a href="#/help" className="underline underline-offset-4">user manual</a> ·{' '}
        <button onClick={onReplay} className="underline underline-offset-4">Play again</button>
      </p>
    </section>
  )
}

/* ---------- Stage 1: type romaji ---------- */
function TypeStage({ onWin }: StageProps) {
  const [text, setText] = useState('')
  const [hit, setHit] = useState<{ word: string; kanji?: string; en: string } | null>(null)
  const c = convert(text)
  useEffect(() => {
    if (!c || c.incomplete || c.hiragana.length < 2) return
    let live = true
    lookup(c.hiragana).then((es) => {
      if (!live || !es[0]) return
      setHit({ word: c.hiragana, kanji: es[0].kanji[0], en: es[0].senses[0]?.gloss.slice(0, 2).join(', ') ?? '' })
    })
    return () => { live = false }
  }, [c?.hiragana, c?.incomplete]) // eslint-disable-line react-hooks/exhaustive-deps -- c is re-derived each render
  const found = hit && c && hit.word === c.hiragana ? hit : null
  useEffect(() => { if (found) onWin() }, [found, onWin])

  return (
    <>
      <Navi>Japanese has three scripts, but you only need English letters. Type <b>neko</b> (or any word you know, like <b>sushi</b>).</Navi>
      <input value={text} onChange={(e) => setText(e.target.value)} autoFocus placeholder="neko"
        autoCapitalize="off" autoCorrect="off" spellCheck={false}
        className="w-full rounded-2xl border border-line bg-paper px-4 py-3 text-xl outline-none focus:border-ink" />
      {c && (
        <div className="grid grid-cols-3 gap-2 text-center">
          {[['hiragana', c.hiragana], ['katakana', c.katakana], ['kanji', found?.kanji ?? '…']].map(([k, v]) => (
            <div key={k} className="rounded-xl border border-line p-2">
              <p className="text-[11px] font-bold tracking-widest text-muted uppercase">{k}</p>
              <p lang="ja" className="font-display text-2xl font-bold">{v}</p>
            </div>
          ))}
        </div>
      )}
      {found && <Navi mood="😺">That's <b lang="ja">{found.kanji ?? found.word}</b>: “{found.en}”. In the real search box this works for whole sentences, kanji and even English.</Navi>}
    </>
  )
}

/* ---------- Stage 2: colour roles ---------- */
const SENTENCE: { jp: string; role: keyof typeof ROLES; reading?: string }[] = [
  { jp: '私', role: 'topic', reading: 'わたし' }, { jp: 'は', role: 'particle' }, { jp: '毎朝', role: 'detail', reading: 'まいあさ' },
  { jp: 'パン', role: 'object' }, { jp: 'を', role: 'particle' }, { jp: '食べます', role: 'action', reading: 'たべます' },
]
const ASKS: { q: string; a: number; why: string }[] = [
  { q: 'Tap the ACTION: what happens?', a: 5, why: 'Green is the action. In Japanese the verb comes last.' },
  { q: 'Tap the OBJECT: what is eaten?', a: 3, why: 'Gold is the object, marked by the particle を right after it.' },
  { q: 'Tap the particle that marks the TOPIC.', a: 1, why: 'は marks the topic: “as for me…”. It is written は but said “wa”.' },
]
function ColourStage({ onWin }: StageProps) {
  const [n, setN] = useState(0)
  const [miss, setMiss] = useState<number | null>(null)
  const done = n >= ASKS.length
  useEffect(() => { if (done) onWin() }, [done, onWin])
  const tap = (i: number) => {
    if (done) return
    speak(SENTENCE[i].jp === 'は' ? 'わ' : SENTENCE[i].jp)
    if (i === ASKS[n].a) { play('correct'); setMiss(null); setN(n + 1) } else { play('wrong'); setMiss(i) }
  }
  return (
    <>
      <Navi>Every sentence is coloured by the job each word does. “I eat bread every morning.”</Navi>
      <p lang="ja" className="flex flex-wrap items-end justify-center gap-1 py-2 font-display text-3xl font-extrabold sm:text-4xl">
        {SENTENCE.map((w, i) => (
          <button key={i} onClick={() => tap(i)}
            className={`rounded-lg px-1 transition ${ROLES[w.role].text} ${w.role === 'particle' ? ROLES.particle.bg : ''} ${miss === i ? 'animate-pulse ring-2 ring-r-particle' : ''} ${ASKS.slice(0, n).some((a) => a.a === i) ? 'underline decoration-4 underline-offset-8' : ''}`}>
            {w.reading ? <ruby>{w.jp}<rt>{w.reading}</rt></ruby> : w.jp}
          </button>
        ))}
      </p>
      {!done ? (
        <p className="text-center text-lg font-bold">{ASKS[n].q}</p>
      ) : (
        <Navi mood="🕵️">Case closed! Blue = who/what, gold = object, green = action, violet = when/where, pink = particles.</Navi>
      )}
      {n > 0 && !done && <p className="text-center text-sm text-muted">✓ {ASKS[n - 1].why}</p>}
      {miss !== null && !done && <p className="text-center text-sm text-muted">Not that one: look at the colours. Hint: {ASKS[n].why.split('.')[0]}.</p>}
    </>
  )
}

/* ---------- Stage 3: listening ---------- */
const SOUNDS = [
  { jp: 'さかな', en: 'fish', icon: '🐟' }, { jp: 'たまご', en: 'egg', icon: '🥚' }, { jp: 'くるま', en: 'car', icon: '🚗' },
]
function ListenStage({ onWin }: StageProps) {
  const [target] = useState(() => Math.floor(Math.random() * SOUNDS.length))
  const [heard, setHeard] = useState(false)
  const [pick, setPick] = useState<number | null>(null)
  const voice = canSpeak && hasJapaneseVoice()
  const choose = (i: number) => {
    setPick(i)
    speak(SOUNDS[i].jp)
    if (i === target) onWin()
    else play('wrong')
  }
  return (
    <>
      <Navi>Everything Japanese in the app can be heard: tap a word, a sentence, or the 🔊 buttons. Listen, then pick what you heard.</Navi>
      <div className="text-center">
        <button onClick={() => { speak(SOUNDS[target].jp, !heard ? false : true); setHeard(true) }}
          className="rounded-full bg-ink px-6 py-3 text-lg text-card">🔊 {heard ? 'Again, slowly' : 'Play the word'}</button>
        {!voice && <p className="mt-2 text-xs text-muted">No Japanese voice found on this device. Pick “{SOUNDS[target].en}” to continue, and see the manual to add a voice.</p>}
      </div>
      <div className="grid grid-cols-3 gap-2">
        {SOUNDS.map((s, i) => (
          <button key={s.jp} onClick={() => choose(i)} disabled={!heard && voice}
            className={`rounded-2xl border-2 p-3 text-center transition disabled:opacity-40 ${pick === i ? (i === target ? 'border-r-action' : 'border-r-particle') : 'border-line hover:border-ink'}`}>
            <span aria-hidden className="block text-3xl">{s.icon}</span>
            <span lang="ja" className="block font-display text-xl font-bold">{s.jp}</span>
            <span className="text-xs text-muted">{s.en}</span>
          </button>
        ))}
      </div>
    </>
  )
}

/* ---------- Stage 4: politeness ---------- */
const POLITE = [
  { who: 'your boss', icon: '👔', a: 0 },
  { who: 'your best friend', icon: '🧑‍🤝‍🧑', a: 1 },
]
function PoliteStage({ onWin }: StageProps) {
  const [n, setN] = useState(0)
  const [wrong, setWrong] = useState(false)
  const done = n >= POLITE.length
  useEffect(() => { if (done) onWin() }, [done, onWin])
  const opts = [{ jp: '食べます', note: 'polite (ます form)' }, { jp: '食べる', note: 'casual (dictionary form)' }]
  const pick = (i: number) => {
    speak(opts[i].jp)
    if (i === POLITE[n].a) { play('correct'); setWrong(false); setN(n + 1) } else { play('wrong'); setWrong(true) }
  }
  return (
    <>
      <Navi>Japanese changes with who you talk to. The app shows every word from most polite to most casual.</Navi>
      {!done ? (
        <>
          <p className="text-center text-lg font-bold"><span aria-hidden>{POLITE[n].icon}</span> You're telling <u>{POLITE[n].who}</u> “I'll eat”. Which do you say?</p>
          <div className="grid grid-cols-2 gap-2">
            {opts.map((o, i) => (
              <button key={o.jp} onClick={() => pick(i)} className="rounded-2xl border-2 border-line p-4 hover:border-ink">
                <span lang="ja" className="block font-display text-2xl font-bold">{o.jp}</span>
                <span className="text-xs text-muted">{o.note}</span>
              </button>
            ))}
          </div>
          {wrong && <p className="text-center text-sm text-muted">{n === 0 ? 'With a boss, strangers or at work, use the polite ます form.' : 'With close friends and family the casual form sounds natural.'}</p>}
        </>
      ) : (
        <Navi mood="🙇">Exactly. Look for “Ways to say it” on any sentence to see every level, from keigo to slang.</Navi>
      )}
    </>
  )
}

/* ---------- Stage 5: flashcard ---------- */
function CardStage({ onWin }: StageProps) {
  const [flipped, setFlipped] = useState(false)
  const [graded, setGraded] = useState<string | null>(null)
  return (
    <>
      <Navi>Revise shows a card, you guess, then flip it. Say how well you knew it: the app brings it back just before you'd forget.</Navi>
      <button onClick={() => { setFlipped(true); play('flip'); speak('あ') }} aria-label="Flip the card"
        className="mx-auto grid h-44 w-44 place-items-center rounded-3xl border-2 border-line bg-paper shadow-sm transition hover:border-ink">
        {flipped ? <span className="text-center"><span lang="ja" className="block font-display text-6xl font-bold">あ</span><span className="text-2xl font-bold">a</span><span className="block text-xs text-muted">as in “father”</span></span>
          : <span><span lang="ja" className="block font-display text-7xl font-bold">あ</span><span className="text-xs text-muted">How do you read it? Tap to flip</span></span>}
      </button>
      {flipped && !graded && (
        <div className="grid grid-cols-4 gap-1.5 text-sm">
          {[['Again', 'in 1 min'], ['Hard', 'in 10 min'], ['Good', 'tomorrow'], ['Easy', 'in 4 days']].map(([g, when]) => (
            <button key={g} onClick={() => { setGraded(`${g}: you'll see it again ${when}.`); onWin() }}
              className="rounded-xl border border-line px-2 py-2 hover:border-ink"><b>{g}</b><span className="block text-xs text-muted">{when}</span></button>
          ))}
        </div>
      )}
      {graded && <Navi mood="🃏">{graded} A few minutes a day keeps your streak 🔥 alive.</Navi>}
    </>
  )
}

/* ---------- Stage 6: save a word ---------- */
function SaveStage({ onWin }: StageProps) {
  const [saved, setSaved] = useState(false)
  return (
    <>
      <Navi>Found a word you like? Tap ☆ to put it in your word bag. Saved words get their own flashcards in Revise.</Navi>
      <div className="flex items-center justify-center gap-4 rounded-2xl border border-line p-4" onClickCapture={() => { if (!saved) { setSaved(true); setTimeout(onWin, 0) } }}>
        <span>
          <span lang="ja" className="block font-display text-4xl font-bold"><ruby>猫<rt>ねこ</rt></ruby></span>
          <span className="text-sm text-muted">neko · cat</span>
        </span>
        <SaveWord jp="猫" reading="ねこ" en="cat" />
      </div>
      {saved && <Navi mood="🎒">Saved! Find it any time under My words (単語帳) on the home screen.</Navi>}
    </>
  )
}
