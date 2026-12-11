import { useEffect, useMemo, useState } from 'react'
import { toHiragana, toKatakana } from 'wanakana'
import type { Kanji } from '../../data/kanji'
import { loadKanjiChar, loadKanjiIndex, loadKanjiParts, loadKanjiWords, type KanjiIndexRow, type KanjiParts, type KanjiWord } from '../../lib/kanjiDeck'
import { setStory, useNotes } from '../../lib/notes'
import { statusOf } from '../../lib/srs'
import { SaveWord } from '../mywords/SaveWord'
import { Speak } from '../Speak'
import { StrokeOrder } from '../StrokeOrder'

const KANJI_RE = /[㐀-鿿豈-﫿𠀀-𪛟]/u
const LEVELS = [5, 4, 3, 2, 1] as const
const PAGE = 240

/** Shared async loader with a fallback while loading. */
function useData<T>(load: () => Promise<T>, init: T, key: string): T {
  const [state, setState] = useState<{ key: string; value: T }>({ key: '', value: init })
  useEffect(() => {
    let live = true
    load().then((value) => live && setState({ key, value }))
    return () => { live = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return state.key === key ? state.value : init
}

/** #/kanji/ explorer · #/kanji/parts/亻木 parts picker · #/kanji/日 one kanji. */
export function KanjiPage({ arg }: { arg: string }) {
  const index = useData(loadKanjiIndex, [] as KanjiIndexRow[], 'index')
  const parts = useData(loadKanjiParts, { radicals: [], kanji: {} } as KanjiParts, 'parts')
  if (arg.startsWith('parts/') || arg === 'parts') return <Explorer key={arg} index={index} parts={parts} initialParts={[...arg.slice(6)]} />
  const ch = [...arg].find((c) => KANJI_RE.test(c))
  if (ch) return <Detail key={ch} ch={ch} index={index} parts={parts} />
  return <Explorer index={index} parts={parts} initialParts={null} />
}

// ---------------------------------------------------------------- explorer

function Explorer({ index, parts, initialParts }: { index: KanjiIndexRow[]; parts: KanjiParts; initialParts: string[] | null }) {
  const [mode, setMode] = useState<'level' | 'parts'>(initialParts ? 'parts' : 'level')
  const [level, setLevel] = useState<number>(5) // N5 first: a short, beginner-sized grid
  const [q, setQ] = useState('')
  const [limit, setLimit] = useState(PAGE)
  const [picked, setPicked] = useState<string[]>(initialParts ?? [])

  // A parts link (from a kanji page) may use the display form (亻); map back to RADKFILE keys (化).
  const keyOf = useMemo(() => new Map(parts.radicals.flatMap(([key, disp]) => [[key, key], [disp, key]])), [parts])
  const pickedKeys = picked.map((p) => keyOf.get(p) ?? p)

  const query = q.trim().toLowerCase()
  const kana = query ? [toHiragana(query), toKatakana(query)] : []
  const matchText = (r: KanjiIndexRow) => !query || r[0] === q.trim() || r[2].toLowerCase().includes(query) || kana.some((k) => r[3].includes(k) || r[4].includes(k))

  const partsOf = (k: string) => (parts.kanji[k] ?? '').split(' ')
  const byParts = pickedKeys.length ? index.filter((r) => { const p = partsOf(r[0]); return pickedKeys.every((x) => p.includes(x)) }) : []
  // Radicals that still lead somewhere given the current picks.
  const possible = new Set((pickedKeys.length ? byParts : index).flatMap((r) => partsOf(r[0])))

  const rows = mode === 'level'
    ? index.filter((r) => (!level || r[1] === level) && matchText(r))
    : byParts.filter(matchText).sort((a, b) => a[5] - b[5])

  const seg = (on: boolean) => `min-h-11 rounded-full px-3 py-1 text-sm whitespace-nowrap sm:min-h-0 ${on ? 'bg-ink text-card' : 'text-muted hover:text-ink'}`
  const toggle = (key: string) => { setPicked((p) => (p.includes(key) ? p.filter((x) => x !== key) : [...p, key])); setLimit(PAGE) }

  // Radicals grouped by stroke count.
  const groups = useMemo(() => {
    const m = new Map<number, [string, string, number][]>()
    for (const r of parts.radicals) m.set(r[2], [...(m.get(r[2]) ?? []), r])
    return [...m.entries()]
  }, [parts])

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="font-display text-2xl font-extrabold">漢字 <span className="font-sans text-xl font-bold">Kanji explorer</span></h1>
      <p className="text-sm text-muted">{index.length ? `${index.length} kanji from JLPT N5 to N1.` : 'Loading kanji…'} Tap one to see its strokes, readings and words.</p>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <div className="flex rounded-full border border-line bg-card p-0.5">
          <button onClick={() => setMode('level')} className={seg(mode === 'level')}>By level</button>
          <button onClick={() => setMode('parts')} className={seg(mode === 'parts')}>By parts</button>
        </div>
        {mode === 'level' && (
          <div className="flex flex-wrap rounded-2xl border border-line bg-card p-0.5 sm:rounded-full">
            <button onClick={() => { setLevel(0); setLimit(PAGE) }} className={seg(level === 0)}>All</button>
            {LEVELS.map((n) => <button key={n} onClick={() => { setLevel(n); setLimit(PAGE) }} className={seg(level === n)}>N{n}</button>)}
          </div>
        )}
        <input value={q} onChange={(e) => { setQ(e.target.value); setLimit(PAGE) }} placeholder="Filter: water, mizu, すい…" aria-label="Filter by meaning or reading"
          className="min-h-11 w-full rounded-full border border-line bg-card px-4 py-1.5 text-sm outline-none focus:border-ink sm:min-h-0 sm:w-auto sm:flex-1" />
      </div>

      {mode === 'parts' && (
        <div className="mt-4 rounded-2xl border border-line bg-card p-3">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted">{pickedKeys.length ? 'Kanji containing' : 'Pick the parts you can see in the kanji:'}</span>
            {pickedKeys.map((k) => {
              const disp = parts.radicals.find((r) => r[0] === k)?.[1] ?? k
              return <button key={k} onClick={() => toggle(k)} lang="ja" className="min-h-11 rounded-full bg-ink px-3 py-0.5 font-display text-lg text-card sm:min-h-0" aria-label={`Remove part ${disp}`}>{disp} ✕</button>
            })}
            {pickedKeys.length > 0 && <button onClick={() => setPicked([])} className="ml-auto min-h-11 text-muted underline hover:text-ink sm:min-h-0">Clear</button>}
          </div>
          {!parts.radicals.length && <p className="mt-2 text-sm text-muted">Parts data isn't available yet.</p>}
          <div className="mt-2 max-h-64 overflow-y-auto pr-1">
            {groups.map(([strokes, rads]) => (
              <div key={strokes} className="flex flex-wrap items-center gap-1 py-0.5">
                <span className="w-6 shrink-0 text-center text-xs font-bold text-muted" title={`${strokes} strokes`}>{strokes}</span>
                {rads.map(([key, disp]) => {
                  const on = pickedKeys.includes(key)
                  const off = !on && !possible.has(key)
                  return (
                    <button key={key} onClick={() => toggle(key)} disabled={off} lang="ja" title={key !== disp ? `${disp} (${key})` : disp}
                      className={`grid h-10 w-10 place-items-center rounded-lg border font-display text-lg sm:h-8 sm:w-8 sm:text-base ${on ? 'border-ink bg-ink text-card' : off ? 'border-transparent text-line' : 'border-line hover:border-ink'}`}>{disp}</button>
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      )}

      {(mode === 'level' || pickedKeys.length > 0) && (
        <>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
            <p>{rows.length} kanji</p>
            {/* Key for the little bar under each kanji. */}
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs" aria-label="Colour key">
              <span className="flex items-center gap-1"><span className="h-1 w-4 rounded-full bg-r-action" aria-hidden />Known (21+ days)</span>
              <span className="flex items-center gap-1"><span className="h-1 w-4 rounded-full bg-r-action/40" aria-hidden />Young</span>
              <span className="flex items-center gap-1"><span className="h-1 w-4 rounded-full bg-r-particle" aria-hidden />Learning</span>
              <span className="flex items-center gap-1"><span className="h-1 w-4 rounded-full bg-faint ring-1 ring-line" aria-hidden />New</span>
            </p>
          </div>
          <ul className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))] gap-2">
            {rows.slice(0, limit).map((r) => {
              const st = statusOf('kj:' + r[0])
              return (
                <li key={r[0]}>
                  <a href={`#/kanji/${encodeURIComponent(r[0])}`} title={`${r[2]} · N${r[1]}`} aria-label={`${r[0]}: ${r[2].split(',')[0]}${st === 'known' ? ', known' : st === 'young' ? ', young' : st === 'practise' ? ', learning' : ''}`}
                    className="flex h-full flex-col items-center rounded-xl border border-line bg-card px-1 py-2 hover:border-ink">
                    <span lang="ja" className="font-display text-3xl leading-tight font-bold">{r[0]}</span>
                    <span className="w-full truncate text-center text-[13px] leading-snug text-muted">{r[2].split(',')[0]}</span>
                    <span className={`mt-1 h-1 w-6 rounded-full ${st === 'known' ? 'bg-r-action' : st === 'young' ? 'bg-r-action/40' : st === 'practise' ? 'bg-r-particle' : 'bg-faint'}`} aria-hidden />
                  </a>
                </li>
              )
            })}
          </ul>
          {rows.length > limit && (
            <button onClick={() => setLimit(limit + PAGE * 2)} className="mt-3 min-h-11 w-full rounded-full border border-line bg-card px-4 py-2 text-sm hover:border-ink">Show more ({rows.length - limit} left)</button>
          )}
        </>
      )}
    </div>
  )
}

// ---------------------------------------------------------------- one kanji

function Detail({ ch, index, parts }: { ch: string; index: KanjiIndexRow[]; parts: KanjiParts }) {
  const k = useData<Kanji | undefined | null>(() => loadKanjiChar(ch), null, ch)
  const words = useData<KanjiWord[] | null>(() => loadKanjiWords(ch), null, ch)
  const notes = useNotes()
  const row = index.find((r) => r[0] === ch)
  const mine = notes.stories[ch] ?? ''
  const [draft, setDraft] = useState<string | null>(null)

  const inIndex = new Set(index.map((r) => r[0]))
  const comps = (parts.kanji[ch] ?? '').split(' ').filter((p) => p && p !== ch)
  const display = (key: string) => parts.radicals.find((r) => r[0] === key)?.[1] ?? key

  const meaning = k?.meaning ?? row?.[2] ?? ''
  const on = k?.on ?? row?.[3] ?? ''
  const kun = k?.kun ?? row?.[4] ?? ''
  const jlpt = k?.jlpt ?? row?.[1]
  const strokes = k?.strokes ?? row?.[5]

  if (k === undefined && !row) {
    return (
      <div className="mx-auto max-w-3xl">
        <a href="#/kanji/" className="text-sm text-muted hover:text-ink">← All kanji</a>
        <div className="mt-4 rounded-2xl border border-dashed border-line p-6 text-center"><h1 lang="ja" className="font-display text-5xl">{ch}</h1>
          <span className="text-sm text-muted">This kanji isn't in the JLPT lists here. <a className="underline" href={`#/word/${encodeURIComponent(ch)}`}>Look it up in the dictionary →</a></span></div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl">
      <a href="#/kanji/" className="inline-flex min-h-11 items-center text-sm text-muted hover:text-ink sm:min-h-0">← All kanji</a>

      <div className="mt-2 rounded-2xl border border-line bg-card p-4 sm:p-5">
        {/* Phones: glyph + stroke pad on row 1, text full width below. sm+: glyph · text · pad. */}
        <div className="flex flex-wrap items-start justify-between gap-5 sm:justify-start">
          <h1 className="order-1 font-display text-8xl leading-none font-extrabold sm:text-9xl"><span lang="ja">{ch}</span><span className="sr-only">: {meaning || 'kanji'}</span></h1>
          <div className="order-3 min-w-0 basis-full sm:order-2 sm:flex-1 sm:basis-0">
            <p className="text-xl font-bold">{meaning}</p>
            <p className="text-sm text-muted">{strokes ? `${strokes} strokes` : ''}{jlpt ? ` · JLPT N${jlpt}` : ''}</p>
            <dl className="mt-3 space-y-1.5 text-base">
              {on && <div className="flex flex-wrap items-center gap-2"><dt className="w-10 text-xs text-muted" title="Chinese-derived reading, used in compounds">on</dt><dd lang="ja">{on}</dd></div>}
              {kun && <div className="flex flex-wrap items-center gap-2"><dt className="w-10 text-xs text-muted" title="Native Japanese reading, used alone">kun</dt><dd lang="ja">{kun}</dd></div>}
            </dl>
            <p className="mt-3 text-xs text-muted">on = Chinese-style reading (in compounds) · kun = Japanese reading (on its own)</p>
          </div>
          {k?.paths?.length ? <div className="order-2 sm:order-3"><StrokeOrder key={ch} paths={k.paths} size={150} /></div> : null}
        </div>

        {comps.length > 0 && (
          <div className="mt-4">
            <p className="text-xs font-bold tracking-widest text-muted uppercase">Parts</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              {comps.map((p) => {
                const disp = display(p)
                const href = inIndex.has(disp) ? `#/kanji/${encodeURIComponent(disp)}` : `#/kanji/parts/${encodeURIComponent(p)}`
                return <a key={p} href={href} lang="ja" title={inIndex.has(disp) ? `Open ${disp}` : `Kanji with ${disp}`} className="grid h-11 min-w-11 place-items-center rounded-lg border border-line px-2 font-display text-xl hover:border-ink">{disp}</a>
              })}
              <a href={`#/kanji/parts/${encodeURIComponent(comps.join(''))}`} className="ml-1 inline-flex min-h-11 items-center text-sm text-muted underline hover:text-ink sm:min-h-0">Kanji with the same parts →</a>
            </div>
          </div>
        )}
        {k?.parts && k.parts.length > 0 && (
          <p className="mt-3 text-sm text-muted">{k.parts.map((p) => `${p.k} ${p.m}`).join(' + ')} = <b lang="ja" className="text-ink">{ch}</b></p>
        )}

        {/* Memory story: the learner's own overrides the built-in one in Revise too. */}
        <div className="mt-4">
          <p className="text-xs font-bold tracking-widest text-muted uppercase">Memory story</p>
          {draft === null ? (
            <div className="mt-1.5 rounded-xl bg-faint px-3 py-2 text-sm">
              {mine ? <p>💡 <span className="text-xs font-bold text-muted">Your story: </span>{mine}</p> : k?.story ? <p>💡 {k.story}</p> : <p className="text-muted">No story yet. A silly picture in your head makes a kanji stick.</p>}
              {mine && k?.story && <p className="mt-1 text-xs text-muted">Built-in: {k.story}</p>}
              <button onClick={() => setDraft(mine || '')} className="mt-2 min-h-11 rounded-full border border-line bg-card px-3 py-1 text-sm hover:border-ink sm:min-h-0">{mine ? 'Edit your story' : 'Write your own story'}</button>
            </div>
          ) : (
            <div className="mt-1.5 space-y-2">
              <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={3} autoFocus
                placeholder={comps.length ? `e.g. use the parts ${comps.map(display).join(' + ')} in a little scene that means “${meaning.split(',')[0]}”` : 'Your memory story…'}
                className="w-full rounded-xl border border-line bg-paper px-3 py-2 text-sm outline-none focus:border-ink" />
              <div className="flex flex-wrap gap-2 text-sm">
                <button onClick={() => { setStory(ch, draft); setDraft(null) }} className="min-h-11 rounded-full bg-ink px-4 py-1 text-card sm:min-h-0">Save</button>
                <button onClick={() => setDraft(null)} className="min-h-11 rounded-full border border-line px-4 py-1 hover:border-ink sm:min-h-0">Cancel</button>
                {mine && <button onClick={() => { setStory(ch, ''); setDraft(null) }} className="ml-auto min-h-11 text-muted underline hover:text-ink sm:min-h-0">Delete my story</button>}
              </div>
            </div>
          )}
        </div>
      </div>

      <section className="mt-5">
        <h2 className="text-xs font-bold tracking-widest text-muted uppercase">Words with {ch}</h2>
        {words === null ? <p className="mt-2 text-sm text-muted">Loading…</p> : words.length === 0 ? <p className="mt-2 text-sm text-muted">No common words found.</p> : (
          <ul className="mt-2 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card">
            {words.map(([w, r, en]) => (
              <li key={w + r} className="flex items-center gap-2 px-3 py-1.5 sm:gap-3 sm:px-4">
                <a href={`#/word/${encodeURIComponent(w)}`} className="flex min-h-11 min-w-0 flex-1 flex-wrap content-center items-baseline gap-x-2 hover:underline sm:min-h-0">
                  <b lang="ja" className="font-display text-xl">{[...w].map((c, i) => <span key={i} className={c === ch ? 'text-r-topic' : ''}>{c}</span>)}</b>
                  <span lang="ja" className="text-sm text-muted">{r}</span>
                  <span className="min-w-0 truncate text-sm">{en}</span>
                </a>
                <Speak text={r} size="sm" slow={false} />
                {en && <SaveWord jp={w} reading={r} en={en} />}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
