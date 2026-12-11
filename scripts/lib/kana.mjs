/** Katakana → hiragana (ー and everything else kept as is). Must match toEntryKey in src/lib/dictionary.ts. */
export function toHira(s) {
  let out = ''
  for (const ch of s) {
    const c = ch.codePointAt(0)
    out += c >= 0x30a1 && c <= 0x30f6 ? String.fromCodePoint(c - 0x60) : ch
  }
  return out
}

export const hasKanji = (s) => /[㐀-鿿豈-﫿々〆ヶ]/.test(s)
export const isKatakana = (s) => /^[゠-ヿー・]+$/.test(s)
