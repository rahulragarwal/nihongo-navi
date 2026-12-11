import { useEffect, useRef } from 'react'
import { ROLES } from '../../data/roles'
import { soundOf } from '../../lib/romaji'
import type { Analysis, Word } from '../../lib/sentence'
import { play } from '../../lib/sfx'
import { canSpeak, speak } from '../../lib/speech'
import { Ruby } from '../practice/ui'
import { Translation } from '../tutor/Translation'
import { rubyReading, shown, type Sentence } from './text'

const ICON = 'grid h-11 min-w-11 place-items-center rounded-full border border-line bg-card px-2 text-sm hover:border-ink sm:h-8 sm:min-w-8'

/** One sentence of the reader: coloured, tappable words, plus listen and translate buttons. */
export function ReadSentence({ s, a, furigana, picked, onPick, translate, showEn, onToggleEn }: {
  s: Sentence
  a?: Analysis
  furigana: boolean
  picked: number | null
  onPick: (i: number | null) => void
  translate: boolean
  showEn: boolean
  onToggleEn: () => void
}) {
  const text = s.body + s.end
  const word = a && picked !== null ? a.words[picked] : undefined

  return (
    <div className="group py-1.5">
      <div className="flex items-start gap-2">
        <p lang="ja" className="min-w-0 flex-1 font-display text-2xl leading-[2.1] font-bold sm:text-[1.7rem]">
          {a ? a.words.map((w, i) => {
            const btn = (
              <button key={i} type="button" onClick={() => { play('tap'); speak(shown(w)); onPick(picked === i ? null : i) }}
                aria-expanded={picked === i} title={w.gloss}
                className={`${ROLES[w.role].text} rounded-md px-px transition-colors hover:bg-faint ${picked === i ? 'bg-faint ring-2 ring-ink/30' : ''}`}>
                <Ruby jp={shown(w)} reading={rubyReading(w)} show={furigana} />
              </button>
            )
            // Keep the closing 。！？ on the same line as the last word.
            return i === a.words.length - 1 && s.end
              ? <span key={i} className="whitespace-nowrap">{btn}<span className="text-r-mark">{s.end}</span></span>
              : btn
          }) : <span className="text-muted">{s.body}<span className="text-r-mark">{s.end}</span></span>}
          {a && !a.words.length && <span className="text-r-mark">{s.end}</span>}
        </p>
        <div className="flex shrink-0 gap-1 pt-1.5">
          {canSpeak && (
            <button type="button" onClick={() => speak(text)} aria-label={`Listen: ${text}`} title="Listen to this sentence" className={ICON}>🔊</button>
          )}
          {translate && (
            <button type="button" onClick={() => { play('tap'); onToggleEn() }} aria-pressed={showEn} title="English translation"
              className={`${ICON} font-bold ${showEn ? 'border-ink' : 'text-muted'}`}>EN</button>
          )}
        </div>
      </div>
      {word && <WordPopover w={word} onClose={() => onPick(null)} />}
      {showEn && <div className="mt-1"><Translation text={text} quiet /></div>}
    </div>
  )
}

/** Details for a tapped word, shown right under its sentence. */
function WordPopover({ w, onClose }: { w: Word; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    ref.current?.focus()
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [w, onClose])

  const jp = shown(w)
  const look = w.baseJp ?? (w.entry ? w.jp : jp)
  const color = ROLES[w.role].text.split(' ')[0]
  // Readings of conjugated kanji words can still hold kanji; only show clean kana.
  const kana = /^[\u3040-\u30ffー]+$/.test(w.reading) ? w.reading : ''
  const romaji = kana ? soundOf(jp, kana, w.kind === 'particle' ? 'particle' : undefined) : ''

  return (
    <div ref={ref} tabIndex={-1} role="dialog" aria-label={`About ${jp}`}
      className="relative mt-1 mb-2 max-w-md rounded-2xl border border-line bg-card p-4 shadow-lg outline-none">
      <button type="button" onClick={onClose} aria-label="Close" className="absolute top-2 right-2 grid h-11 w-11 place-items-center rounded-full text-muted hover:text-ink sm:h-8 sm:w-8">✕</button>
      <p lang="ja" className={`pr-10 font-display text-3xl font-extrabold ${color}`}>
        <Ruby jp={jp} reading={rubyReading(w)} />
      </p>
      <p className="mt-1 text-sm">
        {kana && kana !== jp && <span lang="ja" className="font-display">{kana}</span>}
        {romaji && <span className="text-muted">{kana !== jp && ' · '}{romaji}</span>}
        <span className={`ml-2 text-[10px] font-bold tracking-wide uppercase ${color}`}>{w.kind === 'particle' ? 'particle' : ROLES[w.role].label}</span>
      </p>
      <p className="mt-2 text-ink">{w.gloss || <span className="text-muted">No meaning found.</span>}</p>
      {w.forms && <p lang="ja" className="mt-1 text-xs text-muted">{w.forms}</p>}
      {w.short && <p className="mt-1 text-xs">short for <b lang="ja" className="font-display">{w.short.full}</b></p>}
      <div className="mt-3 flex flex-wrap gap-2 text-sm">
        {canSpeak && (
          <button type="button" onClick={() => speak(jp)} className="min-h-11 rounded-full border border-line bg-card px-3 py-1 hover:border-ink sm:min-h-0">🔊 Listen</button>
        )}
        {canSpeak && (
          <button type="button" onClick={() => speak(jp, true)} className="min-h-11 rounded-full border border-line bg-card px-3 py-1 hover:border-ink sm:min-h-0">🐢 Slowly</button>
        )}
        {w.kind !== 'unknown' && (
          <a href={`#/word/${encodeURIComponent(look)}`} onClick={() => play('open')}
            className="inline-flex min-h-11 items-center rounded-full bg-ink px-3 py-1 text-card sm:min-h-0">Open in dictionary →</a>
        )}
      </div>
    </div>
  )
}
