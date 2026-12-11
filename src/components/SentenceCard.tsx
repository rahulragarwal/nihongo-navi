import { useEffect, useMemo, useState } from 'react'
import { PARTICLES } from '../data/particles'
import { ROLES } from '../data/roles'
import { SCENES, type Seg, type Sentence } from '../data/samples'
import { furigana } from '../lib/furigana'
import { LEVELS } from '../data/samples'
import { waysFor, type Way } from '../data/ways'
import { orders, SLOTS, toChunks } from '../lib/order'
import { soundOf } from '../lib/romaji'
import { useSound } from '../lib/i18n'
import { glossOf, shortGloss } from '../lib/gloss'
import { glossFor } from '../lib/sentence'
import { toHiragana, toRomaji } from 'wanakana'
import { speak } from '../lib/speech'
import { knowsReading } from '../lib/known'
import { play } from '../lib/sfx'
import { Speak } from './Speak'

export type Mode = 'full' | 'order' | 'drop' | 'spoken' | 'ways'

type Props = { s: Sentence; mode: Mode; readings: boolean; romaji?: boolean; meanings?: boolean; ways?: Way[] }

/** The sentence as labelled blocks; the verb always closes it. */
function OrderView({ s, readings, romaji }: { s: Sentence; readings: boolean; romaji?: boolean }) {
  const sound = useSound()
  const all = useMemo(() => orders(toChunks(s.segs)), [s])
  const [n, setN] = useState(0)
  const chunks = all[n % all.length]
  const canShuffle = s.shuffle && all.length > 1
  const before = chunks.length > 1 ? chunks[chunks.length - 2] : null
  const topicMoved = n > 0 && chunks.findIndex((c) => c.slot === 'topic') > (chunks[0].slot === 'call' ? 1 : 0)

  return (
    <div className="mt-4">
      <ol className="flex flex-wrap items-stretch gap-x-1 gap-y-2">
        {chunks.map((c, i) => {
          const r = ROLES[SLOTS[c.slot].role]
          return (
            <li key={c.text} className="flex items-center gap-1">
              <div className={`rounded-xl border-2 border-current/25 px-2.5 pt-1 pb-1.5 ${r.text}`}>
                <p className="text-[11px] font-bold tracking-wide uppercase">{SLOTS[c.slot].label}</p>
                <p lang="ja" className="font-display text-xl font-extrabold whitespace-nowrap sm:text-2xl">
                  {c.parts.map((g, j) => (
                    <span key={j} className={ROLES[g.role].text}><Ruby jp={g.jp} reading={g.reading} show={readings} /></span>
                  ))}
                </p>
                {romaji && <p className="font-sans text-xs font-medium text-muted">{sound(c.parts.map((g) => soundOf(g.jp, g.reading, g.role)).filter(Boolean).join(' '))}</p>}
              </div>
              {i < chunks.length - 1 && <span aria-hidden className="text-muted">→</span>}
            </li>
          )
        })}
      </ol>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        {canShuffle ? (
          <button onClick={() => setN(n + 1)} className="rounded-full border border-line px-3 py-1 hover:border-ink">
            ↻ Try another order <span className="text-muted">({(n % all.length) + 1}/{all.length})</span>
          </button>
        ) : (
          <span className="text-muted">This sentence sounds natural only in this order.</span>
        )}
        <span className="text-muted">
          {n % all.length === 0
            ? 'Most natural order.'
            : <>Still correct: only the verb must stay last. The focus moves to <b lang="ja" className="font-display text-ink">{before?.text}</b>, the part just before the verb.</>}
          {topicMoved && ' A は topic later in the sentence sounds unusual; it normally comes first.'}
        </span>
      </div>
    </div>
  )
}

function particleMeaning(jp: string) {
  return PARTICLES.find((p) => p.mark === jp)?.role
}

/** Indexes of segments grouped so punctuation never wraps away from the word before it. */
function groupSegs(segs: Seg[]): number[][] {
  const groups: number[][] = []
  segs.forEach((g, i) => {
    if (g.role === 'mark' && groups.length) groups[groups.length - 1].push(i)
    else groups.push([i])
  })
  return groups
}

/** Short meanings for every part, looked up when not written into the sentence data. */
function useGlosses(segs: Seg[], on: boolean): string[] | null {
  const [res, setRes] = useState<{ segs: Seg[]; g: string[] } | null>(null)
  useEffect(() => {
    if (!on) return
    let live = true
    Promise.all(segs.map((g) => // en: '' from the data means "no confident meaning": show nothing rather than guess a homophone
      (g.en !== undefined && g.role !== 'particle' ? Promise.resolve(g.en ? shortGloss(g.en) : '') : g.role === 'particle' || g.role === 'mark' ? glossOf(g.jp, g.reading, g.role) : glossFor(g.jp, g.reading).then(shortGloss))))
      .then((g) => { if (live) setRes({ segs, g }) })
    return () => { live = false }
  }, [segs, on])
  return on && res?.segs === segs ? res.g : null
}

/** Meaning under a word; an empty slot keeps the line level. */
function Gloss({ text }: { text: string }) {
  return <span title={text} className="pointer-events-none mb-0.5 h-4 max-w-[8rem] truncate px-px font-sans text-xs leading-4 font-normal whitespace-nowrap text-muted">{text}</span>
}

/** Romaji under a word; an empty slot keeps the line level. */
function Sound({ text }: { text: string }) {
  const sound = useSound()
  text = sound(text)
  return <span className="pointer-events-none mb-0.5 h-4 font-sans text-xs leading-4 font-medium whitespace-nowrap text-muted">{text}</span>
}

function Ruby({ jp, reading, show }: { jp: string; reading?: string; show: boolean }) {
  // Readings fade away for words and kanji you already know (Settings).
  if (!reading || !show || knowsReading(jp)) return <>{jp}</>
  return <>{furigana(jp, reading).map((p, i) => (p.rt ? <ruby key={i}>{p.text}<rt>{p.rt}</rt></ruby> : <span key={i}>{p.text}</span>))}</>
}

/** The same sentence from most formal to most casual. */
function WaysView({ s, readings, romaji, list }: { s: Sentence; readings: boolean; romaji?: boolean; list?: Way[] }) {
  const sound = useSound()
  const ways = list ?? waysFor(s)
  const english = s.en.map((p) => (typeof p === 'string' ? p : p[1] === 'implied' ? p[0].replace(/[()]/g, '') : p[0])).join('')
  return (
    <div>
      {english && <p className="text-lg font-medium">{english}</p>}
      <p className="mt-0.5 text-sm text-muted">{ways.length} ways to say it, from most formal to most casual.</p>
      <ol className="mt-3 divide-y divide-line">
        {ways.map((w, i) => (
          <li key={i} className="grid grid-cols-[4.75rem_1fr] gap-x-3 py-3 sm:grid-cols-[6rem_1fr]">
            <div className="pt-1">
              <span className="text-xs font-bold text-muted">{LEVELS[w.level]}</span>
              <div className="mt-1.5 flex h-1 gap-0.5" aria-hidden>
                {[0, 1, 2, 3, 4].map((n) => <span key={n} className={`flex-1 rounded-full ${n < FORMALITY[w.level] ? 'bg-ink' : 'bg-line'}`} />)}
              </div>
            </div>
            <div className="min-w-0">
              <div className="flex items-start justify-between gap-2">
                <p lang="ja" className="font-display text-xl font-extrabold sm:text-2xl">{w.jp}</p>
                <Speak text={w.jp} size="sm" />
              </div>
              {readings && <p lang="ja" className="text-sm text-muted">{w.reading}</p>}
              {romaji && <p className="text-sm text-muted">{sound((w.reading || w.jp).split(' ').map((b) => PARTICLE_SOUND[b] ?? toRomaji(b)).join(' '))}</p>}
              {w.en && <p className="mt-0.5 text-sm italic">"{w.en}"</p>}
              <p className="mt-1 text-sm text-muted">{w.note}</p>
              <p className="mt-1.5 flex flex-wrap gap-1">
                {w.scenes.map((k) => (
                  <span key={k} className="rounded-full bg-faint px-2 py-0.5 text-[11px] text-muted"><span aria-hidden>{SCENES[k].icon}</span> {SCENES[k].label}</span>
                ))}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}

/** Particles said differently from how they are written. */
const PARTICLE_SOUND: Record<string, string> = { は: 'wa', を: 'o', へ: 'e' }

/** How many of 5 formality bars to fill. */
const FORMALITY: Record<string, number> = { formal: 5, respect: 5, humble: 5, polite: 4, plain: 2, rough: 1 }

export function SentenceCard({ s, mode, readings, romaji = false, meanings = false, ways }: Props) {
  const sound = useSound()
  const glosses = useGlosses(s.segs, meanings && mode !== 'ways' && mode !== 'order')
  const [active, setActive] = useState<number | null>(null)
  const activeSeg = active !== null ? s.segs[active] : null
  const activeId = activeSeg?.id

  const changes = s.segs.filter((g) => g.spoken)
  const keeps = s.segs.filter((g) => g.keep)
  const hasSpoken = changes.length > 0
  const scenes = mode === 'spoken' && s.spokenScenes ? s.spokenScenes : s.scenes

  // Tapping a part selects it and reads it aloud (particles by their sound: は → わ).
  const toggle = (i: number) => {
    const g = s.segs[i]
    if (g && g.role !== 'mark') {
      const said = mode === 'spoken' && g.spoken && 'to' in g.spoken ? g.spoken.to : g.jp
      play('tap')
      speak(g.role === 'particle' ? toHiragana(soundOf(said, undefined, 'particle') || said) : said)
    }
    setActive(active === i ? null : i)
  }

  if (mode === 'ways') {
    return <article className="rounded-2xl border border-line bg-card p-4 sm:p-6"><WaysView s={s} readings={readings} romaji={romaji} list={ways} /></article>
  }

  const fullText = s.segs.map((g) => g.jp).join('')
  const spokenText = s.segs.map((g) => (g.spoken ? ('drop' in g.spoken ? '' : g.spoken.to) : g.jp)).join('')

  const renderSeg = (g: Seg, i: number) => {
    const r = ROLES[g.role]
    const isActive = active === i || (activeId !== undefined && g.id === activeId)
    const dropped = g.spoken && 'drop' in g.spoken
    const changed = g.spoken && 'to' in g.spoken ? g.spoken.to : null

    if (mode === 'spoken') {
      if (dropped) return null
      if (changed) {
        const reading = g.spoken && 'to' in g.spoken ? g.spoken.reading : undefined
        return (
          <span key={i} className={`relative inline-flex flex-col items-center ${romaji || meanings ? 'mx-[3px]' : ''}`}>
            <button onClick={() => toggle(i)} onMouseEnter={() => setActive(i)}
              className={`rounded-md px-0.5 transition ${r.text} ${isActive ? r.bg : ''}`}>
              <Ruby jp={changed} reading={reading} show={readings} />
            </button>
            {romaji && <Sound text={soundOf(changed, reading, g.role)} />}
            {meanings && <Gloss text={/^[、。？]$/.test(changed) ? '' : glosses?.[i] ?? ''} />}
          </span>
        )
      }
    }

    const struck = mode === 'drop' && dropped
    const marked = mode === 'drop' && (dropped || changed || g.keep)

    return (
      <span key={i} className={`relative inline-flex flex-col items-center ${(romaji || meanings) && g.role !== 'mark' ? 'mx-[3px]' : ''}`}>
        <button onClick={() => toggle(i)} onMouseEnter={() => setActive(i)}
          className={`rounded-md px-0.5 transition ${r.text} ${isActive ? r.bg : ''} ${struck ? 'line-through decoration-2 opacity-35' : ''} ${mode === 'drop' && changed ? 'underline decoration-dotted decoration-2 underline-offset-8' : ''} ${mode === 'drop' && g.keep ? 'outline-2 outline-dashed outline-offset-2 outline-current' : ''}`}>
          <Ruby jp={g.jp} reading={g.reading} show={readings} />
        </button>
        {romaji && <Sound text={soundOf(g.jp, g.reading, g.role)} />}
        {meanings && <Gloss text={glosses?.[i] ?? ''} />}
        {/* Every part gets the label slot in this mode so the line stays level */}
        {mode === 'drop' && (
          <span className="pointer-events-none mt-1 h-3 font-sans text-[11px] leading-none font-bold whitespace-nowrap text-muted">
            {marked ? (dropped ? 'drop' : changed ? `→ ${changed}` : 'keep') : ''}
          </span>
        )}
      </span>
    )
  }

  return (
    <article className="rounded-2xl border border-line bg-card p-4 sm:p-6" onMouseLeave={() => setActive(null)}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {scenes.map((k) => (
            <span key={k} className="rounded-full bg-faint px-2.5 py-0.5 text-xs text-muted">
              <span aria-hidden>{SCENES[k].icon}</span> {SCENES[k].label}
            </span>
          ))}
        </div>
        <Speak text={mode === 'spoken' ? spokenText : fullText} size="sm" />
      </div>

      {/* Japanese line, or the sentence split into ordered blocks */}
      {mode === 'order' ? (
        <OrderView s={s} readings={readings} romaji={romaji} />
      ) : (
        <p lang="ja" className={`mt-4 flex flex-wrap items-end gap-y-1 font-display text-2xl font-extrabold sm:text-3xl ${romaji || meanings ? 'gap-y-2 leading-[1.7]' : 'leading-[2]'} ${readings ? 'pt-1' : ''}`}>
          {groupSegs(s.segs).map((group) => (
            <span key={group[0]} className="inline-flex items-end whitespace-nowrap">{group.map((i) => renderSeg(s.segs[i], i))}</span>
          ))}
        </p>
      )}

      {/* English line: same colours as the Japanese parts */}
      {s.en.length > 0 && <p className="mt-2 text-lg leading-relaxed">
        {s.en.map((p, i) => {
          if (typeof p === 'string') return <span key={i} className="text-muted">{p}</span>
          const [text, id] = p
          // In spoken mode a part whose Japanese was dropped is only understood, not said.
          const goneInSpeech = mode === 'spoken' && s.segs.filter((g) => g.id === id).every((g) => g.spoken && 'drop' in g.spoken)
          if (id === 'implied' || goneInSpeech) {
            return <span key={i} title="Not said in Japanese: understood from context"
              className="text-muted underline decoration-dashed underline-offset-4">{text}</span>
          }
          const seg = s.segs.find((g) => g.id === id)
          const r = seg ? ROLES[seg.role] : ROLES.mark
          const on = activeId === id
          const idx = s.segs.findIndex((g) => g.id === id)
          return (
            <button key={i} onClick={() => toggle(idx)} onMouseEnter={() => setActive(idx)}
              className={`rounded px-0.5 font-medium transition ${r.text} ${on ? r.bg : ''}`}>{text}</button>
          )
        })}
      </p>}

      {/* Detail of the tapped part */}
      <div className="mt-4 min-h-12 rounded-xl bg-faint px-3 py-2 text-sm">
        {activeSeg ? (
          <p>
            <span lang="ja" className={`font-display text-base font-extrabold ${ROLES[activeSeg.role].text}`}>{activeSeg.jp}</span>
            {activeSeg.reading && <span className="ml-1.5 text-muted">{activeSeg.reading}</span>}
            {soundOf(activeSeg.jp, activeSeg.reading, activeSeg.role) && <span className="ml-1.5 text-muted italic">{sound(soundOf(activeSeg.jp, activeSeg.reading, activeSeg.role))}</span>}
            <span className="mx-1.5 text-line">|</span>
            <span className="font-medium">{activeSeg.en ?? (activeSeg.role === 'particle' ? particleMeaning(activeSeg.jp) : activeSeg.role === 'mark' ? 'punctuation' : glosses?.[active!] ?? '')}</span>
            <span className="ml-2 text-muted">· {ROLES[activeSeg.role].label}</span>
            {activeSeg.spoken && <span className="mt-1 block text-muted">Spoken: {activeSeg.spoken.why}</span>}
            {activeSeg.keep && <span className="mt-1 block text-muted">{activeSeg.keep}</span>}
          </p>
        ) : (
          <p className="text-muted">Tap or hover any part to see what it means.</p>
        )}
      </div>

      {/* What changes when speaking */}
      {mode === 'drop' && (
        <ul className="mt-3 space-y-1.5 text-sm">
          {changes.map((g, i) => (
            <li key={i} className="flex gap-2">
              <span lang="ja" className={`shrink-0 font-display font-extrabold ${ROLES[g.role].text} ${g.spoken && 'drop' in g.spoken ? 'line-through' : ''}`}>
                {g.jp}{g.spoken && 'to' in g.spoken ? ` → ${g.spoken.to}` : ''}
              </span>
              <span className="text-muted">{g.spoken!.why}</span>
            </li>
          ))}
          {keeps.map((g, i) => (
            <li key={`k${i}`} className="flex gap-2">
              <span lang="ja" className={`shrink-0 font-display font-extrabold ${ROLES[g.role].text}`}>{g.jp} stays</span>
              <span className="text-muted">{g.keep}</span>
            </li>
          ))}
          {!hasSpoken && s.stays && <li className="text-muted">{s.stays}</li>}
        </ul>
      )}
      {mode === 'spoken' && !hasSpoken && s.stays && <p className="mt-3 text-sm text-muted">{s.stays}</p>}
    </article>
  )
}
