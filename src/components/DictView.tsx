import { useEffect, useState } from 'react'
import { toHiragana } from 'wanakana'
import type { Entry } from '../data/samples'
import { toEntryKey, getSentences, type DictEntry, type DictSentence } from '../lib/dictionary'
import { abbreviationOf, COPULA_FORMS, findWord, formsOf, hiddenSense, tokens } from '../lib/sentence'
import { formName } from '../lib/deinflect'
import { convert, type Conversion } from '../lib/romaji'
import { Result } from './Result'
import { Sentences } from './Sentences'
import { BankExamples } from './BankExamples'
import { SentenceView } from './SentenceView'
import { trySplit } from '../lib/segment'
import { useAutoSpeak } from '../lib/speech'
import { looksEnglish, searchEnglish } from '../lib/english'
import { correctWord, longVowelFix } from '../lib/fixup'
import { EnglishView } from './EnglishView'
import { HindiView } from './HindiView'
import { looksHindi } from '../lib/hindiSearch'
import { useSettings } from '../lib/settings'

// Dev-only test hook (window.__nn) for scripts/test-parse.mjs
if (import.meta.env.DEV) void import('../lib/devhook')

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

// Closing punctuation (。？！」) is not part of the word, so it must not stop a pasted sentence from splitting.
const splitOne = (t: string) => { const bare = tokens(t).join(''); return bare ? trySplit(bare) : Promise.resolve(null) }
const fixOne = (t: string) => correctWord(t)
// Does English search find anything for this? (coffee, water: romaji turns them into nonsense kana)
const hasEnglish = async (t: string) => {
  if (!t) return false
  const r = await searchEnglish(t)
  return !!r.sentence || r.words.length > 0
}

const sentencesFor = (ids: string) => (ids ? getSentences(ids.split(',').slice(0, 6)) : Promise.resolve([] as DictSentence[]))

/** Shape a dictionary entry like the hand-written samples so the same components can show it. */
function toEntry(d: DictEntry): Entry {
  // Skip digit spellings (３００) for the headword: 三百 is the written form
  const kanji = d.kanji.find((k) => !/^[０-９0-9]+$/.test(k)) ?? d.kanji[0] ?? null
  return {
    key: d.kana[0],
    kanji,
    kanjiNote: kanji && d.usuallyKana ? `Usually written in kana: ${d.kana[0]}` : kanji ? undefined : 'Written in kana only',
    meaning: (d.senses.find((s) => !hiddenSense(s)) ?? d.senses[0])?.gloss.slice(0, 3).join('; ') ?? '',
    pos: d.pos,
    forms: [],
    register: d.register,
    common: d.common,
    sentences: [],
  }
}

export function DictView({ conv, onGuide }: { conv: Conversion; onGuide: () => void }) {
  const [settings] = useSettings()
  // Hindi mode: Hindi typed in Latin letters ("station kahan hai") goes to the Hindi search.
  const hindi = settings.lang === 'hi' && !conv.hasKanji && looksHindi(conv.input)
  // English ("where is the station"): find the Japanese for it.
  const english = hindi || (!conv.hasKanji && looksEnglish(conv.input))
  // Several words typed, or Japanese without spaces that splits into words: read it as a sentence.
  const several = tokens(conv.input).length > 1
  // One word that isn't in the dictionary as typed: try the usual spelling first (arigato →
  // ありがとう, konnichiwa → こんにちは) before reading it as a sentence (あり+が+と).
  const single = !several && !english && !conv.hasKanji && !conv.incomplete ? conv.hiragana : ''
  const fix = useAsync(single, fixOne)
  const fixed = single && fix ? { ...convert(fix)!, hiragana: toEntryKey(fix) } : null
  const waiting = single !== '' && fix === undefined
  const split = useAsync(several || english || waiting || fixed ? '' : conv.input.trim(), splitOne)
  if (hindi) return <HindiView input={conv.input} />
  if (english) return <EnglishView input={conv.input} />
  if (fixed) return <WordView conv={fixed} typed={conv.input} onGuide={onGuide} />
  if (several || split) return <SentenceView input={conv.input} />
  return <WordView conv={conv} onGuide={onGuide} />
}

function WordView({ conv, typed, onGuide }: { conv: Conversion; typed?: string; onGuide: () => void }) {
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
  // Not a Japanese word: if it is English (coffee, water), show that instead of made-up kana.
  const en = useAsync(entries && !d && !conv.hasKanji ? conv.input : '', hasEnglish)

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
    if (!conv.hasKanji && en === undefined) return <p className="py-6 text-center text-muted">Searching…</p>
    if (en) return <EnglishView input={conv.input} />
    return (
      <>
        {shown && <Result conv={shown} status="none" />}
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
  const abbr = abbreviationOf(d)
  return (
    <>
      {typed && (
        <p className="rounded-2xl border border-line bg-card px-4 py-3 text-sm">
          Showing <b lang="ja" className="font-display text-base">{/[ァ-ヿ]/.test(conv.input) ? conv.input : conv.hiragana}</b> ({conv.romaji}) for <b>{typed}</b>.
          {' '}{longVowelFix(toHiragana(typed), conv.hiragana) ? 'Japanese writes long vowels out: ou, uu, ei, or ー in katakana.' : 'That is the usual spelling.'}
        </p>
      )}
      {via && (
        <p className="rounded-2xl border border-line bg-card px-4 py-3 text-sm">
          <b lang="ja" className="font-display text-base">{conv.hasKanji ? conv.input : conv.hiragana}</b> is the{' '}
          <b>{formName(via.label, via.polite)}</b> of{' '}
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

      <Senses key={d.id} d={d} />

      {sentences && sentences.length > 0 && <Sentences items={sentences} onGuide={onGuide} />}
      {!sentences && d.sentences.length > 0 && <p className="text-sm text-muted">Loading example sentences…</p>}
      <BankExamples key={`bank-${d.id}`} entryId={d.id} skip={d.sentences} />
    </>
  )
}

function Senses({ d }: { d: DictEntry }) {
  // Vulgar, archaic and obsolete senses stay hidden until asked for (なに is "what", first and foremost)
  const [all, setAll] = useState(false)
  const hidden = d.senses.filter(hiddenSense).length
  const shown = d.senses.map((s, n) => ({ s, n })).filter((x) => all || !hiddenSense(x.s))
  if (shown.length < 2 && !hidden && !d.kanji[1] && !d.kana[1]) return null
  return (
    <section className="rounded-2xl border border-line bg-card p-4 sm:p-5">
      <h3 className="text-xs font-bold tracking-widest text-muted uppercase">Meanings</h3>
      <ol className="mt-3 space-y-2">
        {shown.map(({ s, n }, i) => (
          <li key={n} className="grid grid-cols-[1.5rem_1fr] gap-1">
            <span className="text-sm text-muted">{i + 1}.</span>
            <div className="min-w-0">
              <p>{s.gloss.join('; ')}</p>
              {(s.pos.length > 0 || s.misc.length > 0) && (
                <p className="mt-0.5 text-xs text-muted">{[...s.pos, ...s.misc].join(' · ')}</p>
              )}
            </div>
          </li>
        ))}
      </ol>
      {hidden > 0 && (
        <button type="button" onClick={() => setAll(!all)} aria-expanded={all}
          className="mt-3 min-h-11 rounded-full border border-line bg-card px-4 py-2 text-sm hover:border-ink sm:min-h-0">
          {all ? 'Show only everyday meanings' : `Show all meanings (${hidden} rare, old or rude)`}
        </button>
      )}
      {(d.kanji.length > 1 || d.kana.length > 1) && (
        <p className="mt-3 border-t border-line pt-3 text-sm text-muted">
          Also written <span lang="ja" className="font-display text-ink">{[...d.kanji.slice(1), ...d.kana.slice(1)].join('、')}</span>
        </p>
      )}
    </section>
  )
}
