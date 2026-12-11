import { useEffect, useMemo, useState } from 'react'
import { KANA_BASIC, KANA_COMBO, KANA_VOICED, kanaOf } from '../../data/learn'
import type { Kanji } from '../../data/kanji'
import { KANJI_LEVELS, levelLabel, loadKanjiLevel, type KanjiLevel } from '../../lib/kanjiDeck'
import { useMyWords } from '../../lib/mywords'
import { DATA_ATTRIBUTION } from '../../data/credits'

type Source = 'kana' | 'kanji' | 'words'
type Sheet = 'trace' | 'vocab' | 'strokes'
type Item = { jp: string; reading: string; en: string; paths?: string[] }

const ROWS: { id: string; label: string; rows: string[] }[] = [
  ...KANA_BASIC.map((r) => ({ id: r[0], label: r.filter(Boolean)[0], rows: r.filter(Boolean) })),
  ...KANA_VOICED.map((r) => ({ id: r[0], label: r.filter(Boolean)[0], rows: r.filter((x) => x && x !== 'di' && x !== 'du') })),
  { id: 'combo', label: 'kya…', rows: KANA_COMBO.flat().filter(Boolean) },
]

const SHEETS: [Sheet, string, string][] = [
  ['trace', 'Tracing grid', 'Faint guide characters to trace, then empty boxes'],
  ['vocab', 'Vocab list', 'Words with readings and meanings, plus a column to test yourself'],
  ['strokes', 'Stroke order sheet', 'Each stroke step by step, then practice boxes'],
]

const PRINT_CSS = `
@media print {
  @page { size: A4; margin: 12mm; }
  html, body { background: #fff !important; }
  .nn-sheet { color: #000 !important; background: #fff !important; }
  .nn-sheet .nn-cell { border-color: #999 !important; }
  .nn-sheet .nn-guide { color: #bbb !important; }
  .nn-sheet .nn-keep { break-inside: avoid; page-break-inside: avoid; }
}`

/** Printable worksheets (#/print): pick what to practise and the sheet type, then print on A4. */
export function Print(_props: { arg: string }) {
  const words = useMyWords()
  const [source, setSource] = useState<Source>('kana')
  const [sheet, setSheet] = useState<Sheet>('trace')
  const [katakana, setKatakana] = useState(false)
  const [rows, setRows] = useState<string[]>(['a', 'ka'])
  const [level, setLevel] = useState<KanjiLevel>('n5')
  const [from, setFrom] = useState(1)
  const [count, setCount] = useState(10)
  const [kanji, setKanji] = useState<Kanji[]>([])
  const [kanaPaths, setKanaPaths] = useState<Record<string, string[]>>({})
  const [title, setTitle] = useState('')

  useEffect(() => { let live = true; loadKanjiLevel(level).then((k) => live && setKanji(k)); return () => { live = false } }, [level])
  useEffect(() => {
    // Kana stroke paths, if the data file is there.
    fetch(`${import.meta.env.BASE_URL}data/strokes-kana.json`).then((r) => (r.ok ? r.json() : {})).then(setKanaPaths).catch(() => {})
  }, [])

  const items: Item[] = useMemo(() => {
    if (source === 'kana') {
      return ROWS.filter((r) => rows.includes(r.id)).flatMap((r) => r.rows).map((r) => {
        const jp = kanaOf(r, katakana)
        return { jp, reading: r === 'nn' ? 'n' : r, en: '', paths: kanaPaths[jp] }
      })
    }
    if (source === 'kanji') {
      return kanji.slice(Math.max(0, from - 1), Math.max(0, from - 1) + count).map((k) => ({
        jp: k.k, reading: [k.on, k.kun].filter(Boolean).join(' · '), en: k.meaning, paths: k.paths,
      }))
    }
    return words.slice(0, 60).map((w) => ({ jp: w.jp, reading: w.reading, en: w.en }))
  }, [source, rows, katakana, kanaPaths, kanji, from, count, words])

  const seg = (on: boolean) => `min-h-11 rounded-full px-3 py-1 text-sm whitespace-nowrap sm:min-h-0 ${on ? 'bg-ink text-card' : 'text-muted hover:text-ink'}`
  const heading = title || (source === 'kana' ? (katakana ? 'カタカナ practice' : 'ひらがな practice') : source === 'kanji' ? `漢字 ${levelLabel(level)} · ${from}–${from + items.length - 1}` : '単語 My words')

  return (
    <div className="mx-auto max-w-4xl">
      <style>{PRINT_CSS}</style>

      <div className="space-y-4 print:hidden">
        <div>
          <h1 className="font-display text-2xl font-extrabold">印刷 <span className="font-sans text-xl font-bold">Print worksheets</span></h1>
          <p className="text-sm text-muted">Choose what to practice and the kind of sheet, then print (A4). Writing by hand is one of the best ways to remember.</p>
        </div>

        <div className="rounded-2xl border border-line bg-card p-4 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-16 text-sm font-bold">Practice</span>
            <div className="flex rounded-full border border-line p-0.5">
              {([['kana', 'Kana'], ['kanji', 'Kanji'], ['words', 'My words']] as [Source, string][]).map(([s, l]) => (
                <button key={s} onClick={() => setSource(s)} className={seg(source === s)}>{l}</button>
              ))}
            </div>
          </div>

          {source === 'kana' && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="w-16 text-sm font-bold">Rows</span>
              <div className="flex rounded-full border border-line p-0.5">
                <button onClick={() => setKatakana(false)} className={seg(!katakana)}>ひらがな</button>
                <button onClick={() => setKatakana(true)} className={seg(katakana)}>カタカナ</button>
              </div>
              <div className="flex flex-wrap gap-1">
                {ROWS.map((r) => {
                  const on = rows.includes(r.id)
                  return (
                    <button key={r.id} onClick={() => setRows(on ? rows.filter((x) => x !== r.id) : [...rows, r.id])} aria-pressed={on}
                      className={`min-h-11 min-w-11 rounded-lg border px-2 font-display sm:min-h-8 sm:min-w-8 ${on ? 'border-ink bg-ink text-card' : 'border-line hover:border-ink'}`}>
                      {r.id === 'combo' ? (katakana ? 'キャ' : 'きゃ') : kanaOf(r.rows[0], katakana)}
                    </button>
                  )
                })}
                <button onClick={() => setRows(rows.length === ROWS.length ? [] : ROWS.map((r) => r.id))} className="px-2 text-sm text-muted underline hover:text-ink">{rows.length === ROWS.length ? 'None' : 'All'}</button>
              </div>
            </div>
          )}

          {source === 'kanji' && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="w-16 font-bold">Level</span>
              <div className="flex flex-wrap rounded-2xl border border-line p-0.5 sm:rounded-full">
                {KANJI_LEVELS.map((l) => <button key={l} onClick={() => { setLevel(l); setFrom(1) }} className={seg(level === l)}>{levelLabel(l)}</button>)}
              </div>
              <label>from # <input type="number" min={1} max={kanji.length || 1} value={from} onChange={(e) => setFrom(Math.max(1, Number(e.target.value) || 1))} className="w-16 rounded border border-line bg-paper px-1 py-1" /></label>
              <label>how many <select value={count} onChange={(e) => setCount(Number(e.target.value))} className="rounded border border-line bg-paper px-1 py-1">{[5, 10, 15, 20, 30, 50].map((n) => <option key={n}>{n}</option>)}</select></label>
              <span className="text-muted">of {kanji.length}</span>
            </div>
          )}

          {source === 'words' && (
            <p className="text-sm text-muted">{words.length ? `${Math.min(words.length, 60)} of your saved words (newest first).` : <>No saved words yet. Save words with ☆ when you look them up. <a href="#/words" className="underline">My words →</a></>}</p>
          )}

          <div className="flex flex-wrap items-start gap-2">
            <span className="w-16 pt-1 text-sm font-bold">Sheet</span>
            <div className="grid flex-1 gap-2 sm:grid-cols-3">
              {SHEETS.map(([s, l, d]) => (
                <button key={s} onClick={() => setSheet(s)} aria-pressed={sheet === s}
                  className={`rounded-xl border p-2 text-left text-sm ${sheet === s ? 'border-ink ring-1 ring-ink' : 'border-line hover:border-ink'}`}>
                  <b className="block">{l}</b><span className="text-xs text-muted">{d}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={`Title: ${heading}`} aria-label="Worksheet title"
              className="min-h-11 min-w-0 flex-1 rounded-full border border-line bg-paper px-4 py-1.5 text-sm outline-none focus:border-ink sm:min-h-0" />
            <button onClick={() => window.print()} disabled={!items.length} className="min-h-11 rounded-full bg-ink px-5 py-2 text-card disabled:opacity-40">🖨 Print</button>
          </div>
        </div>
        <p className="text-xs text-muted">Preview below. Tip: in the print dialog choose A4, turn off “Headers and footers”, and turn on “Background graphics” if guide lines look faint.</p>
      </div>

      {/* The sheet itself: what gets printed. */}
      <article className="nn-sheet mt-4 rounded-2xl border border-line bg-card p-4 sm:p-6 print:mt-0 print:rounded-none print:border-0 print:p-0">
        <header className="flex flex-wrap items-end gap-4 border-b border-line pb-2">
          <h2 className="mr-auto font-display text-xl font-bold">{heading}</h2>
          <span className="text-sm">Name ____________</span><span className="text-sm">Date ________</span>
        </header>
        {!items.length && <p className="mt-4 text-sm text-muted print:hidden">Nothing selected yet.</p>}
        {sheet === 'trace' && <TraceSheet items={items} />}
        {sheet === 'vocab' && <VocabSheet items={items} source={source} />}
        {sheet === 'strokes' && <StrokeSheet items={items} />}
        <p className="mt-4 text-[10px] leading-snug text-muted">nihongo-navi · {DATA_ATTRIBUTION}</p>
      </article>
    </div>
  )
}

/** One square writing box with a dashed cross guide. */
function Cell({ ch, kind }: { ch?: string; kind: 'solid' | 'guide' | 'empty' }) {
  return (
    <span className="nn-cell relative grid aspect-square place-items-center border border-line">
      <svg viewBox="0 0 10 10" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
        <path d="M5 0V10M0 5H10" className="stroke-line" strokeWidth={0.08} strokeDasharray="0.4 0.4" fill="none" />
      </svg>
      {ch && kind !== 'empty' && (
        <span lang="ja" className={`relative font-display leading-none text-[min(7vw,2.4rem)] print:text-[11mm] ${kind === 'guide' ? 'nn-guide text-ink/20' : ''}`}>{ch}</span>
      )}
    </span>
  )
}

function TraceSheet({ items }: { items: Item[] }) {
  // Single characters get one row each; longer words get as many boxes per copy as they have characters.
  return (
    <div className="mt-3 space-y-2">
      {items.map((it, i) => {
        const chars = [...it.jp]
        const copies = Math.max(1, Math.floor(10 / chars.length))
        return (
          <div key={i} className="nn-keep">
            {chars.length > 1 && <p className="text-xs text-muted">{it.reading}{it.en && ` · ${it.en}`}</p>}
            <div className="grid grid-cols-10">
              {[...Array(copies)].flatMap((_, c) => chars.map((ch, j) => (
                <Cell key={`${c}-${j}`} ch={ch} kind={c === 0 ? 'solid' : c <= Math.ceil(copies / 2) ? 'guide' : 'empty'} />
              )))}
              {[...Array(Math.max(0, (10 - ((copies * chars.length) % 10)) % 10))].map((_, j) => <Cell key={'e' + j} kind="empty" />)}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function VocabSheet({ items, source }: { items: Item[]; source: Source }) {
  return (
    <table className="mt-3 w-full border-collapse text-left text-sm">
      <thead>
        <tr className="border-b border-line text-xs text-muted">
          <th className="py-1 pr-2">{source === 'kanji' ? 'Kanji' : source === 'kana' ? 'Kana' : 'Word'}</th>
          <th className="py-1 pr-2">{source === 'kanji' ? 'Readings' : source === 'kana' ? 'Sound' : 'Reading'}</th>
          {source !== 'kana' && <th className="py-1 pr-2">Meaning</th>}
          <th className="w-1/4 py-1">Write it</th>
        </tr>
      </thead>
      <tbody>
        {items.map((it, i) => (
          <tr key={i} className="nn-keep border-b border-line">
            <td lang="ja" className="py-2 pr-2 font-display text-2xl">{it.jp}</td>
            <td lang="ja" className="py-2 pr-2">{it.reading}</td>
            {source !== 'kana' && <td className="py-2 pr-2">{it.en}</td>}
            <td className="py-2"><span className="block h-8 border-b border-dashed border-line" /></td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** Strokes 1…i of a character; the newest stroke drawn darker. */
function Step({ paths, upto }: { paths: string[]; upto: number }) {
  return (
    <svg viewBox="0 0 109 109" className="nn-cell aspect-square w-full border border-line" aria-hidden>
      <path d="M54.5 0V109M0 54.5H109" className="stroke-line" strokeDasharray="3 3" fill="none" />
      {paths.slice(0, upto).map((d, i) => (
        <path key={i} d={d} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth={i === upto - 1 ? 5 : 3.5}
          className={i === upto - 1 ? 'stroke-ink' : 'stroke-muted'} />
      ))}
    </svg>
  )
}

function StrokeSheet({ items }: { items: Item[] }) {
  // Words: practise each different character in them.
  const chars = useMemo(() => {
    const seen = new Map<string, Item>()
    for (const it of items) {
      if ([...it.jp].length === 1) { if (!seen.has(it.jp)) seen.set(it.jp, it) }
      else for (const ch of it.jp) if (!seen.has(ch)) seen.set(ch, { jp: ch, reading: '', en: '' })
    }
    return [...seen.values()]
  }, [items])
  return (
    <div className="mt-3 space-y-4">
      {chars.map((it) => (
        <div key={it.jp} className="nn-keep">
          <div className="flex items-baseline gap-2">
            <b lang="ja" className="font-display text-2xl">{it.jp}</b>
            <span className="text-xs text-muted">{it.reading}{it.en && ` · ${it.en}`}{it.paths?.length ? ` · ${it.paths.length} strokes` : ''}</span>
          </div>
          {it.paths?.length ? (
            <div className="mt-1 grid grid-cols-10 gap-0.5">
              {it.paths.slice(0, 20).map((_, i) => <Step key={i} paths={it.paths!} upto={i + 1} />)}
            </div>
          ) : <p className="text-xs text-muted">(stroke order not available for this character)</p>}
          <div className="mt-1 grid grid-cols-10">
            {[...Array(10)].map((_, j) => <Cell key={j} ch={it.jp} kind={j === 0 ? 'solid' : j < 4 ? 'guide' : 'empty'} />)}
          </div>
        </div>
      ))}
    </div>
  )
}
