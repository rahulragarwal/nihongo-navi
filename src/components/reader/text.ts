import { knowsReading } from '../../lib/known'
// Splitting pasted Japanese into paragraphs and sentences, and sample texts to try.
import type { Word } from '../../lib/sentence'

export type Sentence = { body: string; end: string }

const END = /[。．！？!?…]+[」』）)]*$/

/** Paragraphs (one per line) of sentences, each with its closing punctuation kept apart. */
export function splitText(text: string): Sentence[][] {
  return text
    .split(/\n+/)
    .map((line) => (line.match(/[^。．！？!?]+(?:[。．！？!?…]+[」』）)]*)?/g) ?? [])
      .map((s) => s.trim())
      .filter((s) => /\S/.test(s))
      .map((s) => {
        const end = s.match(END)?.[0] ?? ''
        return { body: s.slice(0, s.length - end.length), end }
      }))
    .filter((p) => p.length > 0)
}

/** What to hand to analyze(): quotes and brackets become spaces; a closing ？ is kept so questions are spotted. */
export function forAnalysis(s: Sentence): string {
  return s.body.replace(/[「」『』（）()"“”]/g, ' ') + (/[？?]/.test(s.end) ? '？' : '')
}

const HAS_JP = /[぀-ヿ㐀-鿿々]/
const KANJI = /[㐀-鿿々]/
const KANA_ONLY = /^[぀-ヿー]+$/

/** Show the word as it was written in the text (analyze() may swap kana for the usual kanji). */
export function shown(w: Word): string {
  return HAS_JP.test(w.typed) ? w.typed : w.jp
}

/** A reading worth showing as furigana: only for words with kanji and a clean kana reading. */
export function rubyReading(w: Word): string | undefined {
  const text = shown(w)
  return KANJI.test(text) && KANA_ONLY.test(w.reading) && !knowsReading(text) ? w.reading : undefined
}

export const SAMPLES: { title: string; text: string }[] = [
  {
    title: 'Introducing yourself',
    text: 'はじめまして。わたしはアンナです。イギリスから来ました。日本語を勉強しています。どうぞよろしくおねがいします。',
  },
  {
    title: 'My morning',
    text: '毎朝六時に起きます。コーヒーを飲みます。七時に家を出ます。電車で学校に行きます。',
  },
  {
    title: 'At the weekend',
    text: '昨日は友達と映画を見ました。とても面白かったです。\n来週は一緒に寿司を食べませんか？',
  },
]
