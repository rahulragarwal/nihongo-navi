import { useEffect, useState } from 'react'
import type { Entry } from '../data/samples'
import { getSentences, type DictEntry, type DictSentence } from '../lib/dictionary'
import { COPULA_FORMS, findWord, formsOf, tokens } from '../lib/sentence'
import { convert, type Conversion } from '../lib/romaji'
import { Result } from './Result'
import { Sentences } from './Sentences'
import { SentenceView } from './SentenceView'
import { trySplit } from '../lib/segment'
import { useAutoSpeak } from '../lib/speech'
import { looksEnglish } from '../lib/english'
import { EnglishView } from './EnglishView'

/** Fetch something for `key`; `data` is undefined while the answer for this key is still loading. */
function useAsync<T>(key: string, load: (key: string) => Promise<T>): T | undefined {
  const [res, setRes] = useState<{ key: string; data: T } | null>(null)
  useEffect(() => {
    let live = true
    load(key).then((data) => { if (live) setRes({ key, data }) })
    return () => { live = false }
  }, [key, load])
  return res && res.key === key ? res.data : undefined
}

const splitOne = (t: string) => (t ? trySplit(t) : Promise.resolve(null))

const sentencesFor = (ids: string) => (ids ? getSentences(ids.split(',').slice(0, 6)) : Promise.resolve([] as DictSentence[]))

/** Shape a dictionary entry like the hand-written samples so the same components can show it. */
function toEntry(d: DictEntry): Entry {
  const kanji = d.kanji[0] ?? null
  return {
    key: d.kana[0],
    kanji,
    kanjiNote: kanji && d.usuallyKana ? `Usually written in kana: ${d.kana[0]}` : kanji ? undefined : 'Written in kana only',
    meaning: d.senses[0]?.gloss.slice(0, 3).join('; ') ?? '',
    pos: d.pos,
    forms: [],
    register: d.register,
    common: d.common,
    sentences: [],
  }
}

export function DictView({ conv, onGuide }: { conv: Conversion; onGuide: () => void }) {
  // English ("where is the station"): find the Japanese for it.
  const english = !conv.hasKanji && looksEnglish(conv.input)
  // Several words typed, or Japanese without spaces that splits into words: read it as a sentence.
  const several = tokens(conv.input).length > 1
  const split = useAsync(several || english ? '' : conv.input.trim(), splitOne)
  if (english) return <EnglishView input={conv.input} />
  if (several || split) return <SentenceView input={conv.input} />
  return <WordView conv={conv} onGuide={onGuide} />
}

function WordView({ conv, onGuide }: { conv: Conversion; onGuide: () => void }) {
  const query = conv.hasKanji ? conv.input : conv.hiragana
  const found = useAsync(query, findWord)
  const entries = found?.entries
  const via = found?.via
  const [pick, setPick] = useState({ query: '', i: 0 })
  const i = pick.query === query && entries && pick.i < entries.length ? pick.i : 0
  const d = entries?.[i]
  // Read the word aloud as typed (食べました), or its usual writing.
  useAutoSpeak(d ? (conv.hasKanji ? conv.input : via ? conv.hiragana : d.kanji[0] && !d.usuallyKana ? d.kanji[0] : d.kana[0]) : undefined)

  // Typed kanji: show the scripts for the word's reading.
  const shown = conv.hasKanji ? (d ? convert(d.kana[0]) : null) : conv

  const sentences = useAsync(d ? d.sentences.join(',') : '', sentencesFor)

  if (!entries) {
    return shown
      ? <Result conv={shown} status="loading" />
      : <p className="rounded-2xl border border-line bg-card p-6 text-muted">Looking up <b lang="ja" className="text-ink">{conv.input}</b>…</p>
  }

  if (!d) {
    const cop = COPULA_FORMS[conv.hiragana]
    if (cop) {
      return (
        <section className="rounded-2xl border border-line bg-card p-4 sm:p-6">
          <p lang="ja" className="font-display text-4xl font-extrabold">{conv.hiragana}</p>
          <p className="mt-2 text-lg font-bold">a form of です / だ, "to be"</p>
          <p lang="ja" className="mt-1 text-sm">{cop}</p>
          <a href="#/word/desu" className="mt-3 inline-block text-sm underline underline-offset-4">See です →</a>
        </section>
      )
    }
    return (
      <>
        {shown && <Result conv={shown} status="none" />}
        {/* Maybe it was English after all ("water", "coffee"). */}
        {!conv.hasKanji && <EnglishView input={conv.input} quiet />}
        {!conv.incomplete && (
          <p className="rounded-2xl border border-dashed border-line p-4 text-sm text-muted">
            No dictionary entry for <b lang="ja" className="text-ink">{conv.hasKanji ? conv.input : conv.hiragana}</b>.{' '}
            {conv.hasKanji
              ? 'Try the word without endings, or type its reading in romaji.'
              : 'Check long vowels (ou, ei, and - for katakana: ko-hi-). You can also type in English: “where is the station”.'}
          </p>
        )}
      </>
    )
  }

  const entry = toEntry(d)
  const forms = COPULA_FORMS[d.kana[0]] ?? formsOf({ jp: d.kana[0], kind: 'word', entry: d, via })
  const abbr = d.senses.find((x) => x.misc.includes('abbreviation') && x.xref?.length)?.xref?.[0]
  return (
    <>
      {via && (
        <p className="rounded-2xl border border-line bg-card px-4 py-3 text-sm">
          <b lang="ja" className="font-display text-base">{conv.hasKanji ? conv.input : conv.hiragana}</b> is the{' '}
          <b>{via.label.toLowerCase()}{via.polite ? ' polite' : ''}</b> form of{' '}
          <b lang="ja" className="font-display text-base">{d.kanji[0] && !d.usuallyKana ? d.kanji[0] : d.kana[0]}</b> ({via.en}). Below is the dictionary form.
        </p>
      )}
      {entries.length > 1 && (
        <div className="flex flex-wrap items-center gap-1.5 text-sm">
          <span className="mr-1 text-muted">{entries.length} words read <span lang="ja">{d.kana[0]}</span>:</span>
          {entries.map((e, n) => (
            <button key={e.id} onClick={() => setPick({ query, i: n })} aria-pressed={n === i}
              className={`rounded-full border px-3 py-1 ${n === i ? 'border-ink bg-ink text-card' : 'border-line bg-card hover:border-ink'}`}>
              <span lang="ja" className="font-display">{e.kanji[0] ?? e.kana[0]}</span>
              <span className={`ml-1.5 ${n === i ? 'text-card/70' : 'text-muted'}`}>{e.senses[0]?.gloss[0]}</span>
            </button>
          ))}
        </div>
      )}

      {abbr && (
        <p className="rounded-2xl border border-line bg-card px-4 py-3 text-sm">
          <b lang="ja" className="font-display text-base">{d.kanji[0] && !d.usuallyKana ? d.kanji[0] : d.kana[0]}</b> is short for{' '}
          <a href={`#/word/${encodeURIComponent(abbr)}`} lang="ja" className="font-display text-base font-bold underline underline-offset-4">{abbr}</a>.
          {' '}The clipped form is what people say; the full form is more formal or written.
        </p>
      )}
      {forms && (
        <p className="rounded-2xl border border-line bg-card px-4 py-3 text-sm">
          <span className="mr-2 text-xs font-bold tracking-widest text-muted uppercase">Forms</span>
          <span lang="ja">{forms}</span>
        </p>
      )}
      {shown && <Result conv={via ? convert(d.kana[0])! : shown} entry={entry} accent={d.accent?.[0]} reading={d.kana[0]} />}

      <Senses d={d} />

      {sentences && sentences.length > 0 && <Sentences items={sentences} onGuide={onGuide} />}
      {!sentences && d.sentences.length > 0 && <p className="text-sm text-muted">Loading example sentences…</p>}
    </>
  )
}

function Senses({ d }: { d: DictEntry }) {
  if (d.senses.length < 2 && !d.kanji[1] && !d.kana[1]) return null
  return (
    <section className="rounded-2xl border border-line bg-card p-4 sm:p-5">
      <h3 className="text-xs font-bold tracking-widest text-muted uppercase">Meanings</h3>
      <ol className="mt-3 space-y-2">
        {d.senses.map((s, n) => (
          <li key={n} className="grid grid-cols-[1.5rem_1fr] gap-1">
            <span className="text-sm text-muted">{n + 1}.</span>
            <div className="min-w-0">
              <p>{s.gloss.join('; ')}</p>
              {(s.pos.length > 0 || s.misc.length > 0) && (
                <p className="mt-0.5 text-xs text-muted">{[...s.pos, ...s.misc].join(' · ')}</p>
              )}
            </div>
          </li>
        ))}
      </ol>
      {(d.kanji.length > 1 || d.kana.length > 1) && (
        <p className="mt-3 border-t border-line pt-3 text-sm text-muted">
          Also written <span lang="ja" className="font-display text-ink">{[...d.kanji.slice(1), ...d.kana.slice(1)].join('、')}</span>
        </p>
      )}
    </section>
  )
}
