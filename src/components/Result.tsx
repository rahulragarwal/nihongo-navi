import { useState } from 'react'
import type { Entry } from '../data/samples'
import { splitMora, type Conversion } from '../lib/romaji'
import { Speak } from './Speak'
import { SaveWord } from './mywords/SaveWord'
import { PitchGraph } from './learn/MoreTopics'
import { UsageMeter } from './UsageMeter'
import { useSound, useT } from '../lib/i18n'
import { useSettings } from '../lib/settings'
import { speak } from '../lib/speech'

function Copy({ text }: { text: string }) {
  const t = useT()
  const [done, setDone] = useState(false)
  return (
    <button type="button"
      onClick={async () => { try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1200) } catch { /* blocked */ } }}
      aria-label={done ? t('Copied') : `${t('Copy')} ${text}`}
      className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full px-2 text-xs text-muted hover:text-ink sm:min-h-8 sm:min-w-0">
      <span aria-live="polite">{done ? t('Copied') : t('Copy')}</span>
    </button>
  )
}

type Props = {
  conv: Conversion
  entry?: Entry
  /** Hand-written preview entry (says "hand-checked example"). */
  sample?: boolean
  status?: 'loading' | 'none'
  /** Pitch accent number and the reading it applies to. */
  accent?: number
  reading?: string
}

/** Friendlier part-of-speech names, with a short explanation for the ones beginners trip on. */
const POS: [RegExp, string, string][] = [
  [/verb \(ichidan\)/, 'ru-verb (ichidan)', 'Ru-verbs end in -iru or -eru and are the easy group: drop る and add the ending (食べる → 食べます, 食べない).'],
  [/verb \(godan\)/, 'u-verb (godan)', 'U-verbs change their last sound before an ending (飲む → 飲みます, 飲まない). Most verbs are in this group.'],
  [/verb \(する\)/, 'する verb', 'Works like する "to do": 勉強する → 勉強します.'],
  [/noun \(\+する\)/, 'noun (+ する)', 'A noun that becomes a verb with する: 勉強 "study" → 勉強する "to study".'],
  [/な-adjective/, 'な-adjective', 'Adds な before a noun (静かな部屋) and uses です / だ at the end of a sentence.'],
  [/い-adjective/, 'い-adjective', 'Ends in い and changes it for other forms: 高い → 高くない, 高かった.'],
  [/の-adjective/, 'の-adjective', 'A noun that describes another noun with の: 本当の話.'],
]

const KANA_USUAL = /usually written in|almost always written in|loanword|written in katakana|kana only/i
const isKatakana = (s: string) => /^[ァ-ヺー・\s]+$/.test(s)

/** Asks once whether results should be read aloud (off by default). */
function AutoSpeakAsk({ text }: { text: string }) {
  const t = useT()
  const [, set] = useSettings()
  const KEY = 'nihongo-navi:askedAutoSpeak'
  const [asked, setAsked] = useState(() => { try { return !!localStorage.getItem(KEY) } catch { return true } })
  if (asked) return null
  const answer = (yes: boolean) => {
    try { localStorage.setItem(KEY, yes ? 'yes' : 'no') } catch { /* private mode */ }
    set({ autoSpeak: yes })
    setAsked(true)
    if (yes) speak(text)
  }
  return (
    <span role="group" aria-label={t('Read results aloud?')} className="inline-flex flex-wrap items-center gap-1.5 rounded-full bg-faint py-1 pr-1 pl-3 text-sm">
      {t('Read results aloud?')}
      <button type="button" onClick={() => answer(true)} className="min-h-11 rounded-full bg-ink px-3 text-card sm:min-h-8">{t('Yes')}</button>
      <button type="button" onClick={() => answer(false)} className="min-h-11 rounded-full border border-line bg-card px-3 hover:border-ink sm:min-h-8">{t('No')}</button>
    </span>
  )
}

const link = 'inline-flex min-h-11 items-center gap-1 rounded-full border border-line bg-card px-3 text-sm hover:border-ink sm:min-h-8'

export function Result({ conv, entry, sample, status, accent, reading }: Props) {
  const sound = useSound()
  const t = useT()
  const [showSounds, setShowSounds] = useState(false)
  const [explain, setExplain] = useState(false)
  const units = splitMora(conv.hiragana.replace(/\s+/g, ''))
  const tricky = [...new Map(units.filter((u) => u.note).map((u) => [u.note, u])).values()]

  // Lead with the way the word is usually written; the other scripts go on a small "also written" line.
  const loan = isKatakana(entry?.key ?? '') || /loanword/.test(entry?.pos ?? '') || isKatakana(conv.input)
  const kana = loan ? conv.katakana : conv.hiragana
  const otherKana = loan ? conv.hiragana : conv.katakana
  const kanjiUsual = !!entry?.kanji && !KANA_USUAL.test(entry.kanjiNote ?? '')
  const main = kanjiUsual ? entry!.kanji! : kana
  const also = [kanjiUsual ? null : entry?.kanji, otherKana].filter((x): x is string => !!x && x !== main && x !== kana)
  const pos = entry ? POS.find(([re]) => re.test(entry.pos)) : undefined
  const posLabel = entry ? (pos ? entry.pos.replace(pos[0], pos[1]) : entry.pos) : ''
  const note = entry ? entry.kanjiNote : status === 'loading' ? t('Looking up…') : conv.incomplete ? t('Keep typing…') : status === 'none' ? t('No dictionary match') : undefined

  return (
    <section className="rounded-2xl border border-line bg-card p-4 sm:p-6">
      {conv.incomplete && (
        <p className="mb-4 rounded-lg bg-faint px-3 py-2 text-sm text-muted">
          Some letters aren't a full sound yet; keep typing. For ん before a vowel, type <b className="text-ink">n'</b> (kin'en → きんえん).
        </p>
      )}

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-x-2">
            <span lang="ja" className={`font-display font-extrabold break-all ${sizeFor(main)}`}>{main}</span>
            <Copy text={main} />
          </p>
          <p className="mt-1 text-base">
            {main !== kana && <span lang="ja" className="mr-2 font-display text-lg">{kana}</span>}
            <span className="text-muted">{t('romaji')}</span> <b className="text-ink">{sound(conv.romaji)}</b>
          </p>
        </div>
        {entry && <SaveWord jp={entry.kanji ?? entry.key} reading={entry.key} en={entry.meaning} />}
      </div>

      {entry && <p className="mt-3 text-xl font-bold">{entry.meaning}</p>}
      {entry && (
        <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-muted">
          {pos
            ? <button type="button" onClick={() => setExplain(!explain)} aria-expanded={explain}
                className="inline-flex min-h-11 items-center gap-1 underline decoration-dotted underline-offset-4 hover:text-ink sm:min-h-0">
                {posLabel}<span aria-hidden className="grid h-4 w-4 place-items-center rounded-full border border-current text-[10px]">?</span>
              </button>
            : <span>{posLabel}</span>}
          {sample && <span title={t('Hand-picked example with hand-written sentences')}>· {t('hand-checked example')}</span>}
        </p>
      )}
      {explain && pos && <p className="mt-1 rounded-lg bg-faint px-3 py-2 text-sm">{pos[2]}</p>}

      {(also.length > 0 || note) && (
        <p className="mt-2 text-sm text-muted">
          {also.length > 0 && <>{t('Also written')} <span lang="ja" className="font-display text-base text-ink">{also.join(' · ')}</span></>}
          {also.length > 0 && note && ' · '}
          {note}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
        <Speak text={entry?.kanji ?? conv.hiragana} size="sm" labels />
        {entry && <AutoSpeakAsk text={entry.kanji ?? conv.hiragana} />}
        {entry?.kanji && /[一-龯]/.test(entry.kanji) && (
          <a href={`#/write/${encodeURIComponent(entry.kanji.match(/[一-龯]/)![0])}`} className={link}><span aria-hidden>✎</span> {t('Write it')}</a>
        )}
        {entry && /verb|adjective/.test(entry.pos) && (
          <a href={`#/learn/conjugation/${encodeURIComponent(entry.kanji ?? conv.hiragana)}`} className={link}>{t('All forms')} <span aria-hidden>→</span></a>
        )}
        <button type="button" onClick={() => setShowSounds(!showSounds)} aria-expanded={showSounds} className={link}>
          {showSounds ? t('Hide sounds') : t('Break into sounds')}
        </button>
      </div>

      {showSounds && (
        <div className="mt-3">
          <ol className="flex flex-wrap gap-1.5">
            {units.map((u, i) => (
              <li key={i} title={u.note}
                className={`flex min-w-11 flex-col items-center rounded-lg border px-2 py-1 ${u.note ? 'border-ink/40' : 'border-line'}`}>
                <span lang="ja" className="font-display text-xl font-extrabold">{u.kana}</span>
                <span className="text-[11px] text-muted">{sound(u.romaji)}</span>
              </li>
            ))}
          </ol>
          {tricky.length > 0 && (
            <ul className="mt-2 space-y-0.5 text-sm text-muted">
              {tricky.map((u) => <li key={u.note}><b lang="ja" className="font-display text-ink">{u.kana}</b> {u.note}</li>)}
            </ul>
          )}
        </div>
      )}

      {accent !== undefined && reading && (
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line pt-4">
          <span className="text-xs font-bold tracking-widest text-muted uppercase">{t('Pitch')}</span>
          <PitchGraph kana={reading} accent={accent} />
          <a href="#/learn/pitch" className="inline-flex min-h-11 items-center text-sm text-muted underline underline-offset-4 hover:text-ink sm:min-h-0">{t('What is pitch accent?')}</a>
        </div>
      )}

      {entry && <div className="mt-5 border-t border-line pt-4"><UsageMeter entry={entry} /></div>}
    </section>
  )
}

/** Shrink long words so they stay on one line on phones. */
function sizeFor(text: string) {
  const n = [...text].length
  if (n <= 4) return 'text-5xl sm:text-6xl'
  if (n <= 6) return 'text-4xl sm:text-5xl'
  if (n <= 9) return 'text-3xl sm:text-4xl'
  return 'text-2xl sm:text-3xl'
}
