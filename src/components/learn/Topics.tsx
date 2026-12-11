import { useMemo, useRef, useState } from 'react'
import { toHiragana } from 'wanakana'
import { AIZUCHI, ASK_WAYS, CHUNKS, KANA_BASIC, KANA_COMBO, KANA_VOICED, kanaOf, KEIGO, QWORDS, type Phrase } from '../../data/learn'
import { MARKS, PARTICLES } from '../../data/particles'
import { ROLES } from '../../data/roles'
import { LEVELS, SAMPLES } from '../../data/samples'
import { waysFor } from '../../data/ways'
import { AMBIGUOUS, conjugate, guessType, type WordType } from '../../lib/conjugate'
import { COUNTERS, NATIVE, numberToJapanese } from '../../lib/numbers'
import { speak } from '../../lib/speech'
import { Speak } from '../Speak'
import { WordOrder } from '../WordOrder'

const H = ({ children }: { children: React.ReactNode }) => <h3 className="mt-6 text-xs font-bold tracking-widest text-muted uppercase">{children}</h3>
const Card = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => (
  <div className={`rounded-2xl border border-line bg-card p-4 sm:p-5 ${className}`}>{children}</div>
)
const Level = ({ l }: { l: Phrase['level'] }) => <span className="rounded-full bg-faint px-2 py-0.5 text-[11px] text-muted">{LEVELS[l]}</span>

function PhraseRow({ p }: { p: Phrase }) {
  return (
    <li className="flex items-start gap-3 py-2.5">
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-baseline gap-x-2">
          <span lang="ja" className="font-display text-xl font-extrabold">{p.jp}</span>
          {p.reading && <span lang="ja" className="text-sm text-muted">{p.reading}</span>}
          <Level l={p.level} />
        </p>
        <p className="text-sm font-medium">{p.en}</p>
        <p className="text-sm text-muted">{p.note}</p>
      </div>
      <Speak text={p.jp} size="sm" />
    </li>
  )
}

// ---------- 1. Hiragana / Katakana ----------
export function KanaTopic() {
  const [kata, setKata] = useState(false)
  const conv = (r: string) => kanaOf(r, kata)
  const cell = (r: string, i: number) => r
    ? (
      <button key={i} onClick={() => speakKana(conv(r))}
        className="flex flex-col items-center rounded-xl border border-line bg-card py-2 hover:border-ink">
        <span lang="ja" className="font-display text-2xl font-extrabold sm:text-3xl">{conv(r)}</span>
        <span className="text-xs text-muted">{r === 'nn' ? 'n' : r === 'wo' ? 'o (wo)' : r === 'di' ? 'ji' : r === 'du' ? 'zu' : r}</span>
      </button>
    )
    : <span key={i} />
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">Tap any character to hear it. Hiragana is for Japanese words and grammar; katakana is for foreign words (コーヒー).</p>
        <div className="flex rounded-full border border-line bg-card p-0.5">
          {['Hiragana', 'Katakana'].map((l, i) => (
            <button key={l} onClick={() => setKata(i === 1)} className={`rounded-full px-3 py-1 text-sm ${kata === (i === 1) ? 'bg-ink text-card' : 'text-muted'}`}>{l}</button>
          ))}
        </div>
      </div>
      <H>Basic sounds</H>
      <div className="mt-2 grid grid-cols-5 gap-1.5">{KANA_BASIC.flat().map(cell)}</div>
      <H>With ゛ and ゜ (voiced sounds)</H>
      <div className="mt-2 grid grid-cols-5 gap-1.5">{KANA_VOICED.flat().map(cell)}</div>
      <H>Combined sounds (small ゃ ゅ ょ)</H>
      <div className="mt-2 grid grid-cols-3 gap-1.5 sm:grid-cols-6">{KANA_COMBO.flat().map(cell)}</div>
      <Card className="mt-6 text-sm">
        <p><b>Small っ</b> doubles the next sound: きて (kite, come) vs きって (kitte, stamp).</p>
        <p className="mt-1"><b>Long vowels:</b> hiragana adds a vowel (おかあさん), katakana uses ー (コーヒー).</p>
        <p className="mt-1"><b>Revise:</b> use the Revise button at the top for flashcards and a quiz.</p>
      </Card>
    </div>
  )
}
function speakKana(k: string) { speak(k, true) }

// ---------- 2. Word order ----------
export const OrderTopic = () => <Card><WordOrder /></Card>

// ---------- 3. Aizuchi ----------
export function AizuchiTopic() {
  return (
    <div>
      <Card className="text-sm">
        <p><b>Aizuchi (相槌)</b> are the short sounds you make while someone else is talking, to show you're listening: "uh-huh", "really?", "I see".</p>
        <p className="mt-1 text-muted">Japanese speakers use them far more often than English speakers do, every few seconds. Staying silent can sound like you're not listening or don't agree.</p>
      </Card>
      <ul className="mt-3 divide-y divide-line rounded-2xl border border-line bg-card px-4">{AIZUCHI.map((p) => <PhraseRow key={p.jp} p={p} />)}</ul>
    </div>
  )
}

// ---------- 4. Particles ----------
export function ParticlesTopic() {
  return (
    <div>
      <p className="text-sm text-muted">Particles come <b className="text-ink">after</b> a word and show its job in the sentence. In sentences on this site they are shown as <span className={`px-1 font-bold ${ROLES.particle.text}`}>pink pills</span>.</p>
      <ul className="mt-3 divide-y divide-line rounded-2xl border border-line bg-card px-4">
        {PARTICLES.map((p) => (
          <li key={p.mark} className="flex items-start gap-3 py-2.5">
            <span lang="ja" className={`grid min-w-12 place-items-center px-1.5 py-0.5 font-display text-2xl font-extrabold ${ROLES.particle.text}`}>{p.mark}</span>
            <div className="min-w-0 flex-1 text-sm">
              <p><b>{p.romaji}</b> <span className="text-muted">{p.role}</span></p>
              <p><span lang="ja" className="font-display font-bold">{p.example}</span> <span className="text-muted">{p.exampleEn}</span></p>
            </div>
            <Speak text={p.example} size="sm" />
          </li>
        ))}
      </ul>
      <H>Punctuation &amp; marks</H>
      <ul className="mt-2 divide-y divide-line rounded-2xl border border-line bg-card px-4">
        {MARKS.map((m) => (
          <li key={m.mark} className="flex items-baseline gap-3 py-2 text-sm">
            <span lang="ja" className="w-12 shrink-0 font-display text-2xl font-extrabold">{m.mark}</span>
            <span><b>{m.romaji}</b> <span className="text-muted">{m.role}</span> · <span lang="ja" className="font-display font-bold">{m.example}</span></span>
          </li>
        ))}
      </ul>
    </div>
  )
}

// ---------- 5. Keigo ----------
export function KeigoTopic() {
  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Card><p className="font-bold">Polite <span lang="ja" className="font-display">丁寧語</span></p><p className="text-sm text-muted">です / ます endings. Use with anyone you don't know well. This is your default.</p><p lang="ja" className="mt-2 font-display font-bold">食べます</p></Card>
        <Card><p className="font-bold">Honorific <span lang="ja" className="font-display">尊敬語</span></p><p className="text-sm text-muted">Raises <b>the other person</b>. Use for what your boss, customer or teacher does.</p><p lang="ja" className="mt-2 font-display font-bold">召し上がります</p></Card>
        <Card><p className="font-bold">Humble <span lang="ja" className="font-display">謙譲語</span></p><p className="text-sm text-muted">Lowers <b>yourself</b>. Use for what you do for or toward them.</p><p lang="ja" className="mt-2 font-display font-bold">いただきます</p></Card>
      </div>
      <Card className="mt-3 text-sm">
        <p><b>Rule of thumb:</b> their actions → honorific; your actions → humble; everything else → です/ます.</p>
        <p className="mt-1 text-muted">Patterns that work for most verbs: honorific <b lang="ja" className="font-display text-ink">お＋stem＋になる</b> (お待ちになる), humble <b lang="ja" className="font-display text-ink">お＋stem＋する</b> (お持ちします).</p>
      </Card>
      <H>Special keigo verbs</H>
      <div className="mt-2 overflow-x-auto rounded-2xl border border-line bg-card">
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-muted"><tr><th className="p-3">Plain</th><th className="p-3">Honorific (them)</th><th className="p-3">Humble (me)</th></tr></thead>
          <tbody className="divide-y divide-line">
            {KEIGO.map((v) => (
              <tr key={v.plain}>
                <td className="p-3"><span lang="ja" className="font-display text-lg font-bold">{v.plain}</span> <span className="text-muted">{v.en}</span></td>
                <td className="p-3"><span lang="ja" className="font-display text-lg font-bold">{v.respect}</span>{v.respectR && v.respectR !== v.respect && <span lang="ja" className="block text-xs text-muted">{v.respectR}</span>}</td>
                <td className="p-3"><span lang="ja" className="font-display text-lg font-bold">{v.humble}</span>{v.humbleR && v.humbleR !== v.humble && <span lang="ja" className="block text-xs text-muted">{v.humbleR}</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ---------- 6. Numbers ----------
export function NumbersTopic() {
  const [n, setN] = useState('2026')
  const res = numberToJapanese(Number(n.replace(/[,\s]/g, '')))
  return (
    <div>
      <Card>
        <label className="text-xs font-bold tracking-widest text-muted uppercase" htmlFor="num">Type a number</label>
        <input id="num" inputMode="numeric" value={n} onChange={(e) => setN(e.target.value)}
          className="mt-2 w-full rounded-xl border border-line bg-paper px-3 py-2 text-2xl outline-none focus:border-ink" />
        {res ? (
          <div className="mt-3 flex items-start justify-between gap-3">
            <div><p lang="ja" className="font-display text-3xl font-extrabold">{res.kanji}</p><p lang="ja" className="text-lg text-muted">{res.reading}</p></div>
            <Speak text={res.reading.split(' / ')[0]} />
          </div>
        ) : <p className="mt-3 text-sm text-muted">Enter a whole number up to 999,999,999,999.</p>}
        <p className="mt-3 text-sm text-muted">Japanese groups digits by <b className="text-ink">万</b> (10,000) and <b className="text-ink">億</b> (100,000,000), not by thousands. 1,000,000 = 百万.</p>
      </Card>
      <H>Watch out</H>
      <Card className="mt-2 text-sm">
        <p><b>4</b> is usually よん (し also means "death"). <b>7</b> is usually なな (しち sounds like いち). <b>9</b> is usually きゅう (く also means "suffering").</p>
        <p className="mt-1">Sound changes: 300 さん<b>び</b>ゃく, 600 ろ<b>っぴ</b>ゃく, 800 は<b>っぴ</b>ゃく, 3000 さん<b>ぜ</b>ん, 8000 は<b>っせ</b>ん.</p>
      </Card>
      <H>Counting things</H>
      <p className="mt-1 text-sm text-muted">Japanese adds a <b className="text-ink">counter</b> after the number that depends on what you count. つ works for most things when you're unsure.</p>
      {/* Phones and tablets: one card per counter (no sideways scrolling). */}
      <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:hidden">
        {COUNTER_ROWS.map((c) => (
          <div key={c.suffix} className="rounded-2xl border border-line bg-card p-3">
            <p><b lang="ja" className="font-display text-lg">〜{c.suffix}</b> <span className="text-xs text-muted">{c.for}</span></p>
            <ol className="mt-2 grid grid-cols-5 gap-1 text-center" lang="ja">
              {c.r.map((r, i) => (
                <li key={i}>
                  <button type="button" onClick={() => speak(r)} className="min-h-11 w-full rounded-lg px-0.5 py-1 hover:bg-faint">
                    <span lang="en" className="block text-[11px] text-muted">{i + 1}</span>
                    <span className={`block text-xs break-all ${c.irregular(r, i) ? 'font-bold text-r-particle' : ''}`}>{r}</span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
      {/* Desktop: numbers down, counters across, so all seven columns fit. */}
      <div className="mt-2 hidden overflow-x-auto rounded-2xl border border-line bg-card lg:block">
        <table className="w-full text-sm">
          <thead className="text-xs text-muted">
            <tr><th className="p-2"></th>{COUNTER_ROWS.map((c) => <th key={c.suffix} className="p-2 align-bottom font-normal"><b lang="ja" className="block font-display text-base text-ink">〜{c.suffix}</b>{c.for}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-line" lang="ja">
            {NATIVE.map((_, i) => (
              <tr key={i}>
                <th className="p-2 text-muted">{i + 1}</th>
                {COUNTER_ROWS.map((c) => (
                  <td key={c.suffix} className="p-1 text-center">
                    <button type="button" onClick={() => speak(c.r[i])} className={`w-full rounded-lg px-1 py-1 whitespace-nowrap hover:bg-faint ${c.irregular(c.r[i], i) ? 'font-bold text-r-particle' : ''}`}>{c.r[i]}</button>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-muted">Highlighted readings change sound; those are the ones to practise. Tap any reading to hear it.</p>
    </div>
  )
}
const PLAIN = ['いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう', 'じゅう']
function isIrregular(counter: string, r: string, i: number) { return r !== PLAIN[i] + counter }
/** つ (native numbers) first, then the Sino-Japanese counters; つ forms are all "irregular" so none are highlighted. */
const COUNTER_ROWS = [
  { suffix: 'つ', for: 'general', r: NATIVE, irregular: () => false },
  ...COUNTERS.map((c) => ({ suffix: c.suffix, for: c.for, r: c.r, irregular: (r: string, i: number) => isIrregular(c.reading, r, i) })),
]

// ---------- 7. Conjugation ----------
const TYPES: { key: WordType; label: string }[] = [
  { key: 'ichidan', label: 'る-verb' }, { key: 'godan', label: 'う-verb' }, { key: 'suru', label: 'する' }, { key: 'kuru', label: '来る' }, { key: 'adj-i', label: 'い-adjective' },
]

export function ConjugationTopic({ initial }: { initial?: string }) {
  const [input, setInput] = useState(initial || 'taberu')
  const word = toHiragana(input.trim().toLowerCase(), { passRomaji: false })
  const guessed = guessType(word)
  const [override, setOverride] = useState<WordType | null>(null)
  const type = override ?? guessed
  const forms = conjugate(word, type)
  return (
    <div>
      <Card>
        <label className="text-xs font-bold tracking-widest text-muted uppercase" htmlFor="verb">Dictionary form (romaji, kana or kanji)</label>
        <input id="verb" value={input} onChange={(e) => { setInput(e.target.value); setOverride(null) }} autoCapitalize="off" spellCheck={false}
          className="mt-2 w-full rounded-xl border border-line bg-paper px-3 py-2 text-xl outline-none focus:border-ink" placeholder="taberu, nomu, iku, benkyousuru, takai" />
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted">Type:</span>
          {TYPES.map((t) => (
            <button key={t.key} onClick={() => setOverride(t.key)}
              className={`rounded-full border px-2.5 py-0.5 ${type === t.key ? 'border-ink bg-ink text-card' : 'border-line text-muted hover:text-ink'}`}>{t.label}</button>
          ))}
          {!override && <span className="text-xs text-muted">(guessed)</span>}
        </div>
        {AMBIGUOUS[word] && <p className="mt-2 text-sm text-muted">Careful: {AMBIGUOUS[word]}</p>}
      </Card>
      {forms ? (
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {[{ t: 'Polite (です / ます)', f: forms.filter((x) => x.polite) }, { t: 'Plain (friends)', f: forms.filter((x) => !x.polite) }].map((g) => (
            <Card key={g.t}>
              <p className="text-xs font-bold tracking-widest text-muted uppercase">{g.t}</p>
              <ul className="mt-2 divide-y divide-line">
                {g.f.map((f, i) => (
                  <li key={i} className="flex items-center gap-3 py-2">
                    <span className="w-28 shrink-0 text-sm text-muted">{f.label}</span>
                    <span className="min-w-0 flex-1"><span lang="ja" className="font-display text-lg font-extrabold">{f.jp}</span><span className="block text-xs text-muted">{f.en}</span></span>
                    <Speak text={f.jp} size="sm" slow={false} />
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      ) : <p className="mt-3 text-sm text-muted">That doesn't look like a dictionary form for this type. Verbs end in an う-sound (る, く, む…); い-adjectives end in い.</p>}
    </div>
  )
}

// ---------- 8. Chunks ----------
export function ChunksTopic() {
  const groups = useMemo(() => [...new Set(CHUNKS.map((c) => c.group))], [])
  return (
    <div>
      <p className="text-sm text-muted">Set phrases you learn whole, without building them word by word. Knowing these covers a surprising amount of daily life.</p>
      {groups.map((g) => (
        <div key={g}>
          <H>{g}</H>
          <ul className="mt-2 divide-y divide-line rounded-2xl border border-line bg-card px-4">{CHUNKS.filter((c) => c.group === g).map((p) => <PhraseRow key={p.jp} p={p} />)}</ul>
        </div>
      ))}
    </div>
  )
}

// ---------- 9. Questions ----------
export function QuestionsTopic() {
  return (
    <div>
      <Card className="text-sm">
        <p><b>Making a question is easy:</b> keep the same word order and</p>
        <ul className="mt-1 list-disc space-y-0.5 pl-5 text-muted">
          <li>polite: add <b lang="ja" className="font-display text-ink">か</b> at the end. 食べます → 食べます<b className={ROLES.particle.text}>か</b>。</li>
          <li>casual: raise your voice at the end. 食べる？ (or 食べる<b className={ROLES.particle.text}>の</b>？ to ask softly)</li>
          <li>very polite: use <b lang="ja" className="font-display text-ink">でしょうか</b>. どちらでしょうか。</li>
        </ul>
      </Card>
      <H>One question, four ways</H>
      <ul className="mt-2 divide-y divide-line rounded-2xl border border-line bg-card px-4">{ASK_WAYS.map((p) => <PhraseRow key={p.jp} p={p} />)}</ul>
      <H>Question words</H>
      <ul className="mt-2 divide-y divide-line rounded-2xl border border-line bg-card px-4">
        {QWORDS.map((q) => (
          <li key={q.jp} className="flex items-start gap-3 py-2.5">
            <div className="w-20 shrink-0"><p lang="ja" className="font-display text-xl font-extrabold">{q.jp}</p><p lang="ja" className="text-xs text-muted">{q.reading}</p></div>
            <div className="min-w-0 flex-1 text-sm">
              <p><b>{q.en}</b>{q.polite && <span className="text-muted"> · polite: <span lang="ja" className="font-display font-bold text-ink">{q.polite}</span></span>}</p>
              <p><span lang="ja" className="font-display font-bold">{q.example}</span> <span className="text-muted">{q.exampleEn}</span></p>
            </div>
            <Speak text={q.example} size="sm" />
          </li>
        ))}
      </ul>
    </div>
  )
}

// ---------- 10. Speak ----------
function Recorder() {
  const [state, setState] = useState<'idle' | 'rec' | 'done' | 'error'>('idle')
  const [url, setUrl] = useState<string | null>(null)
  const rec = useRef<MediaRecorder | null>(null)
  const start = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const r = new MediaRecorder(stream)
      const chunks: Blob[] = []
      r.ondataavailable = (e) => chunks.push(e.data)
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop())
        if (url) URL.revokeObjectURL(url)
        setUrl(URL.createObjectURL(new Blob(chunks, { type: r.mimeType })))
        setState('done')
      }
      r.start(); rec.current = r; setState('rec')
    } catch { setState('error') }
  }
  return (
    <span className="inline-flex items-center gap-1.5">
      {state === 'rec'
        ? <button onClick={() => rec.current?.stop()} className="rounded-full bg-r-particle px-3 py-1 text-sm text-card">■ Stop</button>
        : <button onClick={start} className="rounded-full border border-line px-3 py-1 text-sm hover:border-ink">● Record me</button>}
      {url && state === 'done' && <button onClick={() => new Audio(url).play()} className="rounded-full border border-line px-3 py-1 text-sm hover:border-ink">▶ My voice</button>}
      {state === 'error' && <span className="text-xs text-muted">Microphone blocked</span>}
    </span>
  )
}

export function SpeakTopic() {
  const lines = useMemo(() => SAMPLES.flatMap((e) => e.sentences.flatMap((s) => waysFor(s))).filter((w, i, a) => a.findIndex((x) => x.jp === w.jp) === i), [])
  return (
    <div>
      <Card className="text-sm">
        <p><b>Shadowing:</b> the fastest way to sound natural.</p>
        <ol className="mt-1 list-decimal space-y-0.5 pl-5 text-muted">
          <li>Listen slowly 🐢, reading along.</li>
          <li>Listen at normal speed 🔊 and say it <b className="text-ink">at the same time</b>.</li>
          <li>Record yourself, play it back, and compare.</li>
        </ol>
        <p className="mt-2 text-xs text-muted">Your recording stays in this browser tab; it is never uploaded. Voice quality depends on your device's Japanese voice.</p>
      </Card>
      <ul className="mt-3 divide-y divide-line rounded-2xl border border-line bg-card px-4">
        {lines.map((w) => (
          <li key={w.jp} className="py-3">
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span lang="ja" className="font-display text-xl font-extrabold">{w.jp}</span>
              <Level l={w.level} />
            </div>
            <p lang="ja" className="text-sm text-muted">{w.reading}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2"><Speak text={w.jp} size="sm" /><Recorder /></div>
          </li>
        ))}
      </ul>
    </div>
  )
}
