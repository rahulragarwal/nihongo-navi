import { useEffect } from 'react'
// Text-to-speech with the browser's built-in Japanese voice: no backend, no key.

let cached: SpeechSynthesisVoice | null | undefined

function japaneseVoice(): SpeechSynthesisVoice | null {
  if (cached !== undefined && cached !== null) return cached
  const voices = window.speechSynthesis?.getVoices() ?? []
  const ja = voices.filter((v) => v.lang.replace('_', '-').toLowerCase().startsWith('ja'))
  // Prefer higher-quality online/natural voices when the browser offers them.
  cached = ja.find((v) => /natural|online|google/i.test(v.name)) ?? ja[0] ?? null
  return cached
}

export const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window

if (canSpeak) window.speechSynthesis.onvoiceschanged = () => { cached = undefined }

let lastSpoke = 0

export function speak(text: string, slow = false) {
  if (!canSpeak) return
  lastSpoke = performance.now()
  const synth = window.speechSynthesis
  synth.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'ja-JP'
  const v = japaneseVoice()
  if (v) u.voice = v
  u.rate = slow ? 0.6 : 0.95
  synth.speak(u)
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
  document.addEventListener('click', (e) => {
    const target = e.target as Element | null
    const el = target?.closest('[lang="ja"]')
    // Buttons and links handle their own taps; this is only for plain Japanese text.
    if (!el || target?.closest('button, a[href], input, textarea, select, label, [data-nospeak], [contenteditable]')) return
    if (window.getSelection()?.toString()) return // selecting text, not tapping
    const run = runAt(e.clientX, e.clientY)
    setTimeout(() => {
      if (performance.now() - lastSpoke < 150) return
      // The tapped ruby base, or the smallest Japanese element, without furigana.
      const copy = el.cloneNode(true) as Element
      copy.querySelectorAll('rt, rp').forEach((r) => r.remove())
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
