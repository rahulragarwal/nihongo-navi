import { canSpeak, speak } from '../lib/speech'

/** 🔊 plays at normal speed; the turtle plays slowly. */
export function Speak({ text, size = 'md', slow = true }: { text: string; size?: 'sm' | 'md'; slow?: boolean }) {
  if (!canSpeak || !text) return null
  const cls = size === 'sm'
    ? 'h-10 min-w-10 text-base sm:h-7 sm:min-w-7 sm:text-sm'
    : 'h-11 min-w-11 text-base sm:h-9 sm:min-w-9'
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
