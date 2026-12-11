import { useSyncExternalStore } from 'react'
import { has, subscribe, toggle } from '../../lib/mywords'
import { play } from '../../lib/sfx'

/** ☆/★ toggle that saves a word to My words (#/words). 44 px on phones. */
export function SaveWord({ jp, reading, en }: { jp: string; reading: string; en: string }) {
  const saved = useSyncExternalStore(subscribe, () => has(jp), () => false)
  return (
    <button type="button" aria-pressed={saved} title={saved ? 'Saved to My words (tap to remove)' : 'Save to My words'}
      aria-label={saved ? `Remove ${jp} from My words` : `Save ${jp} to My words`}
      onClick={(e) => { e.stopPropagation(); if (!saved) play('correct'); toggle({ jp, reading, en }) }}
      className={`grid h-11 min-w-11 shrink-0 place-items-center rounded-full border px-2 text-lg sm:h-9 sm:min-w-9 sm:text-base ${saved ? 'border-ink bg-ink text-card' : 'border-line bg-card hover:border-ink'}`}>
      <span aria-hidden>{saved ? '★' : '☆'}</span>
    </button>
  )
}
