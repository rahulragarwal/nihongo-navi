import { useEffect, useState } from 'react'
import { toRomaji } from 'wanakana'
import { align } from '../practice/readings'
import { useSettings } from '../../lib/settings'
import { useSound } from '../../lib/i18n'
import type { Piece } from '../../lib/furigana'

// Japanese in lessons, with readings over the kanji (furigana) so beginners can read every
// example, and romaji underneath when the "Show romaji" setting is on.

const KANJI = /[一-龯㐀-䶿々]/
const cache = new Map<string, Promise<Piece[] | null>>()

/** Furigana for text that has no reading in the lesson data, worked out word by word. */
function autoPieces(jp: string): Promise<Piece[] | null> {
  let p = cache.get(jp)
  if (!p) {
    p = import('../../lib/sentence').then(async ({ analyze }) => {
      const { words } = await analyze(jp, (await import('../../lib/engine')).bulkEngine())
      const out: Piece[] = []
      let at = 0
      for (const w of words) {
        const i = jp.indexOf(w.typed, at)
        if (i < 0) continue
        if (i > at) out.push({ text: jp.slice(at, i) })
        out.push(...(KANJI.test(w.typed) ? align(w.typed, w.reading) ?? [{ text: w.typed, rt: w.reading }] : [{ text: w.typed }]))
        at = i + w.typed.length
      }
      if (at < jp.length) out.push({ text: jp.slice(at) })
      return out
    }).catch(() => null)
    cache.set(jp, p)
  }
  return p
}

function useAuto(jp: string, on: boolean): Piece[] | null {
  const [res, setRes] = useState<{ jp: string; pieces: Piece[] | null } | null>(null)
  useEffect(() => {
    if (!on) return
    let live = true
    autoPieces(jp).then((pieces) => { if (live) setRes({ jp, pieces }) })
    return () => { live = false }
  }, [jp, on])
  return res && res.jp === jp ? res.pieces : null
}

type Props = {
  jp: string
  /** Kana reading of the whole text, if the lesson data has it. */
  reading?: string
  className?: string
  /** Show the romaji line (when the setting is on). Default true. */
  romaji?: boolean
}

export function Ja({ jp, reading, className = '', romaji = true }: Props) {
  const [s] = useSettings()
  const sound = useSound()
  const given = reading && reading !== jp ? align(jp, reading) : null
  const auto = useAuto(jp, !reading && KANJI.test(jp))
  const pieces = given ?? auto
  const kana = reading ?? (pieces ? pieces.map((p) => p.rt ?? p.text).join('') : KANJI.test(jp) ? '' : jp)
  return (
    <>
      <span lang="ja" className={className}>
        {pieces
          ? pieces.map((p, i) => (p.rt ? <ruby key={i}>{p.text}<rt className="text-[0.5em] font-normal text-muted">{p.rt}</rt></ruby> : <span key={i}>{p.text}</span>))
          : jp}
      </span>
      {/* Reading that couldn't be lined up with the kanji (なに / なん): show it underneath. */}
      {reading && reading !== jp && !given && <span lang="ja" className="block text-sm font-normal text-muted">{reading}</span>}
      {romaji && s.romaji && kana && (
        <span className="block text-sm font-normal text-muted italic">{s.lang === 'hi' ? sound(kana) : toRomaji(kana.replace(/\s*\/\s*/g, ' / '))}</span>
      )}
    </>
  )
}
