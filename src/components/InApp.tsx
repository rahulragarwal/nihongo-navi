import { useEffect, useState } from 'react'
import { looksEnglish } from '../lib/english'
import { useT } from '../lib/i18n'
import type { ContentHit, PhraseHit } from '../lib/contentIndex'

type Found = { q: string; pages: ContentHit[]; phrases: PhraseHit[] }

/**
 * Under the search box: lessons, grammar patterns and tools of this app that match the search,
 * and (for English searches) phrasebook entries with a hand-written translation.
 */
export function InApp({ query }: { query: string }) {
  const t = useT()
  const [found, setFound] = useState<Found>({ q: '', pages: [], phrases: [] })
  useEffect(() => {
    let live = true
    import('../lib/contentIndex').then(({ searchContent, searchPhrases }) => {
      if (!live) return
      setFound({ q: query, pages: searchContent(query, 3), phrases: looksEnglish(query) ? searchPhrases(query, 2) : [] })
    })
    return () => { live = false }
  }, [query])
  if (found.q !== query || (!found.pages.length && !found.phrases.length)) return null
  return (
    <section aria-label={t('Also in this app')} className="rounded-2xl border border-line bg-card p-3">
      <h2 className="text-xs font-bold tracking-wide text-muted uppercase">{t('Also in this app')}</h2>
      <ul className="mt-2 grid gap-2 sm:grid-cols-2">
        {found.phrases.map((p) => (
          <li key={p.jp}>
            <a href={`#/word/${encodeURIComponent(p.jp)}`} className="flex min-h-14 flex-col justify-center rounded-xl border border-line px-3 py-2 hover:border-ink">
              <span className="text-xs text-muted">{t('Phrase')} · {p.en}</span>
              <span lang="ja" className="font-display text-lg font-extrabold">{p.jp}</span>
            </a>
          </li>
        ))}
        {found.pages.map((h) => (
          <li key={h.href + h.jp}>
            <a href={h.href} onClick={() => window.scrollTo({ top: 0 })} className="flex min-h-14 flex-col justify-center rounded-xl border border-line px-3 py-2 hover:border-ink">
              <span className="text-xs text-muted">{t(h.tag)}{h.sub ? ` · ${h.sub}` : ''}</span>
              <span className="font-bold">{h.jp && <span lang="ja" className="mr-2 font-display text-lg font-extrabold">{h.jp}</span>}{h.title}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
