// "Do you already know how to read this?" Used to fade out furigana as you learn.
import { statusOf } from './srs'

const KANJI = /[㐀-鿿々]/g

/**
 * True when the reading can be hidden: the word itself is a known card in My words,
 * or every kanji in it is a known card in the kanji decks. Off when the setting is off.
 */
export function knowsReading(jp: string): boolean {
  if (typeof document === 'undefined' || document.documentElement.dataset.fade === 'off') return false
  if (statusOf('my:' + jp) === 'known') return true
  const kanji = jp.match(KANJI)
  return !!kanji && kanji.every((k) => statusOf('kj:' + k) === 'known')
}
