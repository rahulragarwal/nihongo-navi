// Move progress between devices without an account: the backup is compressed into a link
// (#/share/p:…) that can be opened directly or scanned as a QR code. Nothing goes to a server.
import { exportProgress, importProgress } from './offline'

const toB64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const fromB64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Blob([bytes as BlobPart]).stream().pipeThrough(stream)
  return new Uint8Array(await new Response(out).arrayBuffer())
}

/** A link that restores this device's progress when opened elsewhere. */
export async function transferLink(): Promise<string> {
  const json = JSON.stringify(JSON.parse(exportProgress())) // compact
  const packed = await pipe(new TextEncoder().encode(json), new CompressionStream('deflate-raw'))
  return `${location.origin}${location.pathname}#/share/p:${toB64(packed)}`
}

/** Read the progress inside a transfer link's payload (after "p:"). */
export async function readTransfer(payload: string): Promise<{ json: string; exported?: string; keys: number }> {
  const bytes = await pipe(fromB64(payload), new DecompressionStream('deflate-raw'))
  const json = new TextDecoder().decode(bytes)
  const parsed = JSON.parse(json)
  return { json, exported: parsed.exported, keys: Object.keys(parsed.data ?? {}).length }
}

export const applyTransfer = (json: string) => importProgress(json)

/** QR codes hold about 2,900 bytes; longer links need the file backup instead. */
export const QR_LIMIT = 2900

export async function qrDataUrl(text: string): Promise<string> {
  const QR = await import('qrcode')
  return QR.toDataURL(text, { errorCorrectionLevel: 'L', margin: 1, width: 320 })
}

/** A calendar file with a daily study reminder at `time` (HH:MM, local time). */
export function reminderIcs(time: string, minutes = 10): string {
  const [h, m] = time.split(':').map(Number)
  const start = new Date()
  start.setHours(h, m, 0, 0)
  const pad = (n: number) => String(n).padStart(2, '0')
  const local = (d: Date) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`
  const end = new Date(start.getTime() + minutes * 60000)
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')
  const url = `${location.origin}${location.pathname}#/revise`
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//nihongo-navi//reminder//EN', 'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:nihongo-navi-daily-${stamp}@nihongo-navi`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${local(start)}`,
    `DTEND:${local(end)}`,
    'RRULE:FREQ=DAILY',
    'SUMMARY:日本語 practice (Nihongo Navi)',
    `DESCRIPTION:${minutes} minutes of Japanese: revise your cards and keep the streak going. ${url}`,
    `URL:${url}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Time for Japanese practice', 'TRIGGER:PT0M', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n')
}

export function download(name: string, text: string, type: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
