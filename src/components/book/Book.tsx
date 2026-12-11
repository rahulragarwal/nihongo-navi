import { useState, useSyncExternalStore } from 'react'
import { BOOK, BOOK_NAME, type BookLesson } from '../../data/textbook'
import { add, get, update, useMyWords } from '../../lib/mywords'
import { convert } from '../../lib/romaji'
import { conjugatedJp, findWord, meaningOf, written } from '../../lib/sentence'
import { getJSON, isObject, onChange, setJSON } from '../../lib/storage'
import { Speak } from '../Speak'

// Textbook companion at #/book and #/book/<lesson>: what each lesson teaches, where to practise
// it in this app, and a place to keep the lesson's words (typed in from the learner's own book).

const KEY = 'nihongo-navi:book'
type Saved = { current: number; done: Record<string, string> }
const EMPTY: Saved = { current: 1, done: {} }
let cache: Saved | null = null
const load = (): Saved => {
  const x = getJSON<Partial<Saved>>(KEY, EMPTY, isObject)
  return { current: Number(x.current) || 1, done: isObject(x.done) ? (x.done as Record<string, string>) : {} }
}
const read = () => (cache ??= load())
const write = (next: Saved) => { cache = next; setJSON(KEY, next); listeners.forEach((f) => f()) }
const listeners = new Set<() => void>()
const subscribe = (fn: () => void) => {
  listeners.add(fn)
  const off = onChange(KEY, () => { cache = load(); fn() })
  return () => { listeners.delete(fn); off() }
}
const useSaved = () => useSyncExternalStore(subscribe, read)

const tagOf = (n: number) => `mnn-${n}`

/** Reading of a conjugated kanji form from its dictionary form: 行きます + 行く/いく → いきます. */
function readingOf(text: string, base: string, baseKana: string): string {
  if (base.startsWith('来')) return ''
  let same = 0
  while (same < text.length && same < base.length && text[same] === base[same]) same++
  const tail = base.length - same
  if (!same || tail > baseKana.length || base.slice(same) !== baseKana.slice(baseKana.length - tail)) return ''
  return baseKana.slice(0, baseKana.length - tail) + text.slice(same)
}

/**
 * Add one typed line (kanji, kana or romaji) to My words with the lesson's tag. Textbooks list
 * verbs in the ます form, so たべます is found through 食べる and saved as 食べます.
 */
async function addWord(line: string, n: number): Promise<'added' | 'tagged' | 'unknown'> {
  const text = line.trim()
  const conv = convert(text)
  if (!conv || (!conv.hasKanji && conv.incomplete)) return 'unknown'
  const typed = conv.hasKanji || /[ァ-ヺ]/.test(text) ? text : conv.hiragana
  const { entries, via } = await findWord(typed)
  const e = entries[0]
  if (!e) return 'unknown'
  const base = written(e)
  const jp = !via ? (conv.hasKanji ? text : base) : conv.hasKanji ? text : conjugatedJp(e, typed, via)
  const reading = !via ? e.kana[0] : conv.hasKanji ? readingOf(text, e.kanji.find((k) => text[0] === k[0]) ?? base, e.kana[0]) : typed
  const tag = tagOf(n)
  const old = get(jp)
  if (old) {
    if (!old.tags?.includes(tag)) update(jp, { tags: [...(old.tags ?? []), tag] })
    return 'tagged'
  }
  add({ jp, reading, en: meaningOf(e), tags: [tag] })
  return 'added'
}

function Words({ n }: { n: number }) {
  const words = useMyWords().filter((w) => w.tags?.includes(tagOf(n)))
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const submit = async () => {
    const lines = text.split(/[\n,、;；]+/).map((l) => l.trim()).filter(Boolean).slice(0, 80)
    if (!lines.length) return
    setBusy(true)
    let ok = 0
    const unknown: string[] = []
    for (const l of lines) { if ((await addWord(l, n)) === 'unknown') unknown.push(l); else ok++ }
    setBusy(false)
    setText(unknown.join('\n'))
    setMsg(`${ok} word${ok === 1 ? '' : 's'} saved.` + (unknown.length ? ` Not in the dictionary: ${unknown.join(', ')}. Check the spelling.` : ''))
  }
  return (
    <section className="rounded-2xl border border-line bg-card p-4">
      <h3 className="font-display text-lg font-bold">Your words for lesson {n}</h3>
      <p className="mt-1 text-sm text-muted">
        Type the new words from your book, one per line, in kanji, kana or romaji. Readings and meanings are filled in from the
        dictionary, and the words become flashcards.
      </p>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} autoCapitalize="off" autoCorrect="off" spellCheck={false}
        aria-label={`New words for lesson ${n}`} placeholder={'たべます\nnomimasu\n学校'}
        className="mt-3 w-full rounded-xl border border-line bg-paper p-3 font-display text-lg outline-none focus:border-ink" />
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button type="button" onClick={submit} disabled={busy || !text.trim()}
          className="min-h-11 rounded-full bg-ink px-4 text-sm font-bold text-card disabled:opacity-50">{busy ? 'Saving…' : 'Save words'}</button>
        {words.length > 0 && <a href="#/revise" className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm hover:border-ink">Practise in Flashcards</a>}
        {words.length > 0 && <a href={`#/words/${tagOf(n)}`} className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm hover:border-ink">Edit in My words</a>}
      </div>
      {msg && <p role="status" className="mt-2 text-sm text-muted">{msg}</p>}
      {words.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2">
          {words.map((w) => (
            <li key={w.jp}>
              <a href={`#/word/${encodeURIComponent(w.jp)}`} title={w.en} className="inline-flex min-h-11 items-baseline gap-2 rounded-xl border border-line px-3 py-2 hover:border-ink">
                <span lang="ja" className="font-display text-lg font-bold">{w.jp}</span>
                <span className="max-w-40 truncate text-xs text-muted">{w.en}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function Lesson({ l }: { l: BookLesson }) {
  const saved = useSaved()
  const done = !!saved.done[l.n]
  const toggle = () => {
    const d = { ...saved.done }
    if (done) delete d[l.n]; else d[l.n] = new Date().toISOString()
    write({ current: done ? l.n : Math.min(l.n + 1, BOOK.length), done: d })
  }
  const link = 'inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm hover:border-ink sm:min-h-9'
  return (
    <div className="space-y-4">
      <nav className="flex flex-wrap items-center gap-2 text-sm" aria-label="Lessons">
        <a href="#/book" className={link}>← All lessons</a>
        {l.n > 1 && <a href={`#/book/${l.n - 1}`} className={link}>Lesson {l.n - 1}</a>}
        {l.n < BOOK.length && <a href={`#/book/${l.n + 1}`} className={link}>Lesson {l.n + 1} →</a>}
      </nav>
      <div>
        <p className="text-sm text-muted">{BOOK_NAME} · {l.n <= 25 ? 'Book I' : 'Book II'}</p>
        <h2 className="font-display text-2xl font-extrabold">Lesson {l.n}: {l.title}</h2>
      </div>
      <ul className="space-y-3">
        {l.points.map((p) => (
          <li key={p.p} className="rounded-2xl border border-line bg-card p-4">
            <div className="flex flex-wrap items-baseline gap-x-3">
              <b lang="ja" className="font-display text-lg">{p.p}</b>
              <span className="text-sm text-muted">{p.en}</span>
            </div>
            <div className="mt-2 flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <p lang="ja" className="font-display text-xl leading-relaxed font-bold break-words">{p.ex}</p>
                <p className="text-sm text-muted">{p.exEn}</p>
              </div>
              <Speak text={p.ex.split(/[→/]/)[0]} size="sm" />
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {!/[→]/.test(p.ex) && <a href={`#/word/${encodeURIComponent(p.ex.replace(/[。？！]$/, ''))}`} className={link}>Break it down</a>}
              {p.href && <a href={p.href} onClick={() => window.scrollTo({ top: 0 })} className={link}>Lesson in this app</a>}
            </div>
          </li>
        ))}
      </ul>
      {l.practice && (
        <p className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted">Practise:</span>
          {l.practice.map(([name, href]) => <a key={href} href={href} className={link}>{name}</a>)}
        </p>
      )}
      <Words n={l.n} />
      <button type="button" onClick={toggle} className={`min-h-11 rounded-full px-5 text-sm font-bold ${done ? 'border border-line bg-card' : 'bg-ink text-card'}`}>
        {done ? '✓ Finished. Mark as not finished' : `I have finished lesson ${l.n}`}
      </button>
    </div>
  )
}

export function Book({ arg }: { arg: string }) {
  const saved = useSaved()
  const all = useMyWords()
  const l = BOOK.find((x) => x.n === Number(arg))
  if (l) return <Lesson key={l.n} l={l} />
  const count = (n: number) => all.filter((w) => w.tags?.includes(tagOf(n))).length
  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-2xl font-extrabold">Textbook companion</h2>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          Studying with <b className="text-ink">{BOOK_NAME}</b>? Pick the lesson you are on. You get its grammar with new example
          sentences to break down, the matching lessons and quizzes in this app, and a place to keep the lesson's words as flashcards.
        </p>
        <a href={`#/book/${saved.current}`} className="mt-3 inline-flex min-h-11 items-center rounded-full bg-ink px-5 text-sm font-bold text-card">
          Continue: lesson {saved.current} →
        </a>
      </div>
      {[[1, 25, 'Book I (lessons 1–25)'], [26, 50, 'Book II (lessons 26–50)']].map(([from, to, name]) => (
        <section key={name}>
          <h3 className="font-display text-lg font-bold">{name}</h3>
          <ol className="mt-2 grid gap-2 sm:grid-cols-2">
            {BOOK.filter((x) => x.n >= Number(from) && x.n <= Number(to)).map((x) => (
              <li key={x.n}>
                <a href={`#/book/${x.n}`} aria-current={x.n === saved.current ? 'step' : undefined}
                  className={`flex min-h-14 items-center gap-3 rounded-2xl border bg-card px-3 py-2 hover:border-ink ${x.n === saved.current ? 'border-ink' : 'border-line'}`}>
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-line text-sm font-bold">{saved.done[x.n] ? '✓' : x.n}</span>
                  <span className="min-w-0 flex-1">
                    <b className="block truncate">{x.title}</b>
                    <span lang="ja" className="block truncate text-xs text-muted">{x.points.map((p) => p.p).join(' · ')}</span>
                  </span>
                  {count(x.n) > 0 && <span className="shrink-0 text-xs text-muted">{count(x.n)} words</span>}
                </a>
              </li>
            ))}
          </ol>
        </section>
      ))}
      <p className="max-w-2xl text-xs text-muted">
        This is an independent study aid. It is not affiliated with or endorsed by the publisher of {BOOK_NAME}. It lists the grammar
        each lesson covers in its own words with its own examples, and contains no text from the book. Lesson contents can differ
        slightly between editions.
      </p>
    </div>
  )
}
