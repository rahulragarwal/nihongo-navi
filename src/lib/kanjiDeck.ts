import { KANJI, storyFor, type Kanji } from '../data/kanji'

export type KanjiLevel = 'starter' | 'n5' | 'n4'

type Raw = { k: string; meaning: string[]; on: string[]; kun: string[]; strokes: number; jlpt: number; words: Kanji['words']; paths?: string[] }

let all: Promise<Kanji[]> | null = null

/** JLPT kanji from public/data/kanji.json, with hand-written memory stories merged in where we have them. */
function loadAll(): Promise<Kanji[]> {
  all ??= fetch(`${import.meta.env.BASE_URL}data/kanji.json`)
    .then((r) => (r.ok ? r.json() : []))
    .then((raw: Raw[]) => raw.map((x) => {
      const s = storyFor(x.k)
      return {
        k: x.k, meaning: x.meaning.slice(0, 3).join(', '), on: x.on.join('・'), kun: x.kun.slice(0, 4).join('・'),
        strokes: x.strokes, jlpt: x.jlpt, paths: x.paths, words: x.words?.length ? x.words : s?.words ?? [],
        parts: s?.parts, kind: s?.kind, story: s?.story,
      }
    }))
    .catch(() => [])
  return all
}

export async function loadKanjiLevel(level: KanjiLevel): Promise<Kanji[]> {
  if (level === 'starter') {
    // Starter set: our story kanji, with stroke paths added when the data file has them.
    const data = await loadAll()
    return KANJI.map((k) => ({ ...k, paths: data.find((d) => d.k === k.k)?.paths }))
  }
  const n = level === 'n5' ? 5 : 4
  return (await loadAll()).filter((k) => k.jlpt === n)
}
