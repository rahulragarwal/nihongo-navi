// An optional AI tutor that runs a small language model on the user's own GPU with WebLLM.
// The model downloads once from WebLLM's model hosting and is cached by the browser; chats never leave the device.
import type { ChatCompletionMessageParam, MLCEngine } from '@mlc-ai/web-llm'

export type TutorModel = { id: string; name: string; download: string; memory: string; note: string }

// Ids verified against @mlc-ai/web-llm 0.2.89 prebuiltAppConfig.model_list.
export const MODELS: TutorModel[] = [
  { id: 'Qwen2.5-1.5B-Instruct-q4f16_1-MLC', name: 'Qwen 2.5 · 1.5B', download: 'about 1 GB', memory: '1.6 GB', note: 'Recommended: good balance of speed and quality.' },
  { id: 'gemma-2-2b-jpn-it-q4f16_1-MLC', name: 'Gemma 2 · 2B Japanese', download: 'about 1.4 GB', memory: '1.9 GB', note: 'Tuned for Japanese; a little bigger and slower.' },
  { id: 'Qwen2.5-0.5B-Instruct-q4f16_1-MLC', name: 'Qwen 2.5 · 0.5B', download: 'about 0.4 GB', memory: '0.9 GB', note: 'Lightest, for older devices. Makes more mistakes.' },
]

export const SYSTEM_PROMPT = `You are a patient, encouraging Japanese tutor for English-speaking beginners (JLPT N5–N4).
Rules:
- Answer in simple English. Keep answers short: a few sentences or a short list.
- Whenever you write Japanese, give the kana and romaji, e.g. 食べます (たべます, tabemasu).
- Prefer polite です/ます forms unless asked for casual speech.
- When the learner writes a Japanese sentence, check it: say if it is correct, show a corrected version if needed, and explain the mistake in one or two lines.
- When explaining grammar, give one or two very short example sentences.
- When quizzing, ask one question at a time and wait for the answer.
- If you are not sure, say so. Never invent rules.`

/** WebGPU is required. Checks that an adapter is actually available, not just the API. */
export async function hasWebGPU(): Promise<boolean> {
  const gpu = (navigator as Navigator & { gpu?: { requestAdapter(): Promise<unknown> } }).gpu
  if (!gpu) return false
  try {
    return !!(await gpu.requestAdapter())
  } catch {
    return false
  }
}

export async function isDownloaded(id: string): Promise<boolean> {
  try {
    const { hasModelInCache } = await import('@mlc-ai/web-llm')
    return await hasModelInCache(id)
  } catch {
    return false
  }
}

// One engine for the whole session, so going to another page and back doesn't reload it.
let engine: { id: string; ready: Promise<MLCEngine> } | null = null
let progressCb: ((p: { progress: number; text: string }) => void) | undefined

export function loadedModel(): string | null {
  return engine?.id ?? null
}

/** Download (first time) and start the model. Progress is 0..1. */
export function loadTutor(id: string, onProgress?: (p: { progress: number; text: string }) => void): Promise<MLCEngine> {
  progressCb = onProgress
  if (engine?.id === id) return engine.ready
  const previous = engine
  const ready = (async () => {
    if (previous) await (await previous.ready.catch(() => null))?.unload()
    const { CreateMLCEngine } = await import('@mlc-ai/web-llm')
    return CreateMLCEngine(id, { initProgressCallback: (r) => progressCb?.({ progress: r.progress, text: r.text }) })
  })()
  engine = { id, ready }
  ready.catch(() => { if (engine?.ready === ready) engine = null })
  return ready
}

export type ChatMessage = { role: 'user' | 'assistant'; content: string }

/** Stream a reply. onText gets the whole reply so far. Stop with stopTutor(). */
export async function askTutor(history: ChatMessage[], onText: (text: string) => void): Promise<string> {
  if (!engine) throw new Error('The tutor is not loaded')
  const e = await engine.ready
  const messages: ChatCompletionMessageParam[] = [
    { role: 'system', content: SYSTEM_PROMPT },
    ...history.slice(-12), // keep within the small context window
  ]
  const stream = await e.chat.completions.create({ messages, stream: true, temperature: 0.5, max_tokens: 600 })
  let text = ''
  for await (const chunk of stream) {
    text += chunk.choices[0]?.delta?.content ?? ''
    onText(text)
  }
  return text
}

export async function stopTutor() {
  if (engine) (await engine.ready.catch(() => null))?.interruptGenerate()
}
