// The "on-device AI model" sentence engine: asks the tutor's language model (WebLLM, on the GPU)
// to split a sentence, then lets sentence.ts check every word against the dictionary.
// Nothing leaves the device. The model must already be downloaded on the AI tutor page.
import type { Piece } from './engine'
import { hasWebGPU, isDownloaded, loadTutor, MODELS } from './tutor'

const MODEL_KEY = 'nn-tutor-model' // same key as the AI tutor page

const PROMPT = `You split one Japanese sentence into words for a learner's dictionary.
Reply with JSON only, in this shape:
{"words":[{"s":"<the piece exactly as written>","l":"<its dictionary form>","r":"<its reading in hiragana>","t":"word|particle|copula"}]}
Rules:
- Joining every "s" in order must give back the sentence exactly, without the punctuation.
- A verb or adjective stays in one piece with all its endings: 食べました is one piece with l 食べる.
- Particles (は が を に で と も の へ か ね よ から まで) are their own pieces with t "particle".
- です, だ, でした, だった and their negatives are t "copula".
- Do not translate and do not add words.`

/** The answer's shape, enforced while the model writes (WebLLM takes the schema as a string). */
const SCHEMA = JSON.stringify({
  type: 'object',
  properties: {
    words: {
      type: 'array',
      items: {
        type: 'object',
        properties: { s: { type: 'string' }, l: { type: 'string' }, r: { type: 'string' }, t: { type: 'string', enum: ['word', 'particle', 'copula'] } },
        required: ['s', 'l', 'r', 't'],
      },
    },
  },
  required: ['words'],
})

type Out = { words?: { s?: unknown; l?: unknown; r?: unknown; t?: unknown }[] }

const cache = new Map<string, Promise<{ pieces: Piece[] } | { failed: string }>>()

export function modelPieces(text: string): Promise<{ pieces: Piece[] } | { failed: string }> {
  let p = cache.get(text)
  if (!p) {
    p = run(text)
    cache.set(text, p)
    p.then((r) => { if ('failed' in r) cache.delete(text) }, () => cache.delete(text))
  }
  return p
}

async function run(text: string): Promise<{ pieces: Piece[] } | { failed: string }> {
  if (!(await hasWebGPU())) return { failed: 'This device has no WebGPU, which the AI model needs' }
  const id = localStorage.getItem(MODEL_KEY) ?? MODELS[0].id
  if (!(await isDownloaded(id))) return { failed: 'The AI model is not downloaded yet: open the AI tutor page and download it once' }
  const engine = await loadTutor(id)
  const body = text.replace(/[。、！？!?,.「」『』（）()…]/g, '')
  const messages = [{ role: 'system' as const, content: PROMPT }, { role: 'user' as const, content: body }]
  let answer: string
  try {
    const res = await engine.chat.completions.create({ messages, temperature: 0, max_tokens: 900, response_format: { type: 'json_object', schema: SCHEMA } })
    answer = res.choices[0]?.message?.content ?? ''
  } catch {
    // Some builds can't enforce a schema; ask plainly and pick the JSON out of the answer
    const res = await engine.chat.completions.create({ messages, temperature: 0, max_tokens: 900 })
    answer = (res.choices[0]?.message?.content ?? '').match(/\{[\s\S]*\}/)?.[0] ?? ''
  }
  let out: Out
  try { out = JSON.parse(answer) as Out } catch { return { failed: 'The AI model did not answer in the expected format' } }
  const words = Array.isArray(out.words) ? out.words : []
  const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '')
  const pieces: Piece[] = words.map((w) => {
    const surface = str(w.s)
    const t = str(w.t)
    // A small model mislabels freely: only short kana can be a particle, only です / だ forms a copula
    if (t === 'particle' && /^(は|が|を|に|で|と|も|の|へ|か|ね|よ|わ|な|から|まで|より|や|けど|だけ|しか|って|ので|のに|し|など|ほど|くらい|ぐらい|ばかり|でも|とか|かな|ば|ながら|たり)$/.test(surface)) return { kind: 'particle', surface }
    if (t === 'copula' && /^(です|だ|でした|だった|でしょう|だろう|じゃ|では|である)/.test(surface) && surface.length <= 9) return { kind: 'copula', surface }
    const lemma = str(w.l)
    // The model's reading is not used: small models write it wrong too often to choose a word by it
    return { kind: 'word', surface, lemma: lemma && lemma !== surface ? lemma : undefined, conjugates: !!lemma && lemma !== surface, strict: true }
  })
  // The one check that cannot be skipped: the pieces must be the sentence, nothing added or lost
  if (!pieces.length || pieces.some((p) => !p.surface) || pieces.map((p) => p.surface).join('') !== body)
    return { failed: 'The AI model changed the sentence while splitting it, so its answer was thrown away' }
  return { pieces }
}
