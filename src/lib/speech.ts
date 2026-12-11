import { useEffect } from 'react'
// Text-to-speech with the browser's built-in Japanese voice: no backend, no key.

let cached: SpeechSynthesisVoice | null | undefined

function japaneseVoice(): SpeechSynthesisVoice | null {
  if (cached !== undefined && cached !== null) return cached
  const voices = window.speechSynthesis?.getVoices() ?? []
  const ja = voices.filter((v) => v.lang.replace('_', '-').toLowerCase().startsWith('ja'))
  // Prefer higher-quality online/natural voices when the browser offers them.
  // Phones: an on-device voice (network voices often stay silent on mobile data). Desktop: the
  // nicer natural/online voices.
  cached = (mobile ? ja.find((v) => v.localService) : ja.find((v) => /natural|online|google/i.test(v.name))) ?? ja[0] ?? null
  return cached
}

const mobile = typeof navigator !== 'undefined' && /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)

export const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window

if (canSpeak) window.speechSynthesis.onvoiceschanged = () => { cached = undefined }

let lastSpoke = 0

export function speak(text: string, slow = false) {
  if (!canSpeak) return
  lastSpoke = performance.now()
  const synth = window.speechSynthesis
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'ja-JP'
  const v = japaneseVoice()
  if (v) u.voice = v
  u.rate = slow ? 0.6 : 0.95
  current = u // keep a reference: Chrome can drop an utterance that gets garbage-collected
  u.onend = () => { if (current === u) current = null }
  // Android Chrome drops a speak() that comes straight after cancel(): wait a moment when
  // something is still playing. A paused engine (after the app was in the background) is resumed.
  if (synth.speaking || synth.pending) {
    synth.cancel()
    setTimeout(() => { synth.resume(); synth.speak(u) }, 80)
  } else {
    synth.resume()
    synth.speak(u)
  }
}

let current: SpeechSynthesisUtterance | null = null

/**
 * iPhone and some Android browsers only allow speech that starts inside a tap. Speak one
 * silent utterance on the first touch so later read-aloud (after a search, or a tap handled a
 * moment later) is allowed too, and load the voice list early.
 */
function unlockSpeech() {
  if (!canSpeak) return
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
