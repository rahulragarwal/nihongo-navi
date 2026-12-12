import { useEffect, useState } from 'react'
import { bankFor, bankLevels, bankUsage, type BankSentence, type BankUsage } from '../lib/bank'
import { analyze, type Analysis } from '../lib/sentence'
import { bulkEngine } from '../lib/engine'
import { variantsOf, type Variants } from '../lib/variants'
import { tatoebaUrl } from '../lib/dictionary'
import { useSettings } from '../lib/settings'
import { SentenceCard } from './SentenceCard'
import { clearReports, isReported, reportSentence, reportsText, useReports } from '../lib/reports'

const PAGE = 5
const LEVELS = [5, 4, 3, 2, 1]

/** Where a bank sentence came from, with the credit its licence asks for. */
export function BankCredit({ s }: { s: BankSentence }) {
  const link = 'underline underline-offset-2 hover:text-ink'
  if (s.source === 'tatoeba') {
    return (
      <>
        <a href={tatoebaUrl(s.id)} target="_blank" rel="noreferrer" className={link}>Tatoeba #{s.id}</a>
        {s.by && ` by ${s.by}`} · CC BY 2.0 FR
      </>
    )
  }
  if (s.source === 'kftt') {
    return (
      <>
        <a href="https://www.phontron.com/kftt/" target="_blank" rel="noreferrer" className={link}>Kyoto Free Translation Task</a>
        {' '}(Wikipedia's Kyoto articles, translated by NICT) · CC BY-SA 3.0
      </>
    )
  }
  if (s.source === 'aozora') {
    return (
      <>
        {s.work ? <><span lang="ja">{s.work.author}「{s.work.title}」</span>, </> : null}
        <a href="https://www.aozora.gr.jp/" target="_blank" rel="noreferrer" className={link}>Aozora Bunko</a> · public domain
      </>
    )
  }
  return (
    <>
      <a href="https://commonvoice.mozilla.org/" target="_blank" rel="noreferrer" className={link}>Mozilla Common Voice</a> · CC0
    </>
  )
}

/**
 * Other versions are only made for a sentence the generator handles safely: one sentence, every word known,
 * ending in a finished verb, adjective or です / だ. (行かなくては。 ends in a particle; adding です to it would be wrong.)
 */
function canRestyle(a: Analysis): boolean {
  if (a.words.some((w) => w.kind === 'unknown')) return false
  if (/[。！？!?]/.test(a.jp.slice(0, -1))) return false
  const ws = [...a.words]
  while (ws.length && ws.at(-1)!.kind === 'particle' && /^(か|ね|よ|わ|な|ぞ|さ|の|かな|よね)$/.test(ws.at(-1)!.jp)) ws.pop()
  const last = ws.at(-1)
  if (!last || last.kind === 'particle') return false
  if (last.kind === 'copula') return !/[てで]$/.test(last.jp)
  // a verb or adjective in a finished form: plain or polite, present or past, positive or negative
  return /(る|う|く|ぐ|す|つ|ぬ|ぶ|む|い|た|だ|ます|ません|ました|ませんでした|です|ない|なかった)$/.test(last.jp) && !!last.forms
}

/** One bank sentence with its credit, and on request the same sentence from most polite to most casual. */
function BankItem({ s }: { s: BankSentence }) {
  const [settings] = useSettings()
  const [ways, setWays] = useState<Variants | 'busy' | 'none' | null>(null)
  const show = async () => {
    if (ways) { setWays(null); return }
    setWays('busy')
    try {
      const a = await analyze(s.segs.map((g) => g.jp).join(''), bulkEngine())
      const v = canRestyle(a) ? variantsOf(a) : null
      setWays(v && v.ways.length > 1 ? v : 'none')
    } catch { setWays('none') }
  }
  return (
    <div>
      <SentenceCard s={s} mode="full" readings romaji={settings.romaji} meanings={settings.meanings} />
      <p className="mt-1 px-1 text-xs text-muted">
        <span className="mr-1.5 rounded-full bg-faint px-2 py-0.5 font-bold">N{s.lv}</span>
        {s.noEn && <span className="mr-1.5 rounded-full bg-faint px-2 py-0.5">no English translation in the source</span>}
        <BankCredit s={s} />
        <ReportMistake s={s} />
      </p>
      <button type="button" aria-expanded={!!ways} onClick={() => void show()}
        className="mt-1 min-h-11 rounded-full border border-line bg-card px-3 py-1 text-xs hover:border-ink sm:min-h-0">
        {ways ? 'Hide polite and casual versions' : 'Polite and casual versions'}
      </button>
      {ways === 'busy' && <p className="mt-2 text-sm text-muted">Working it out…</p>}
      {ways === 'none' && <p className="mt-2 text-sm text-muted">The app could not make other versions of this sentence reliably, so none are shown.</p>}
      {ways && typeof ways === 'object' && (
        <div className="mt-2">
          <SentenceCard s={ways.sentence} mode="ways" readings romaji={settings.romaji} meanings={settings.meanings} ways={ways.ways} />
          <p className="mt-1 px-1 text-xs text-muted">These versions are made by the app from the sentence above, not taken from the source: use them as a guide.</p>
        </div>
      )}
    </div>
  )
}

/** "How it is usually used": the word's commonest patterns in the bank; tap one for an example. */
function Usage({ entryId }: { entryId: string }) {
  const [rows, setRows] = useState<BankUsage[]>([])
  const [pick, setPick] = useState<number | null>(null)
  const reports = useReports()
  useEffect(() => {
    let live = true
    bankUsage(entryId).then((r) => { if (live) setRows(r) })
    return () => { live = false }
  }, [entryId])
  if (!rows.length) return null
  const chosen = pick !== null ? rows[pick]?.example : null
  return (
    <div className="mt-3 rounded-2xl border border-line bg-card p-3 sm:p-4">
      <h3 className="text-xs font-bold tracking-widest text-muted uppercase">How it is usually used</h3>
      <p className="mt-1 text-sm text-muted">The word with the particles and words it most often goes with, counted across the sentence bank. Tap one for an example.</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {rows.map((r, i) => (
          <button key={r.pattern} type="button" aria-pressed={pick === i} onClick={() => setPick(pick === i ? null : i)}
            className={`min-h-11 rounded-full border px-3 py-1 text-sm sm:min-h-0 ${pick === i ? 'border-ink bg-ink text-card' : 'border-line bg-card hover:border-ink'}`}>
            <span lang="ja" className="font-display font-bold">{r.pattern}</span> <span className="text-xs opacity-70">{r.count}</span>
          </button>
        ))}
      </div>
      {chosen && !isReported(chosen, reports) && <div className="mt-3"><BankItem key={chosen.n} s={chosen} /></div>}
    </div>
  )
}

/** A small text button under a bank sentence: mark it as wrong (kept on this device, hidden from then on). */
export function ReportMistake({ s }: { s: BankSentence }) {
  return (
    <button type="button" onClick={() => reportSentence(s)} className="ml-2 underline underline-offset-2 hover:text-ink">
      Report a mistake
    </button>
  )
}

/** The reports made on this device, with a way to send them on. */
export function ReportsNote() {
  const reports = useReports()
  const [copied, setCopied] = useState(false)
  if (!reports.length) return null
  const send = async () => {
    const text = reportsText(reports)
    try {
      if (navigator.share) await navigator.share({ text })
      else { await navigator.clipboard.writeText(text); setCopied(true) }
    } catch { /* the share sheet was closed */ }
  }
  return (
    <p className="mt-3 rounded-xl bg-faint px-3 py-2 text-xs text-muted">
      You reported {reports.length} {reports.length === 1 ? 'sentence' : 'sentences'} as wrong. They are hidden on this device.{' '}
      <button type="button" onClick={() => void send()} className="underline underline-offset-2 hover:text-ink">{copied ? 'Copied' : 'Send the list'}</button>
      {' · '}
      <button type="button" onClick={clearReports} className="underline underline-offset-2 hover:text-ink">Undo all</button>
    </p>
  )
}

/** "More examples" on a word page: checked sentences from the bank, a few at a time, by level. Give it key={entryId}. */
export function BankExamples({ entryId, skip = [] }: { entryId: string; skip?: string[] }) {
  const [counts, setCounts] = useState<number[] | null>(null)
  const [level, setLevel] = useState<number | null>(null)
  const [items, setItems] = useState<BankSentence[]>([])
  const [busy, setBusy] = useState(true)
  const reports = useReports()

  useEffect(() => {
    let live = true
    bankLevels(entryId).then((c) => { if (live) setCounts(c) })
    // the best few sentences are shown straight away
    bankFor(entryId, 0, PAGE).then((first) => { if (live) { setItems(first); setBusy(false) } })
    return () => { live = false }
  }, [entryId])

  const total = counts ? (level ? counts[5 - level] : counts.reduce((a, b) => a + b, 0)) : 0
  const more = async (from: BankSentence[], lv: number | null) => {
    setBusy(true)
    const next = await bankFor(entryId, from.length, PAGE, lv ?? undefined)
    setItems([...from, ...next])
    setBusy(false)
  }
  const pick = (lv: number | null) => { setLevel(lv); setItems([]); void more([], lv) }

  if (!counts || counts.every((c) => c === 0)) return null
  // sentences already shown above as the word's main examples are not repeated
  const shown = items.filter((s) => !(s.source === 'tatoeba' && skip.includes(s.id)) && !isReported(s, reports))

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xs font-bold tracking-widest text-muted uppercase">Good sentences with this word</h2>
      </div>
      <Usage entryId={entryId} />
      {(
        <>
          <div role="group" aria-label="Level" className="mt-2 flex flex-wrap gap-1.5">
            <button type="button" aria-pressed={level === null} onClick={() => pick(null)}
              className={`min-h-11 rounded-full border px-3 py-1 text-sm sm:min-h-0 ${level === null ? 'border-ink bg-ink text-card' : 'border-line bg-card text-muted hover:border-ink hover:text-ink'}`}>
              All levels
            </button>
            {LEVELS.filter((l) => counts[5 - l] > 0).map((l) => (
              <button key={l} type="button" aria-pressed={level === l} onClick={() => pick(l)}
                className={`min-h-11 rounded-full border px-3 py-1 text-sm sm:min-h-0 ${level === l ? 'border-ink bg-ink text-card' : 'border-line bg-card text-muted hover:border-ink hover:text-ink'}`}>
                N{l} ({counts[5 - l]})
              </button>
            ))}
          </div>
          <p className="mt-1 text-sm text-muted">Easiest and shortest first. Levels are estimated from the kanji and words in each sentence.</p>
          <div className="mt-3 space-y-3">
            {shown.map((s) => <BankItem key={s.n} s={s} />)}
          </div>
          <ReportsNote />
          {busy && <p className="mt-3 text-sm text-muted">Loading…</p>}
          {!busy && items.length < total && (
            <button type="button" onClick={() => void more(items, level)}
              className="mt-3 min-h-11 rounded-full border border-line bg-card px-4 py-1 text-sm hover:border-ink">
              Show more ({total - items.length} left)
            </button>
          )}
        </>
      )}
    </section>
  )
}
