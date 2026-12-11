import { canSpeak, speak } from '../lib/speech'

/** 🔊 plays at normal speed; the turtle plays slowly. */
export function Speak({ text, size = 'md', slow = true }: { text: string; size?: 'sm' | 'md'; slow?: boolean }) {
  if (!canSpeak || !text) return null
  const cls = size === 'sm'
    ? 'h-7 min-w-7 text-sm'
    : 'h-9 min-w-9 text-base'
  return (
    <span className="inline-flex shrink-0 gap-1 align-middle">
      <button type="button" onClick={(e) => { e.stopPropagation(); speak(text) }} aria-label={`Listen: ${text}`} title="Listen"
        className={`grid place-items-center rounded-full border border-line bg-card px-1.5 hover:border-ink ${cls}`}>🔊</button>
      {slow && (
        <button type="button" onClick={(e) => { e.stopPropagation(); speak(text, true) }} aria-label={`Listen slowly: ${text}`} title="Listen slowly"
          className={`grid place-items-center rounded-full border border-line bg-card px-1.5 hover:border-ink ${cls}`}>🐢</button>
      )}
    </span>
  )
}
