import { useEffect, useMemo, useState } from 'react'
import { ROLES } from '../data/roles'
import { furigana } from '../lib/furigana'
import { soundOf } from '../lib/romaji'
import { analyze, literalGloss, type Analysis } from '../lib/sentence'
import { useSettings } from '../lib/settings'
import { ENGINES } from '../lib/engine'
import { variantsOf } from '../lib/variants'
import { SentenceCard, type Mode } from './SentenceCard'
import { Speak } from './Speak'
import { Translation } from './tutor/Translation'
import { speak, useAutoSpeak } from '../lib/speech'
import { toHiragana } from 'wanakana'
import { play } from '../lib/sfx'
import { useSound } from '../lib/i18n'
import { bankExact, type BankSentence } from '../lib/bank'
import { BankCredit, ReportMistake, ReportsNote } from './BankExamples'
import { isReported, useReports } from '../lib/reports'

/** Read a tapped word aloud. */
const say = (jp: string) => { play('tap'); speak(jp) }

type Tab = 'words' | 'drop' | 'spoken' | 'ways'
const TABS: { key: Tab; label: string; hint: string }[] = [
  { key: 'words', label: 'Word by word', hint: 'Each word with its sound, meaning and job in the sentence' },
  { key: 'drop', label: 'What can go', hint: 'Parts you can leave out or shorten when speaking' },
  { key: 'spoken', label: 'Spoken', hint: 'How people actually say it casually' },
  { key: 'ways', label: 'Ways to say it', hint: 'The same sentence from most respectful to most casual' },
]

/** A typed sentence: word by word, what can be dropped, and other ways to say it. */
export function SentenceView({ input }: { input: string }) {
  const [res, setRes] = useState<{ input: string; engine: string; a: Analysis } | null>(null)
  const [settings] = useSettings()
  const [tab, setTab] = useState<Tab>('words')
  const sound = useSound()
  useEffect(() => {
    let live = true
    analyze(input, settings.engine).then((a) => { if (live) setRes({ input, engine: settings.engine, a }) })
    return () => { live = false }
  }, [input, settings.engine])
  // The same sentence, word for word, may already be in the sentence bank with a human translation.
  const [hit, setHit] = useState<{ jp: string; s: BankSentence | null } | null>(null)
  const jp = res?.input === input ? res.a.jp : null
  useEffect(() => {
    if (!jp) return
    let live = true
    bankExact(jp).then((s) => { if (live) setHit({ jp, s }) })
    return () => { live = false }
  }, [jp])
  const reports = useReports()
  const found = hit && hit.jp === jp ? hit.s : null
  const banked = found && !isReported(found, reports) ? found : null
  const a = res?.input === input && res.engine === settings.engine ? res.a : null
  const v = useMemo(() => (a ? variantsOf(a) : null), [a])
  // Read the sentence aloud once it's found (if every word was understood).
  useAutoSpeak(a && a.words.every((w) => w.kind !== 'unknown') ? a.jp : undefined)

  if (!a || !v) return <p className="rounded-2xl border border-line bg-card p-6 text-muted">Reading your sentence…</p>

  const shorts = a.words.filter((w) => w.short)

  return (
    <>
      <section className="rounded-2xl border border-line bg-card p-4 sm:p-6">
        <div className="flex items-start justify-between gap-2">
          <h2 className="text-xs font-bold tracking-widest text-muted uppercase">Your sentence</h2>
          <Speak text={a.jp} size="sm" />
        </div>
        <p lang="ja" className="mt-3 font-display text-3xl leading-[2] font-extrabold sm:text-4xl">
          {a.words.map((w, i) => (
            <span key={i} className={`${ROLES[w.role].text}`}>
              {furigana(w.jp, w.reading).map((p, j) => (p.rt ? <ruby key={j}>{p.text}<rt>{p.rt}</rt></ruby> : <span key={j}>{p.text}</span>))}
            </span>
          ))}
          <span className="text-r-mark">{a.jp.at(-1)}</span>
        </p>
        {/* Word-for-word meaning straight from the dictionary, before any machine translation */}
        <p className="mt-2 text-sm">
          <span className="mr-2 text-xs font-bold tracking-widest text-muted uppercase">Word for word</span>
          <span className="text-ink">{literalGloss(a)}</span>
        </p>
        <p className="mt-1 text-xs text-muted">Tip: tap any Japanese word to hear it.</p>
        {a.notes.length > 0 && (
          <ul className="mt-3 space-y-1 rounded-xl bg-faint px-3 py-2 text-sm">
            {a.notes.map((n) => <li key={n}>{n}</li>)}
          </ul>
        )}
        <div className="mt-3"><Translation text={a.jp} quiet /></div>
      </section>

      {banked && (
        <section className="rounded-2xl border border-line bg-card p-4 sm:p-5">
          <h3 className="text-xs font-bold tracking-widest text-muted uppercase">This sentence is in the sentence bank</h3>
          <p className="mt-1 text-sm text-muted">
            {banked.noEn ? 'It comes from a published text, so the wording is real Japanese. The word split and readings were checked by program.'
              : 'It comes from an open collection with a translation written by a person. The word split and readings were checked by program.'}
          </p>
          <div className="mt-3"><SentenceCard s={banked} mode="full" readings romaji={settings.romaji} meanings={settings.meanings} /></div>
          <p className="mt-1 px-1 text-xs text-muted">
            <span className="mr-1.5 rounded-full bg-faint px-2 py-0.5 font-bold">N{banked.lv}</span>
            <BankCredit s={banked} />
            <ReportMistake s={banked} />
          </p>
        </section>
      )}
      {found && !banked && <ReportsNote />}

      <section>
        <div role="tablist" aria-label="Sentence view" className="flex flex-wrap rounded-2xl border border-line bg-card p-0.5 sm:inline-flex sm:flex-nowrap sm:rounded-full">
          {TABS.map((t) => (
            <button key={t.key} role="tab" aria-selected={tab === t.key} onClick={() => { play('tap'); setTab(t.key) }}
              className={`min-h-11 shrink-0 rounded-full px-3 py-1 text-sm whitespace-nowrap transition sm:min-h-0 ${tab === t.key ? 'bg-ink text-card' : 'text-muted hover:text-ink'}`}>
              {t.label}
            </button>
          ))}
        </div>
        <p className="mt-1 text-sm text-muted">{TABS.find((t) => t.key === tab)!.hint}.</p>

        <div className="mt-3">
          {tab === 'words' ? (
            <ol className="flex flex-wrap gap-2">
              {a.words.map((w, i) => {
                const r = ROLES[w.role]
                const color = r.text.split(' ')[0]
                const body = (
                  <>
                    <span lang="ja" className={`font-display text-xl font-extrabold ${color}`}>{w.jp}</span>
                    <span className="text-xs font-medium text-ink">{sound(soundOf(w.jp, w.reading, w.role === 'particle' ? 'particle' : undefined) || w.typed)}</span>
                    <span className="max-w-40 text-xs leading-snug text-muted">{w.gloss}</span>
                    {w.short && <span className="max-w-56 text-xs leading-snug">short for <b lang="ja" className="font-display">{w.short.full}</b></span>}
                    {w.forms && <span lang="ja" className="max-w-56 border-t border-line pt-1 text-xs leading-snug text-muted">{w.forms}</span>}
                    <span className={`mt-auto pt-1 text-[10px] font-bold tracking-wide uppercase ${color}`}>{w.kind === 'particle' ? 'particle' : w.roleLabel ?? r.label}</span>
                  </>
                )
                const box = 'flex h-full min-w-16 flex-col gap-0.5 rounded-xl border bg-card px-3 py-2 text-left'
                return (
                  <li key={i} className="relative">
                    {/* Tap a word to hear it; the corner link opens it in the dictionary. */}
                    <button type="button" onClick={() => say(w.kind === 'particle' ? toHiragana(soundOf(w.jp, w.reading, 'particle') || w.jp) : w.jp)} title="Tap to hear it"
                      className={`${box} ${w.kind === 'unknown' ? 'border-dashed' : ''} ${w.kind === 'word' && w.entry ? 'pr-9' : ''} border-line hover:border-ink active:scale-[0.98] transition`}>
                      {body}
                    </button>
                    {w.kind === 'word' && w.entry && (
                      <a href={`#/word/${encodeURIComponent(w.entry.kana[0])}`} title="Open this word in the dictionary" aria-label={`Open ${w.jp} in the dictionary`}
                        className="absolute top-0.5 right-0.5 grid h-8 w-8 place-items-center rounded-full text-sm text-muted hover:bg-paper hover:text-ink">↗</a>
                    )}
                  </li>
                )
              })}
            </ol>
          ) : (
            <SentenceCard s={v.sentence} mode={tab as Mode} readings romaji={settings.romaji} meanings={settings.meanings} ways={v.ways} />
          )}
        </div>
      </section>

      {shorts.length > 0 && (
        <section className="rounded-2xl border border-line bg-card p-4 sm:p-5">
          <h3 className="text-xs font-bold tracking-widest text-muted uppercase">Short forms in this sentence</h3>
          <p className="mt-1 text-sm text-muted">Casual Japanese clips long words and phrases; the full form is the formal or written one.</p>
          <ul className="mt-3 space-y-2">
            {shorts.map((w, i) => (
              <li key={i} className="grid gap-x-4 gap-y-0.5 sm:grid-cols-[minmax(0,16rem)_1fr] sm:items-baseline">
                <span className="font-display text-lg font-extrabold">
                  {/* Each form is its own tap target, so tapping one reads just that form. */}
                  <span lang="ja">{w.jp}</span> <span className="text-muted">←</span>{' '}
                  {w.short!.full.split(/\s*\/\s*/).map((f, k) => <span key={k}>{k > 0 && <span className="text-muted"> / </span>}<span lang="ja">{f}</span></span>)}
                </span>
                <span className="text-sm text-muted">{w.short!.note}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="text-xs text-muted">
        Split into words by: <b className="font-medium text-ink">{ENGINES.find((e) => e.key === a.engine)!.label}</b>
        {a.fallback && <> (the {ENGINES.find((e) => e.key === settings.engine)!.label.toLowerCase()} was not used: {a.fallback})</>}.
        {' '}You can change this in Settings. Every word is then looked up in the dictionary, so treat the other versions as a guide and check them against a full translation.
      </p>
    </>
  )
}
