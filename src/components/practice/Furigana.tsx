// Sentence furigana and the optional romaji line (Settings → romaji) for practice exercises.
import { toRomaji } from 'wanakana'
import { useSettings } from '../../lib/settings'
import { align } from './readings'

/** Romaji of a kana reading, shown only when the learner turned romaji on in Settings. */
export function RomajiLine({ reading, className = '' }: { reading?: string; className?: string }) {
  const [s] = useSettings()
  if (!s.romaji || !reading) return null
  return <p className={`text-sm text-muted ${className}`}>{toRomaji(reading)}</p>
}

/** A sentence with furigana over its kanji; plain text if the reading doesn't line up with it. */
export function SentenceRuby({ jp, reading }: { jp: string; reading?: string }) {
  const pieces = reading ? align(jp, reading) : null
  if (!pieces) return <>{jp}</>
  return <>{pieces.map((p, i) => (p.rt ? <ruby key={i}>{p.text}<rt className="text-[0.5em] font-normal text-muted">{p.rt}</rt></ruby> : <span key={i}>{p.text}</span>))}</>
}
