// Which engine splits a typed sentence into words. Chosen in Settings; all three hand the same
// Piece list to sentence.ts, which looks every word up in the dictionary and labels its job.
//   rules : the app's own splitter and verb tables (works offline, reads romaji and spaced kana)
//   dict  : kuromoji, a trained analyser with its own 18 MB dictionary (src/lib/kuro.ts)
//   model : a small language model on the device's GPU (src/lib/modelEngine.ts)
export type Engine = 'rules' | 'dict' | 'model'

export const ENGINES: { key: Engine; label: string; note: string }[] = [
  { key: 'rules', label: 'Built-in rules', note: 'Instant and offline. Reads romaji and kana typed with spaces. Can mis-split unusual sentences.' },
  { key: 'dict', label: 'Dictionary analyser', note: 'Downloads 18 MB once. Best at sentences written the normal way, with kanji. Weaker on all-kana text.' },
  { key: 'model', label: 'On-device AI model', note: 'Uses the AI tutor model (about 1 GB, needs WebGPU). Slow, and small models make mistakes; every word is checked against the dictionary.' },
]

/** One word-sized piece of a sentence, before dictionary lookup. */
export type Piece = {
  kind: 'word' | 'particle' | 'copula' | 'mark'
  surface: string
  /** Dictionary form, when the engine knows it (食べました → 食べる). */
  lemma?: string
  /** Reading in hiragana, when the engine knows it. */
  reading?: string
  /** The word is a verb or adjective with endings. */
  conjugates?: boolean
  /** What the endings add ("polite + past"), for forms the rule tables can't name. */
  endings?: string
  /** Set for names the dictionary won't have: "a name (person)". */
  name?: string
  /** A particle that joins two clauses (が "but", から "because"). */
  joins?: boolean
  /** A meaning that replaces the particle table's (の as "the one", ん as "it's that…"). */
  gloss?: string
  /** A sentence-end particle. */
  ends?: boolean
  /** From an engine that is not trusted (the AI model): keep the word only if the rule tables can prove it is that dictionary word. */
  strict?: boolean
  /** The parts of a compound, in case the whole is not in the dictionary. */
  parts?: Piece[]
}

const KEY = 'nihongo-navi:settings'
export function currentEngine(): Engine {
  try {
    const e = (JSON.parse(localStorage.getItem(KEY) ?? '{}') as { engine?: Engine }).engine
    // the default (nothing saved yet) is the dictionary analyser, the most accurate of the three
    return e === 'rules' || e === 'model' ? e : 'dict'
  } catch { return 'dict' }
}

/** For pages that analyse many sentences at once: the model is far too slow there. */
export function bulkEngine(): Engine {
  const e = currentEngine()
  return e === 'model' ? 'rules' : e
}

/** These engines only read Japanese script; romaji and kana typed with spaces stay with the rules. */
export function engineCanRead(input: string): boolean {
  const t = input.trim()
  if (!t || /[a-zA-Zａ-ｚＡ-Ｚ]/.test(t)) return false
  const hasKanji = /[㐀-鿿々]/.test(t)
  return hasKanji || !/[\s　]/.test(t.replace(/[\s　]+$/, ''))
}

/** Pieces from the chosen engine, or a reason why it could not be used (the rules take over). */
export async function piecesFor(engine: Engine, input: string): Promise<{ pieces: Piece[] } | { failed: string }> {
  const text = input.replace(/[\s　]+/g, '')
  try {
    if (engine === 'dict') return { pieces: await (await import('./kuro')).kuroPieces(text) }
    if (engine === 'model') return await (await import('./modelEngine')).modelPieces(text)
  } catch (e) {
    return { failed: e instanceof Error ? e.message : String(e) }
  }
  return { failed: 'not used' }
}
