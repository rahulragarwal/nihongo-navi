import { useEffect, useMemo, useState } from 'react'
import { ROLE_ORDER, ROLES } from '../../data/roles'
import { analyze, type Analysis } from '../../lib/sentence'
import { bulkEngine } from '../../lib/engine'
import { play } from '../../lib/sfx'
import { canSpeak, speak } from '../../lib/speech'
import { canTranslate } from '../../lib/translate'
import { ImageReader } from './ImageReader'
import { ReadSentence } from './ReadSentence'
import { forAnalysis, SAMPLES, splitText } from './text'

const KEY = 'nn-reader-text'
const FURI_KEY = 'nn-reader-furigana'
const MAX_SENTENCES = 200

/** On/off chip: filled when pressed, with a check so state doesn't rely on colour alone. */
const CHIP = (on: boolean) => `inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 py-2 text-sm sm:min-h-0 ${on ? 'border-ink bg-ink text-card' : 'border-line bg-card text-muted hover:border-ink hover:text-ink'}`
const PILL = 'min-h-11 rounded-full border border-line bg-card px-4 py-2 text-sm hover:border-ink sm:min-h-0'

/** Reader: paste Japanese, read it sentence by sentence with colours, readings and tap-to-look-up. */
export function Reader(_props: { arg: string }) {
  const [text, setText] = useState(() => localStorage.getItem(KEY) ?? '')
  const [settled, setSettled] = useState(text) // text after typing pauses
  const [furigana, setFurigana] = useState(() => localStorage.getItem(FURI_KEY) !== 'off')
  // 縦書き: top to bottom, right to left, like books and newspapers.
  const [vertical, setVertical] = useState(() => localStorage.getItem('nn-reader-vertical') === 'on')
  const toggleVertical = () => { play('tap'); setVertical((v) => { localStorage.setItem('nn-reader-vertical', v ? 'off' : 'on'); return !v }) }
  const [image, setImage] = useState(false)
  const [cache, setCache] = useState<Record<string, Analysis>>({})
  const [picked, setPicked] = useState<{ s: number; w: number } | null>(null)
  const [en, setEn] = useState<Set<number>>(new Set())
  const [canEn, setCanEn] = useState(false)

  useEffect(() => { canTranslate().then((s) => setCanEn(s !== 'unavailable')) }, [])

  // Save and re-read shortly after typing stops.
  useEffect(() => {
    const t = setTimeout(() => {
      localStorage.setItem(KEY, text)
      setSettled(text)
    }, 400)
    return () => clearTimeout(t)
  }, [text])

  const paragraphs = useMemo(() => splitText(settled), [settled])
  const flat = useMemo(() => paragraphs.flat().slice(0, MAX_SENTENCES), [paragraphs])
  // Each paragraph with the index of its first sentence, so sentences have one running number.
  const starts = useMemo(() => paragraphs.map((_, pi) => paragraphs.slice(0, pi).reduce((sum, p) => sum + p.length, 0)), [paragraphs])

  // Analyse sentences we haven't seen yet.
  useEffect(() => {
    const todo = [...new Set(flat.map(forAnalysis))].filter((k) => !(k in cache))
    if (!todo.length) return
    let live = true
    Promise.all(todo.map(async (k) => [k, await analyze(k, bulkEngine())] as const)).then((done) => {
      if (live) setCache((c) => ({ ...c, ...Object.fromEntries(done) }))
    })
    return () => { live = false }
  }, [flat, cache])

  const load = (t: string) => {
    setText(t)
    setSettled(t)
    localStorage.setItem(KEY, t)
    setPicked(null)
    setEn(new Set())
  }
  const toggleFuri = () => {
    play('tap')
    setFurigana((f) => { localStorage.setItem(FURI_KEY, f ? 'off' : 'on'); return !f })
  }
  const whole = flat.map((s) => s.body + s.end).join('')

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold">Reader <span lang="ja" className="font-display text-muted">読む</span></h1>
        <p className="mt-1 text-muted">Paste or type Japanese. Tap any word to hear it and see what it means.</p>
      </header>

      <section className="rounded-2xl border border-line bg-card p-4">
        <label htmlFor="reader-text" className="text-xs font-bold tracking-widest text-muted uppercase">Your text</label>
        <textarea id="reader-text" lang="ja" value={text} onChange={(e) => setText(e.target.value)} rows={4}
          placeholder="ここに日本語を貼り付けてください。 (Paste Japanese here.)"
          className="mt-2 block w-full resize-y rounded-xl border border-line bg-paper px-3 py-2 font-display text-lg focus:border-ink focus:outline-none" />
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted">Try:</span>
          {SAMPLES.map((s) => (
            <button key={s.title} type="button" onClick={() => { play('tap'); load(s.text) }} className={PILL}>{s.title}</button>
          ))}
          <span className="hidden flex-1 sm:block" />
          <button type="button" onClick={() => { play('tap'); setImage((v) => !v) }} aria-expanded={image} className={PILL}>📷 Read from image</button>
          {text && <button type="button" onClick={() => load('')} className={`${PILL} text-muted`}>Clear</button>}
        </div>
      </section>

      {image && <ImageReader onText={(t) => { load(t); setImage(false) }} />}

      {flat.length > 0 && (
        <section className="rounded-2xl border border-line bg-card p-4 sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={toggleFuri} aria-pressed={furigana} className={CHIP(furigana)}>
              <span aria-hidden className="w-3 text-center">{furigana ? '✓' : ''}</span>
              <ruby lang="ja" className="font-display" aria-hidden>漢<rt className="text-[0.55em]">かん</rt></ruby> Readings
            </button>
            <button type="button" onClick={toggleVertical} aria-pressed={vertical} className={CHIP(vertical)}>
              <span aria-hidden className="w-3 text-center">{vertical ? '✓' : ''}</span>
              <span lang="ja" className="font-display" aria-hidden>縦</span> Vertical
            </button>
            {canSpeak && <button type="button" onClick={() => speak(whole)} className={PILL}>🔊 Read it all</button>}
            {canSpeak && <button type="button" onClick={() => speak(whole, true)} className={PILL}>🐢 Slowly</button>}
          </div>

          <div className={vertical ? 'nn-vertical mt-3 max-h-[75vh] overflow-x-auto' : 'mt-3 divide-y divide-line/60'}>
            {paragraphs.map((p, pi) => (
              <div key={pi} className="py-2">
                {p.map((s, si) => {
                  const i = starts[pi] + si
                  if (i >= MAX_SENTENCES) return null
                  return (
                    <ReadSentence key={i} s={s} a={cache[forAnalysis(s)]} furigana={furigana}
                      picked={picked?.s === i ? picked.w : null}
                      onPick={(w) => setPicked(w === null ? null : { s: i, w })}
                      translate={canEn} showEn={en.has(i)}
                      onToggleEn={() => setEn((set) => { const next = new Set(set); if (next.has(i)) next.delete(i); else next.add(i); return next })} />
                  )
                })}
              </div>
            ))}
          </div>
          {paragraphs.flat().length > MAX_SENTENCES && <p className="mt-2 text-sm text-muted">Showing the first {MAX_SENTENCES} sentences.</p>}

          <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 border-t border-line pt-3 text-xs text-muted" aria-label="Colour key">
            {ROLE_ORDER.filter((r) => r !== 'mark').map((r) => (
              <li key={r} className="flex items-center gap-1.5"><span className={`h-2.5 w-2.5 rounded-full ${ROLES[r].dot}`} />{ROLES[r].label}</li>
            ))}
          </ul>
          {!canEn && <p className="mt-2 text-xs text-muted">Full-sentence translation needs Chrome 138+ (on-device, nothing is sent).</p>}
        </section>
      )}
    </div>
  )
}
