// Japanese → English with Chrome's built-in, on-device Translator API (Chrome 138+).
// Nothing is sent to a server; the language pack downloads once and is shared by all sites.

export type TranslateStatus = 'available' | 'downloadable' | 'downloading' | 'unavailable'

type Translator = { translate(text: string): Promise<string> }
type Monitor = { addEventListener(type: 'downloadprogress', cb: (e: { loaded: number }) => void): void }
type TranslatorStatic = {
  availability(o: { sourceLanguage: string; targetLanguage: string }): Promise<TranslateStatus>
  create(o: { sourceLanguage: string; targetLanguage: string; monitor?: (m: Monitor) => void }): Promise<Translator>
}

const PAIR = { sourceLanguage: 'ja', targetLanguage: 'en' }

function api(): TranslatorStatic | null {
  if (typeof self === 'undefined' || !('Translator' in self)) return null
  return (self as unknown as { Translator: TranslatorStatic }).Translator
}

/** Whether ja → en translation can run here, and whether it still needs a one-time download. */
export async function canTranslate(): Promise<TranslateStatus> {
  const T = api()
  if (!T) return 'unavailable'
  try {
    return await T.availability(PAIR)
  } catch {
    return 'unavailable'
  }
}

let translator: Promise<Translator> | null = null
const listeners = new Set<(p: number) => void>()

/**
 * Translate Japanese text to English, or null when the browser can't.
 * The first call may download the language pack: call it from a click so the browser allows that.
 * onProgress gets 0..1 while downloading.
 */
export async function translateJa(text: string, onProgress?: (p: number) => void): Promise<string | null> {
  const T = api()
  if (!T || !text.trim()) return null
  if (onProgress) listeners.add(onProgress)
  try {
    translator ??= T.create({
      ...PAIR,
      monitor: (m) => m.addEventListener('downloadprogress', (e) => listeners.forEach((l) => l(e.loaded))),
    })
    const t = await translator
    return await t.translate(text)
  } catch {
    translator = null
    return null
  } finally {
    if (onProgress) listeners.delete(onProgress)
  }
}
