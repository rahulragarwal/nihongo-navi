import { useEffect } from 'react'
// Text-to-speech with the browser's built-in Japanese voice: no backend, no key.

let cached: SpeechSynthesisVoice | null | undefined

const UA = typeof navigator !== 'undefined' ? navigator.userAgent : ''
export const isAndroid = /Android/i.test(UA)
export const isIOS = /iPhone|iPad|iPod/i.test(UA) || (/Macintosh/.test(UA) && typeof navigator !== 'undefined' && navigator.maxTouchPoints > 1)
const mobile = isAndroid || isIOS || /Mobile/i.test(UA)

export const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window

const isJa = (v: SpeechSynthesisVoice) => v.lang.replace('_', '-').toLowerCase().startsWith('ja')

function japaneseVoice(): SpeechSynthesisVoice | null {
  if (cached !== undefined && cached !== null) return cached
  const ja = (window.speechSynthesis?.getVoices() ?? []).filter(isJa)
  // Phones: an on-device voice (network voices often stay silent on mobile data). Desktop: the
  // nicer natural/online voices.
  cached = (mobile ? ja.find((v) => v.localService) : ja.find((v) => /natural|online|google/i.test(v.name))) ?? ja[0] ?? null
  return cached
}

if (canSpeak) window.speechSynthesis.addEventListener?.('voiceschanged', () => { cached = undefined })

/**
 * Why speech did not play:
 *  - unsupported: this browser has no speech at all
 *  - no-voice:    the device lists voices, but none for Japanese
 *  - silent:      speak() was accepted but never started (voice data missing, engine stuck)
 *  - blocked:     the browser refused (no tap yet, or sound not allowed)
 *  - failed:      the speech engine reported an error
 */
export type SpeechProblem = 'unsupported' | 'no-voice' | 'silent' | 'blocked' | 'failed'
export type SpeechEvent = { kind: 'problem'; problem: SpeechProblem } | { kind: 'started' }

const listeners = new Set<(e: SpeechEvent) => void>()
/** Hear about speech that started or failed (src/components/SpeechHelp.tsx shows the help). */
export function onSpeech(fn: (e: SpeechEvent) => void): () => void {
  listeners.add(fn)
  return () => { listeners.delete(fn) }
}
const emit = (e: SpeechEvent) => listeners.forEach((fn) => { try { fn(e) } catch { /* a listener must not break speech */ } })

/** What the device offers, for the help panel. */
export function voiceReport(): { supported: boolean; total: number; japanese: string[] } {
  const voices = canSpeak ? window.speechSynthesis.getVoices() : []
  return { supported: canSpeak, total: voices.length, japanese: voices.filter(isJa).map((v) => `${v.name} (${v.lang})`) }
}

let lastSpoke = 0
let current: SpeechSynthesisUtterance | null = null
let watchdog: number | undefined

/** After cancel(), Android Chrome drops a speak() that follows too soon. */
const AFTER_CANCEL = isAndroid ? 300 : 80
/** Give up waiting for the engine to start (network voices can take a few seconds). */
const START_TIMEOUT = 4500

function utter(text: string, slow: boolean, attempt: number) {
  const synth = window.speechSynthesis
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'ja-JP'
  // Android picks its engine's voice from the language. Naming a voice there is unreliable (the
  // list uses ja_JP ids and network voices that may not be downloaded), so only desktop and
  // iPhone choose one.
  const v = isAndroid ? null : japaneseVoice()
  if (v) u.voice = v
  u.rate = slow ? 0.6 : 0.95
  u.volume = 1
  current = u // keep a reference: Chrome can drop an utterance that gets garbage-collected
  let started = false
  let failed = false
  const t0 = performance.now()
  const stopWatch = () => { if (watchdog !== undefined) { clearTimeout(watchdog); watchdog = undefined } }
  u.onstart = () => { started = true; stopWatch(); emit({ kind: 'started' }) }
  u.onend = () => {
    if (current !== u) return
    current = null
    stopWatch()
    // Ended at once without ever starting: the engine had nothing to say it with.
    if (!started && !failed && performance.now() - t0 < 400) emit({ kind: 'problem', problem: 'silent' })
  }
  u.onerror = (e) => {
    failed = true
    if (current !== u) return
    stopWatch()
    const err = (e as SpeechSynthesisErrorEvent).error
    if (err === 'interrupted' || err === 'canceled') return // we cancelled it ourselves for the next one
    current = null
    emit({ kind: 'problem', problem: err === 'not-allowed' ? 'blocked' : err === 'language-unavailable' || err === 'voice-unavailable' ? 'no-voice' : 'failed' })
  }
  stopWatch()
  watchdog = window.setTimeout(() => {
    watchdog = undefined
    if (current !== u || started || failed) return
    // Never started. A stuck engine often recovers after a full cancel: try once more, then say so.
    synth.cancel()
    current = null
    if (attempt === 0) window.setTimeout(() => utter(text, slow, 1), AFTER_CANCEL)
    else emit({ kind: 'problem', problem: 'silent' })
  }, START_TIMEOUT)
  // A paused engine (after the app was in the background) is resumed. Android has no real pause.
  if (!isAndroid) synth.resume()
  synth.speak(u)
}

export function speak(text: string, slow = false) {
  if (!canSpeak) { emit({ kind: 'problem', problem: 'unsupported' }); return }
  lastSpoke = performance.now()
  const synth = window.speechSynthesis
  // The device has voices, but none for Japanese: still try (some engines speak from the
  // language alone), and tell the learner how to add one.
  const voices = synth.getVoices()
  if (voices.length && !voices.some(isJa)) emit({ kind: 'problem', problem: 'no-voice' })
  if (synth.speaking || synth.pending) {
    synth.cancel()
    window.setTimeout(() => utter(text, slow, 0), AFTER_CANCEL)
  } else utter(text, slow, 0)
}

/**
 * iPhone only allows speech that starts inside a tap. Speak one silent utterance on the first
 * touch so later read-aloud (after a search, or a tap handled a moment later) is allowed too.
 * Not on Android: there a tap anywhere is enough, and this extra utterance made the first real
 * one fall into the cancel-then-speak gap and stay silent.
 */
function unlockSpeech() {
  if (!canSpeak || isAndroid) return
  const once = () => {
    const u = new SpeechSynthesisUtterance(' ')
    u.volume = 0
    window.speechSynthesis.speak(u)
    window.speechSynthesis.getVoices()
    for (const ev of ['touchend', 'click', 'keydown']) document.removeEventListener(ev, once, true)
  }
  for (const ev of ['touchend', 'click', 'keydown']) document.addEventListener(ev, once, true)
}

export function hasJapaneseVoice() {
  return canSpeak && japaneseVoice() !== null
}

let lastAuto = ''

/**
 * Read a matched word or sentence aloud once the user stops typing.
 * Off when Settings → "Read results aloud" is off (<html data-autospeak="off">).
 */
export function useAutoSpeak(text: string | undefined) {
  useEffect(() => {
    if (!text || !canSpeak || document.documentElement.dataset.autospeak === 'off') return
    const t = setTimeout(() => {
      if (text === lastAuto) return
      lastAuto = text
      speak(text)
    }, 900)
    return () => clearTimeout(t)
  }, [text])
}

/**
 * Tap any Japanese on the page (anything marked lang="ja") to hear it. Elements that already
 * speak on click win; links still navigate (the result is then read by useAutoSpeak).
 */
export function installTapToSpeak() {
  if (!canSpeak) return
  unlockSpeech()
  window.speechSynthesis.getVoices()
  document.addEventListener('click', (e) => {
    const target = e.target as Element | null
    const el = target?.closest('[lang="ja"]')
    // Buttons and links handle their own taps; this is only for plain Japanese text.
    if (!el || target?.closest('button, a[href], input, textarea, select, label, [data-nospeak], [contenteditable]')) return
    if (window.getSelection()?.toString()) return // selecting text, not tapping
    const run = runAt(e.clientX, e.clientY)
    setTimeout(() => {
      if (performance.now() - lastSpoke < 150) return
      // The smallest element around the tap that holds Japanese (one word of a sentence, not the
      // whole line), without furigana. A tap on a reading or label goes to its word.
      const jaOf = (n: Element) => {
        const c = n.cloneNode(true) as Element
        c.querySelectorAll('rt, rp').forEach((r) => r.remove())
        return c
      }
      let copy = jaOf(el)
      for (let n: Element | null = target; n && n !== el; n = n.parentElement) {
        const c = jaOf(n)
        if (JA.test(c.textContent ?? '')) { copy = c; break }
      }
      // Keep only the Japanese: romaji and English glosses shown under words are skipped.
      const text = copy.textContent?.replace(/[^\u3005\u3040-\u30ff\u3400-\u9fff\uff10-\uff19、。？！]/g, '')
      if (!text || !/[\u3040-\u30ff\u3400-\u9fff]/.test(text) || text.length > 300) return
      // Several forms on one line (です ← であります / でございます): read only the tapped one.
      const parts = (copy.textContent ?? '').split(/[^\u3005\u3040-\u30ff\u3400-\u9fff]+/).filter(Boolean)
      speak(parts.length > 1 && run ? run : text)
    }, 0)
  })
}

const JA = /[\u3005\u3040-\u30ff\u3400-\u9fff]/

/** The unbroken run of Japanese characters under the pointer, if any. */
function runAt(x: number, y: number): string | null {
  const doc = document as Document & { caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null }
  let node: Node | null = null
  let offset = 0
  if (doc.caretPositionFromPoint) {
    const p = doc.caretPositionFromPoint(x, y)
    if (p) { node = p.offsetNode; offset = p.offset }
  } else if (document.caretRangeFromPoint) {
    const r = document.caretRangeFromPoint(x, y)
    if (r) { node = r.startContainer; offset = r.startOffset }
  }
  if (!node || node.nodeType !== Node.TEXT_NODE || node.parentElement?.closest('rt')) return null
  const t = (node as Text).data
  let a = Math.min(offset, t.length)
  let b = a
  if (!JA.test(t[a] ?? '') && JA.test(t[a - 1] ?? '')) { a--; b-- }
  if (!JA.test(t[a] ?? '')) return null
  while (a > 0 && JA.test(t[a - 1])) a--
  while (b < t.length && JA.test(t[b])) b++
  return t.slice(a, b) || null
}
