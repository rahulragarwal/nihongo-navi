// Short English meanings to print under each word of a sentence.
import { glossFor } from './sentence'

const PARTICLE: Record<string, string> = {
  は: 'topic', が: 'subject', を: 'object', に: 'to / at', で: 'at / by', へ: 'toward', の: "'s / of",
  と: 'and / with', も: 'also', か: '?', から: 'from', まで: 'until', ね: 'right?', よ: '!', や: 'and',
  より: 'than', けど: 'but', って: '(quote)', では: 'at (topic)', には: 'to (topic)', とは: 'as for',
  でも: 'even / but', しか: 'only', だけ: 'only', な: '(emphasis)', わ: '(soft)', ぞ: '(strong)',
}

/** Trim a dictionary gloss to a couple of words. */
export function shortGloss(g: string): string {
  let t = g.replace(/\s*\([^)]*\)/g, '').replace(/^to be /, 'be ').trim()
  if (t.length > 18) {
    const cut = t.lastIndexOf(' ', 17)
    t = (cut > 5 ? t.slice(0, cut) : t.slice(0, 17)) + '…'
  }
  return t
}

const cache = new Map<string, Promise<string>>()

/** Meaning of one sentence part, from the dictionary (conjugated words go back to their dictionary form). */
export function glossOf(jp: string, reading: string | undefined, role: string): Promise<string> {
  if (role === 'mark') return Promise.resolve('')
  if (role === 'particle' && PARTICLE[jp]) return Promise.resolve(PARTICLE[jp])
  const key = `${jp}|${reading ?? ''}`
  let p = cache.get(key)
  if (!p) {
    // glossFor looks at the written form first and ranks same-sounding words (来た is "to come", not "north")
    p = glossFor(jp, reading).then((g) => (g ? shortGloss(g) : '')).catch(() => '')
    cache.set(key, p)
  }
  return p
}
