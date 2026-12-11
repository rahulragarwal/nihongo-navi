import type { Role } from '../data/roles'
import type { Seg, Slot } from '../data/samples'

export const SLOTS: Record<Slot, { label: string; role: Role }> = {
  call: { label: 'Calling', role: 'other' },
  topic: { label: 'Topic', role: 'topic' },
  time: { label: 'When', role: 'detail' },
  place: { label: 'Where', role: 'detail' },
  with: { label: 'With / how', role: 'detail' },
  how: { label: 'How', role: 'detail' },
  reason: { label: 'Why / for', role: 'detail' },
  object: { label: 'Object', role: 'object' },
  verb: { label: 'Verb (end)', role: 'action' },
}

/** One block of the sentence: a content word plus the particles and marks that follow it. */
export type Chunk = { slot: Slot; text: string; parts: Seg[] }

function slotOf(g: Seg): Slot {
  if (g.slot) return g.slot
  if (g.role === 'topic') return 'topic'
  if (g.role === 'object') return 'object'
  if (g.role === 'action') return 'verb'
  if (g.role === 'other') return 'call'
  return 'how'
}

export function toChunks(segs: Seg[]): Chunk[] {
  const chunks: Chunk[] = []
  for (const g of segs) {
    const last = chunks[chunks.length - 1]
    const attaches =
      last && (g.role === 'particle' || g.role === 'mark' ||
        // verb pieces (優しい + です, 質問しても + いいですか) form one ending
        (g.role === 'action' && last.slot === 'verb'))
    if (attaches) {
      last.parts.push(g)
      last.text += g.jp
    } else {
      chunks.push({ slot: slotOf(g), text: g.jp, parts: [g] })
    }
  }
  return chunks
}

function permutations<T>(items: T[]): T[][] {
  if (items.length <= 1) return [items]
  return items.flatMap((x, i) => permutations([...items.slice(0, i), ...items.slice(i + 1)]).map((p) => [x, ...p]))
}

/**
 * Every order that keeps a calling-out word first and the verb last.
 * The first one is always the original (most natural) order.
 */
export function orders(chunks: Chunk[]): Chunk[][] {
  const head = chunks[0]?.slot === 'call' ? [chunks[0]] : []
  const tail = chunks[chunks.length - 1]?.slot === 'verb' ? [chunks[chunks.length - 1]] : []
  const middle = chunks.slice(head.length, chunks.length - tail.length)
  return permutations(middle).map((m) => [...head, ...m, ...tail])
}
