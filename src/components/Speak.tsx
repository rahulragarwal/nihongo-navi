import { canSpeak, speak } from '../lib/speech'
import { useT } from '../lib/i18n'

/** Speaker icon in the current text colour. */
export function SpeakerIcon({ size = 18 }: { size?: number }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7" />
      <path d="M18.5 5.5a9 9 0 0 1 0 13" />
    </svg>
  )
}

/** Snail-ish "slow" icon: a speaker with a short pause mark. */
function SlowIcon({ size = 18 }: { size?: number }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor" />
      <path d="M15 12h.01M18 12h.01M21 12h.01" />
    </svg>
  )
}

/**
 * Listen at normal speed, and slowly. `labels` shows the words "Listen" / "Slow" next to
 * the icons (result pages); otherwise the buttons are icon-only with an accessible name.
 */
export function Speak({ text, size = 'md', slow = true, labels = false }: { text: string; size?: 'sm' | 'md'; slow?: boolean; labels?: boolean }) {
  const t = useT()
  if (!canSpeak || !text) return null
  // At least 44px on phones; a little smaller with a mouse.
  const cls = size === 'sm'
    ? 'h-11 min-w-11 text-sm sm:h-8 sm:min-w-8'
    : 'h-11 min-w-11 text-sm sm:h-9 sm:min-w-9'
  const btn = `inline-flex items-center justify-center gap-1.5 rounded-full border border-line bg-card text-ink hover:border-ink ${labels ? 'px-3' : 'px-1.5'} ${cls}`
  return (
    <span className="inline-flex shrink-0 gap-1 align-middle">
      <button type="button" onClick={(e) => { e.stopPropagation(); speak(text) }} aria-label={labels ? undefined : `${t('Listen')}: ${text}`} title={t('Listen')} className={btn}>
        <SpeakerIcon />{labels && <span>{t('Listen')}</span>}
      </button>
      {slow && (
        <button type="button" onClick={(e) => { e.stopPropagation(); speak(text, true) }} aria-label={labels ? undefined : `${t('Listen slowly')}: ${text}`} title={t('Listen slowly')} className={btn}>
          <SlowIcon />{labels && <span>{t('Slow')}</span>}
        </button>
      )}
    </span>
  )
}
