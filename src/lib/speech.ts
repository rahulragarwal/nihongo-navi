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
    if (!el || target?.closest('a[href], input, textarea, select, [data-nospeak], [contenteditable]')) return
    if (window.getSelection()?.toString()) return // selecting text, not tapping
    setTimeout(() => {
      if (performance.now() - lastSpoke < 150) return
      // The tapped ruby base, or the smallest Japanese element, without furigana.
      const copy = el.cloneNode(true) as Element
      copy.querySelectorAll('rt, rp').forEach((r) => r.remove())
      const text = copy.textContent?.replace(/\s+/g, '').trim()
      if (text && /[\u3040-\u30ff\u3400-\u9fff]/.test(text) && text.length <= 300) speak(text)
    }, 0)
  })
}
