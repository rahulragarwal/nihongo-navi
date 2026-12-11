// Export cards for Anki (File → Import) as tab-separated text, or as CSV for spreadsheets.
// Both carry a '#' credit line: the meanings come from JMdict (CC BY-SA 4.0).
import { DATA_ATTRIBUTION } from '../data/credits'

export type ExportRow = { front: string; back: string; reading: string; tags: string[] }

/** Tabs and line breaks would break the columns. */
const clean = (s: string) => s.replace(/[\t\r\n]+/g, ' ').trim()
const tagText = (tags: string[]) => tags.map((t) => t.trim().replace(/\s+/g, '_')).filter(Boolean).join(' ')

/** Anki plain-text import with header directives (Anki 2.1.55+ reads them; older versions skip '#' lines). */
export function toAnkiTsv(rows: ExportRow[]): string {
  // Anki ignores header lines it doesn't know; older versions skip all '#' lines.
  const head = ['#separator:tab', '#html:false', '#columns:Front\tBack\tReading\tTags', '#tags column:4', `# ${clean(DATA_ATTRIBUTION)}`]
  return [...head, ...rows.map((r) => [clean(r.front), clean(r.back), clean(r.reading), tagText(r.tags)].join('\t'))].join('\n') + '\n'
}

const csvCell = (s: string) => (/[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s)

export function toCsv(rows: ExportRow[]): string {
  const lines = [[`# ${DATA_ATTRIBUTION}`], ['front', 'back', 'reading', 'tags'], ...rows.map((r) => [r.front, r.back, r.reading, tagText(r.tags)])]
  // BOM so Excel opens the Japanese text as UTF-8.
  return '﻿' + lines.map((l) => l.map(csvCell).join(',')).join('\r\n') + '\r\n'
}

export function downloadText(filename: string, text: string, mime: string) {
  const url = URL.createObjectURL(new Blob([text], { type: `${mime};charset=utf-8` }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Save `rows` as <name>.txt (Anki) or <name>.csv. */
export function exportRows(name: string, rows: ExportRow[], format: 'anki' | 'csv') {
  const safe = name.replace(/[^\w-]+/g, '-').replace(/^-|-$/g, '') || 'deck'
  if (format === 'anki') downloadText(`nihongo-navi-${safe}.txt`, toAnkiTsv(rows), 'text/plain')
  else downloadText(`nihongo-navi-${safe}.csv`, toCsv(rows), 'text/csv')
}
