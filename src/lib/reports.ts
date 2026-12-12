// "Report a mistake" for bank sentences. There is no server: a report is kept on this device,
// the sentence is hidden here from then on, and the list can be copied or shared with whoever
// maintains the bank (scripts/build-bank.mjs can then drop or fix those sentences).
import { useSyncExternalStore } from 'react'
import type { BankSentence } from './bank'

export type Report = { jp: string; source: string; ref?: string; at: string }

const KEY = 'nn-bank-reports'
const listeners = new Set<() => void>()
let cached: Report[] | null = null

function read(): Report[] {
  if (cached) return cached
  try { cached = JSON.parse(localStorage.getItem(KEY) ?? '[]') as Report[] } catch { cached = [] }
  return cached
}
function write(next: Report[]) {
  cached = next
  try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* storage full or blocked: the report still holds for this visit */ }
  listeners.forEach((f) => f())
}

const textOf = (s: BankSentence) => s.segs.map((g) => g.jp).join('')

export function reportSentence(s: BankSentence) {
  const jp = textOf(s)
  if (read().some((r) => r.jp === jp)) return
  write([...read(), { jp, source: s.source, ref: s.ref, at: new Date().toISOString().slice(0, 10) }])
}
export const clearReports = () => write([])
export const isReported = (s: BankSentence, list: Report[]) => list.some((r) => r.jp === textOf(s))

/** The reports as plain text, one sentence per line, ready to paste into a message. */
export const reportsText = (list: Report[]) =>
  ['Nihongo Navi: sentences reported as wrong', ...list.map((r) => `${r.jp}\t${r.source}${r.ref ? ` ${r.ref}` : ''}\t${r.at}`)].join('\n')

export function useReports(): Report[] {
  return useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f) } }, read, read)
}
