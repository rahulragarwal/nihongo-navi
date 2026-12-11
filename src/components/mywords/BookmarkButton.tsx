import { useSyncExternalStore } from 'react'
import { isBookmarked, subscribe, toggleBookmark } from '../../lib/notes'

/** Bookmark a Learn topic; bookmarks are listed on the My words page. */
export function BookmarkButton({ id, title }: { id: string; title: string }) {
  const on = useSyncExternalStore(subscribe, () => isBookmarked(id), () => false)
  return (
    <button type="button" aria-pressed={on} onClick={() => toggleBookmark(id, title)}
      title={on ? 'Remove bookmark' : 'Bookmark this topic'}
      className={`inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm sm:h-9 ${on ? 'border-ink bg-ink text-card' : 'border-line bg-card hover:border-ink'}`}>
      <span aria-hidden>{on ? '🔖' : '📑'}</span>{on ? 'Bookmarked' : 'Bookmark'}
    </button>
  )
}
