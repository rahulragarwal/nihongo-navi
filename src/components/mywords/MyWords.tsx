import { useState } from 'react'
import { exportRows } from '../../lib/anki'
import { add, cardId, remove, update, useMyWords, type MyWord } from '../../lib/mywords'
import { toggleBookmark, useNotes } from '../../lib/notes'
import { STATUS_LABEL, statusOf } from '../../lib/srs'
import { Ruby } from '../practice/ui'
import { Speak } from '../Speak'

const STATUS = {
  new: 'border-line text-muted',
  practise: 'border-r-particle/40 bg-r-particle/10 text-r-particle',
  young: 'border-r-action/30 text-r-action',
  known: 'border-r-action/40 bg-r-action/10 text-r-action',
} as const

type Sort = 'new' | 'old' | 'az'

/** My words (#/words): saved words, notes, revise them as flashcards, export for Anki. */
export function MyWords({ arg }: { arg: string }) {
  const words = useMyWords()
  const notes = useNotes()
  const [q, setQ] = useState(arg)
  const [sort, setSort] = useState<Sort>('new')
  const [editing, setEditing] = useState<string | null>(null)
  const [removed, setRemoved] = useState<MyWord | null>(null)

  const query = q.trim().toLowerCase()
  const shown = words
    .filter((w) => !query || [w.jp, w.reading, w.en, w.note ?? '', ...(w.tags ?? [])].join(' ').toLowerCase().includes(query))
    .sort((a, b) => (sort === 'new' ? b.added.localeCompare(a.added) : sort === 'old' ? a.added.localeCompare(b.added) : a.reading.localeCompare(b.reading, 'ja')))

  const del = (w: MyWord) => { remove(w.jp); setRemoved(w) }
  const undo = () => { if (removed) { add(removed); setRemoved(null) } }
  const exportAll = (format: 'anki' | 'csv') =>
    exportRows('my-words', words.map((w) => ({ front: w.jp, back: w.en + (w.note ? ` (${w.note})` : ''), reading: w.reading, tags: ['nihongo-navi', 'my-words', ...(w.tags ?? [])] })), format)

  const bookmarks = Object.entries(notes.bookmarks).sort((a, b) => b[1].added.localeCompare(a[1].added))

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex flex-wrap items-end gap-3">
        <div className="mr-auto">
          <h1 className="font-display text-2xl font-extrabold">単語帳 <span className="font-sans text-xl font-bold">My words</span></h1>
          <p className="text-sm text-muted">{words.length ? `${words.length} saved word${words.length === 1 ? '' : 's'}. They stay in this browser.` : 'Words you save with ☆ appear here.'}</p>
        </div>
        {words.length > 0 && (
          <div className="flex flex-wrap gap-2 text-sm">
            <a href="#/revise/words" className="inline-flex min-h-11 items-center rounded-full bg-ink px-4 py-2 text-card sm:min-h-0">Revise these →</a>
            <button onClick={() => exportAll('anki')} title="Tab-separated text: in Anki use File → Import" className="min-h-11 rounded-full border border-line bg-card px-4 py-2 hover:border-ink sm:min-h-0">Export for Anki</button>
            <button onClick={() => exportAll('csv')} className="min-h-11 rounded-full border border-line bg-card px-4 py-2 hover:border-ink sm:min-h-0">CSV</button>
          </div>
        )}
      </div>

      {words.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-dashed border-line p-6 text-center">
          <p className="text-4xl" aria-hidden>☆</p>
          <p className="mt-2 font-bold">No saved words yet</p>
          <p className="mt-1 text-sm text-muted">Look up a word and tap the ☆ star next to it. Saved words become a flashcard deck you can revise every day.</p>
          <a href="#/" className="mt-4 inline-block rounded-full border border-line bg-card px-4 py-2 text-sm hover:border-ink">Look up a word</a>
        </div>
      ) : (
        <>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search your words, readings, notes…" aria-label="Search my words"
              className="min-h-11 w-full rounded-full border border-line bg-card px-4 py-1.5 text-sm outline-none focus:border-ink sm:min-h-0 sm:w-auto sm:flex-1" />
            <div className="flex rounded-full border border-line bg-card p-0.5 text-sm">
              {([['new', 'Newest'], ['old', 'Oldest'], ['az', 'あ→ん']] as [Sort, string][]).map(([s, l]) => (
                <button key={s} onClick={() => setSort(s)} className={`min-h-11 rounded-full px-3 py-1 sm:min-h-0 ${sort === s ? 'bg-ink text-card' : 'text-muted hover:text-ink'}`}>{l}</button>
              ))}
            </div>
          </div>

          {removed && (
            <p className="mt-3 flex items-center gap-2 rounded-xl bg-faint px-3 py-2 text-sm" role="status">
              Removed <b lang="ja">{removed.jp}</b>
              <button onClick={undo} className="ml-auto rounded-full border border-line bg-card px-3 py-1 hover:border-ink">Undo</button>
            </p>
          )}

          <ul className="mt-3 space-y-2">
            {shown.map((w) => {
              const st = statusOf(cardId(w.jp))
              const isEditing = editing === w.jp
              return (
                <li key={w.jp} className="rounded-2xl border border-line bg-card p-3 sm:p-4">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <a href={`#/word/${encodeURIComponent(w.jp)}`} lang="ja" className="font-display text-2xl font-bold hover:underline">
                      <Ruby jp={w.jp} reading={w.reading !== w.jp ? w.reading : undefined} />
                    </a>
                    <span className="min-w-0 flex-1">
                      <span className="block">{w.en}</span>
                      {w.tags?.length ? <span className="text-xs text-muted">{w.tags.map((t) => `#${t}`).join(' ')}</span> : null}
                    </span>
                    <span className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${STATUS[st]}`}>{STATUS_LABEL[st]}</span>
                    <span className="flex items-center gap-1">
                      <Speak text={w.reading || w.jp} size="sm" slow={false} />
                      <button onClick={() => setEditing(isEditing ? null : w.jp)} aria-label={`Note for ${w.jp}`} title="Add a note"
                        className="grid h-10 min-w-10 place-items-center rounded-full border border-line bg-card px-2 hover:border-ink sm:h-7 sm:min-w-7 sm:text-sm">📝</button>
                      <button onClick={() => del(w)} aria-label={`Remove ${w.jp}`} title="Remove"
                        className="grid h-10 min-w-10 place-items-center rounded-full border border-line bg-card px-2 hover:border-ink sm:h-7 sm:min-w-7 sm:text-sm">✕</button>
                    </span>
                  </div>
                  {w.note && !isEditing && <p className="mt-2 rounded-xl bg-faint px-3 py-2 text-sm">📝 {w.note}</p>}
                  {isEditing && <NoteEditor w={w} onDone={() => setEditing(null)} />}
                </li>
              )
            })}
          </ul>
          {!shown.length && <p className="mt-3 text-sm text-muted">Nothing matches “{q}”.</p>}
        </>
      )}

      {bookmarks.length > 0 && (
        <section className="mt-8">
          <h2 className="text-xs font-bold tracking-widest text-muted uppercase">Bookmarked topics</h2>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {bookmarks.map(([id, b]) => (
              <li key={id} className="flex items-center gap-2 rounded-2xl border border-line bg-card px-3 py-2">
                <a href={`#/learn/${encodeURIComponent(id)}`} className="min-w-0 flex-1 truncate hover:underline">🔖 {b.title}</a>
                <button onClick={() => toggleBookmark(id, b.title)} aria-label={`Remove bookmark ${b.title}`} className="grid h-10 min-w-10 place-items-center rounded-full text-muted hover:text-ink sm:h-7 sm:min-w-7">✕</button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

function NoteEditor({ w, onDone }: { w: MyWord; onDone: () => void }) {
  const [note, setNote] = useState(w.note ?? '')
  const [tags, setTags] = useState((w.tags ?? []).join(', '))
  const save = () => {
    update(w.jp, { note: note.trim() || undefined, tags: tags.split(/[,、\s]+/).map((t) => t.replace(/^#/, '').trim()).filter(Boolean) })
    onDone()
  }
  return (
    <div className="mt-2 space-y-2">
      <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} autoFocus placeholder="Your note: where you saw it, a memory trick, an example…"
        className="w-full rounded-xl border border-line bg-paper px-3 py-2 text-sm outline-none focus:border-ink" />
      <div className="flex flex-wrap items-center gap-2">
        <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="Tags: food, travel" aria-label="Tags"
          className="min-h-11 min-w-0 flex-1 rounded-full border border-line bg-paper px-3 py-1 text-sm outline-none focus:border-ink sm:min-h-0" />
        <button onClick={onDone} className="min-h-11 rounded-full border border-line px-4 py-1 text-sm hover:border-ink sm:min-h-0">Cancel</button>
        <button onClick={save} className="min-h-11 rounded-full bg-ink px-4 py-1 text-sm text-card sm:min-h-0">Save</button>
      </div>
    </div>
  )
}
