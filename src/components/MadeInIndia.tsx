import { useT } from '../lib/i18n'

/** "Made with love in India": a heart in the tricolour with the Ashoka Chakra blue at its centre. */
export function MadeInIndia({ className = '' }: { className?: string }) {
  const t = useT()
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border border-line bg-card px-3 py-1 text-xs text-muted ${className}`}>
      <svg viewBox="0 0 32 30" width="18" height="17" aria-hidden className="shrink-0">
        <defs>
          <clipPath id="nn-heart">
            <path d="M16 29 C 6 21 0 15.5 0 9 C 0 4 4 0 8.6 0 C 11.8 0 14.4 1.8 16 4.4 C 17.6 1.8 20.2 0 23.4 0 C 28 0 32 4 32 9 C 32 15.5 26 21 16 29 Z" />
          </clipPath>
        </defs>
        <g clipPath="url(#nn-heart)">
          <rect width="32" height="10" fill="#FF9933" />
          <rect y="10" width="32" height="10" fill="#FFFFFF" />
          <rect y="20" width="32" height="10" fill="#138808" />
          <circle cx="16" cy="15" r="3.6" fill="none" stroke="#000080" strokeWidth="1" />
          {Array.from({ length: 12 }, (_, i) => (
            <line key={i} x1="16" y1="15" x2={16 + 3.6 * Math.cos((i * Math.PI) / 6)} y2={15 + 3.6 * Math.sin((i * Math.PI) / 6)} stroke="#000080" strokeWidth="0.5" />
          ))}
        </g>
        <path d="M16 29 C 6 21 0 15.5 0 9 C 0 4 4 0 8.6 0 C 11.8 0 14.4 1.8 16 4.4 C 17.6 1.8 20.2 0 23.4 0 C 28 0 32 4 32 9 C 32 15.5 26 21 16 29 Z"
          fill="none" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1" />
      </svg>
      <span>{t('Made with love in India')}</span>
    </span>
  )
}
