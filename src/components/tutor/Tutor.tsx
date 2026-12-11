import { useEffect, useRef, useState, type ReactNode } from 'react'
import { play } from '../../lib/sfx'
import { speak } from '../../lib/speech'
import { askTutor, hasWebGPU, isDownloaded, loadedModel, loadTutor, MODELS, stopTutor, type ChatMessage } from '../../lib/tutor'

const CHAT_KEY = 'nn-tutor-chat'
const MODEL_KEY = 'nn-tutor-model'
const PILL = 'min-h-11 rounded-full border border-line bg-card px-4 py-2 text-sm hover:border-ink disabled:opacity-50 sm:min-h-0'
const PRIMARY = 'min-h-11 rounded-full bg-ink px-4 py-2 text-sm text-card disabled:opacity-50 sm:min-h-0'

const QUICK: { label: string; prompt: string }[] = [
  { label: 'Check my sentence', prompt: 'Please check my sentence: ' },
  { label: 'Explain は vs が', prompt: 'Explain the difference between は and が with two short examples.' },
  { label: 'Quiz me on verbs', prompt: 'Quiz me on basic verbs (ます form). Ask one question at a time.' },
  { label: 'Teach me a phrase', prompt: 'Teach me one useful everyday phrase and when to use it.' },
]

const LEARN_LINKS: [string, string][] = [
  ['#/learn/particles', 'Particles: は が を に で'],
  ['#/learn/grammar', 'Grammar patterns'],
  ['#/learn/conjugation', 'Verb conjugation'],
  ['#/read', 'Reader: tap words in any text'],
  ['#/practice', 'Practice exercises'],
]

type Status = 'idle' | 'loading' | 'ready' | 'error'

function loadChat(): ChatMessage[] {
  try { return JSON.parse(localStorage.getItem(CHAT_KEY) ?? '[]') as ChatMessage[] } catch { return [] }
}

/** Opt-in AI tutor running a small model on the user's own GPU. */
export function Tutor(_props: { arg: string }) {
  const [gpu, setGpu] = useState<boolean | null>(null)
  const [model, setModel] = useState(() => localStorage.getItem(MODEL_KEY) ?? MODELS[0].id)
  const [cached, setCached] = useState<Record<string, boolean>>({})
  const [status, setStatus] = useState<Status>(() => (loadedModel() ? 'loading' : 'idle'))
  const [progress, setProgress] = useState({ progress: 0, text: '' })
  const [error, setError] = useState('')
  const [chat, setChat] = useState<ChatMessage[]>(loadChat)
  const [draft, setDraft] = useState('')
  const [streaming, setStreaming] = useState(false)
  const input = useRef<HTMLTextAreaElement>(null)
  const end = useRef<HTMLDivElement>(null)

  useEffect(() => {
    hasWebGPU().then(setGpu)
    Promise.all(MODELS.map(async (m) => [m.id, await isDownloaded(m.id)] as const)).then((r) => setCached(Object.fromEntries(r)))
    // Coming back to the page: reattach to the model that is loaded (or still loading).
    const id = loadedModel()
    if (id) loadTutor(id, setProgress).then(() => setStatus('ready'), () => setStatus('idle'))
  }, [])

  useEffect(() => { if (!streaming) localStorage.setItem(CHAT_KEY, JSON.stringify(chat)) }, [chat, streaming])
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }) }, [chat])

  const start = async () => {
    play('tap')
    localStorage.setItem(MODEL_KEY, model)
    setStatus('loading')
    setError('')
    try {
      await loadTutor(model, setProgress)
      setStatus('ready')
      setCached((c) => ({ ...c, [model]: true }))
      play('level')
    } catch (e) {
      setStatus('error')
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  const send = async (text: string) => {
    const q = text.trim()
    if (!q || streaming) return
    play('tap')
    const history: ChatMessage[] = [...chat, { role: 'user', content: q }]
    setChat([...history, { role: 'assistant', content: '' }])
    setDraft('')
    setStreaming(true)
    try {
      await askTutor(history, (t) => setChat([...history, { role: 'assistant', content: t }]))
    } catch (e) {
      setChat([...history, { role: 'assistant', content: `(Something went wrong: ${e instanceof Error ? e.message : String(e)})` }])
    } finally {
      setStreaming(false)
    }
  }

  const quick = (prompt: string) => {
    if (prompt.endsWith(': ')) { setDraft(prompt); input.current?.focus(); return }
    void send(prompt)
  }

  const current = MODELS.find((m) => m.id === (loadedModel() ?? model)) ?? MODELS[0]

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold">AI tutor <span lang="ja" className="font-display text-muted">先生</span></h1>
        <p className="mt-1 text-muted">Ask grammar questions, get your sentences checked, or be quizzed. Runs entirely on your device.</p>
      </header>

      {gpu === null && <p className="rounded-2xl border border-line bg-card p-4 text-muted">Checking your device…</p>}

      {gpu === false && (
        <section className="rounded-2xl border border-line bg-card p-4 sm:p-6">
          <p className="text-lg font-bold">This device can't run the AI tutor</p>
          <p className="mt-1 text-muted">
            The tutor runs a language model on your graphics chip using WebGPU, which this browser doesn't offer. Try a recent Chrome or Edge on a laptop or desktop
            (or Safari 26 on a newer Mac / iPhone). Everything else in the app works without it.
          </p>
          <p className="mt-4 text-xs font-bold tracking-widest text-muted uppercase">Learn the same things here</p>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {LEARN_LINKS.map(([href, label]) => (
              <li key={href}><a href={href} className="block rounded-xl border border-line px-3 py-2.5 hover:border-ink">{label} →</a></li>
            ))}
          </ul>
        </section>
      )}

      {gpu && status !== 'ready' && (
        <section className="rounded-2xl border border-line bg-card p-4 sm:p-6">
          <p className="text-lg font-bold">Before you start</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
            <li><b>Private:</b> the model runs in this browser tab on your own GPU (WebGPU). Your messages are never sent to a server.</li>
            <li><b>One-time download:</b> the model is downloaded once and cached by your browser. Use Wi-Fi; later visits start much faster.</li>
            <li><b>Needs memory:</b> best on a laptop or desktop. Phones may be slow or run out of memory.</li>
            <li><b>It makes mistakes:</b> small models get things wrong sometimes. Double-check with the dictionary and Learn pages.</li>
          </ul>
          <fieldset className="mt-4" disabled={status === 'loading'}>
            <legend className="text-xs font-bold tracking-widest text-muted uppercase">Choose a model</legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              {MODELS.map((m) => (
                <label key={m.id} className={`flex cursor-pointer flex-col gap-0.5 rounded-xl border p-3 text-sm ${model === m.id ? 'border-ink' : 'border-line hover:border-ink'}`}>
                  <span className="flex items-center gap-2">
                    <input type="radio" name="model" value={m.id} checked={model === m.id} onChange={() => setModel(m.id)} />
                    <b>{m.name}</b>
                  </span>
                  <span className="text-muted">{cached[m.id] ? 'Downloaded ✓' : `Download ${m.download}`} · needs {m.memory} GPU memory</span>
                  <span>{m.note}</span>
                </label>
              ))}
            </div>
          </fieldset>
          {status === 'loading' ? (
            <div className="mt-4" aria-live="polite">
              <p className="text-sm">{cached[model] ? 'Starting the tutor…' : 'Downloading the model…'} {Math.round(progress.progress * 100)}%</p>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-faint" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress.progress * 100)}>
                <div className="h-full rounded-full bg-ink transition-[width] motion-reduce:transition-none" style={{ width: `${progress.progress * 100}%` }} />
              </div>
              <p className="mt-1 truncate text-xs text-muted">{progress.text}</p>
            </div>
          ) : (
            <button type="button" onClick={() => void start()} className={`${PRIMARY} mt-4`}>
              {cached[model] ? 'Start the tutor' : `Download & start (${MODELS.find((m) => m.id === model)?.download})`}
            </button>
          )}
          {error && <p className="mt-3 text-sm text-r-particle">Couldn't start the model: {error}. Try the smaller model, or close other tabs to free memory.</p>}
        </section>
      )}

      {gpu && status === 'ready' && (
        <section className="flex flex-col rounded-2xl border border-line bg-card">
          <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-2 text-sm">
            <span className="mr-auto text-muted">{current.name} · on your device · can make mistakes</span>
            {chat.length > 0 && (
              <button type="button" disabled={streaming} onClick={() => { play('tap'); setChat([]) }} className={PILL}>Clear chat</button>
            )}
          </div>

          <div className="max-h-[60dvh] min-h-48 space-y-3 overflow-y-auto p-4" aria-live="polite">
            {chat.length === 0 && (
              <p className="text-muted">
                こんにちは！ Ask me anything about Japanese, or write a sentence and I'll check it. Tap Japanese in my answers to hear it.
              </p>
            )}
            {chat.map((m, i) => (
              <div key={i} className={m.role === 'user' ? 'flex justify-end' : ''}>
                <div className={`max-w-[85%] rounded-2xl px-3 py-2 whitespace-pre-wrap ${m.role === 'user' ? 'bg-ink text-card' : 'bg-faint text-ink'}`}>
                  {m.role === 'assistant'
                    ? (m.content ? <Rich text={m.content} /> : <span className="text-muted">Thinking…</span>)
                    : m.content}
                </div>
              </div>
            ))}
            <div ref={end} />
          </div>

          <div className="border-t border-line p-3">
            <div className="mb-2 flex flex-wrap gap-2">
              {QUICK.map((q) => (
                <button key={q.label} type="button" disabled={streaming} onClick={() => quick(q.prompt)} className={PILL}>{q.label}</button>
              ))}
            </div>
            <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); void send(draft) }}>
              <textarea ref={input} value={draft} onChange={(e) => setDraft(e.target.value)} rows={2} lang="ja"
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(draft) } }}
                placeholder="Ask a question or write a Japanese sentence…" aria-label="Message"
                className="min-w-0 flex-1 resize-none rounded-xl border border-line bg-paper px-3 py-2 focus:border-ink focus:outline-none" />
              {streaming
                ? <button type="button" onClick={() => void stopTutor()} className={PILL}>■ Stop</button>
                : <button type="submit" disabled={!draft.trim()} className={PRIMARY}>Send</button>}
            </form>
          </div>
        </section>
      )}
    </div>
  )
}

const JP_RUN = /([぀-ヿ㐀-鿿々〜ー]+(?:[、。！？][぀-ヿ㐀-鿿々〜ー]+)*[。！？]?)/

/** Tutor reply: **bold** kept, and every run of Japanese is a button that reads it aloud. */
function Rich({ text }: { text: string }) {
  const out: ReactNode[] = []
  text.split(/(\*\*[^*]+\*\*)/).forEach((chunk, ci) => {
    const bold = /^\*\*[^*]+\*\*$/.test(chunk)
    const body = bold ? chunk.slice(2, -2) : chunk
    const parts = body.split(JP_RUN).map((p, pi) => (pi % 2
      ? <button key={pi} type="button" lang="ja" onClick={() => speak(p)} title="Listen" className="rounded font-display hover:bg-card hover:underline">{p}</button>
      : p))
    out.push(bold ? <b key={ci}>{parts}</b> : <span key={ci}>{parts}</span>)
  })
  return <>{out}</>
}
