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

export function speak(text: string, slow = false) {
  if (!canSpeak) return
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
