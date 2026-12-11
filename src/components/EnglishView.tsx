import { useEffect, useState } from 'react'
import { toRomaji } from 'wanakana'
import { searchEnglish, type EnResult } from '../lib/english'
import { Speak } from './Speak'
import { useAutoSpeak } from '../lib/speech'
import { fixRomaji } from '../lib/fixup'
import { useSound } from '../lib/i18n'
import { furigana } from '../lib/furigana'

const go = (jp: string) => { window.location.hash = `#/word/${encodeURIComponent(jp)}` }

/** English typed in the search box: a ready Japanese sentence when it fits a pattern, and words for each part. */
export function EnglishView({ input, quiet, gloss, labels }: { input: string; quiet?: boolean; gloss?: string; labels?: Record<string, string> }) {
  const sound = useSound()
  const [res, setRes] = useState<{ input: string; data: EnResult } | null>(null)
  useEffect(() => {
    let live = true
    searchEnglish(input).then((data) => { if (live) setRes({ input, data }) })
    return () => { live = false }
  }, [input])

  useAutoSpeak(res?.input === input ? res.data.sentence?.jp : undefined)
  if (!res || res.input !== input) return quiet ? null : <p className="py-6 text-center text-muted">Searching in English…</p>
  const { sentence, words } = res.data
  if (!sentence && !words.length) {
    return quiet ? null : (
      <section className="rounded-2xl border border-line bg-card p-5 text-sm text-muted">
        <DidYouMean input={input} />
        No Japanese found for “{input}”. Try one or two key words (“station”, “water”), or a short request like
        “where is the station” or “coffee please”.
      </section>
    )
  }

  return (
    <div className="space-y-4">
      {sentence && (
        <section className="rounded-2xl border border-line bg-card p-4 sm:p-5">
          <h3 className="text-xs font-bold tracking-widest text-muted uppercase">Say it in Japanese</h3>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <p lang="ja" className="font-display text-3xl leading-[2] font-extrabold">
              {sentence.pieces.map((p, i) => (
                <span key={i}>{furigana(p.jp, p.kana).map((f, j) => (f.rt ? <ruby key={j}>{f.text}<rt>{f.rt}</rt></ruby> : <span key={j}>{f.text}</span>))}</span>
              ))}
            </p>
            <Speak text={sentence.jp} size="md" />
          </div>
          {/* Always show how to say it: kana, then romaji (or Devanagari in Hindi mode) */}
          <p lang="ja" className="text-lg text-ink">{sentence.reading}</p>
          <p className="text-sm font-medium text-muted">{sound(sentence.reading)}</p>
          <p className="mt-1 text-muted">“{gloss ?? sentence.en}”</p>
          {sentence.note && <p className="mt-1 text-sm">{sentence.note}</p>}
          <button onClick={() => go(sentence.jp)} className="mt-3 rounded-full bg-ink px-4 py-2 text-sm text-card">
            See it word by word →
          </button>
          <p className="mt-2 text-xs text-muted">Built from a simple pattern and the best dictionary match (not a full translator), so check the words below if it looks odd.</p>
        </section>
      )}

      {words.length > 0 && (
        <section className="rounded-2xl border border-line bg-card p-4 sm:p-5">
          <h3 className="text-xs font-bold tracking-widest text-muted uppercase">Words</h3>
          <ul className="mt-2 divide-y divide-line">
            {words.map((w) => (
              <li key={w.en} className="flex flex-col gap-1 py-2 sm:flex-row sm:items-baseline sm:gap-4">
                <span className="w-32 shrink-0 font-medium">{labels?.[w.en] ?? w.en}</span>
                <span className="flex flex-wrap gap-1.5">
                  {w.matches.map((m) => (
                    <a key={m.jp + m.reading} href={`#/word/${encodeURIComponent(m.jp)}`}
                      className="rounded-full border border-line px-3 py-1.5 hover:border-ink">
                      <span lang="ja" className="font-display font-bold">{m.jp}</span>
                      {m.reading !== m.jp && <span lang="ja" className="ml-1 text-xs text-muted">{m.reading}</span>}
                      <span className="ml-1 text-xs text-muted">{sound(m.reading)}</span>
                    </a>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

/** A romaji typo with a missing vowel (tabemsu): offer the real word. */
function DidYouMean({ input }: { input: string }) {
  const [fix, setFix] = useState<{ input: string; kana: string | null } | null>(null)
  useEffect(() => {
    let live = true
    fixRomaji(input).then((kana) => { if (live) setFix({ input, kana }) })
    return () => { live = false }
  }, [input])
  const kana = fix?.input === input ? fix.kana : null
  if (!kana) return null
  return (
    <p className="mb-3 text-base text-ink">
      Did you mean{' '}
      <a href={`#/word/${encodeURIComponent(toRomaji(kana))}`} className="rounded-full border border-ink px-3 py-1 font-bold">
        <span lang="ja" className="font-display">{kana}</span> <span className="font-normal text-muted">{toRomaji(kana)}</span>
      </a>
      ?
    </p>
  )
}
