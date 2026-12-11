// Japanese kana → Devanagari, so Hindi readers see how Japanese sounds in their own script
// (たべる → तबेरु, ありがとう → अरिगातो). Long vowels use the long matra; っ doubles the next consonant.
import { toHiragana } from 'wanakana'

// Consonant (with inherent a) for each kana row; vowels a i u e o → matra
const V: Record<string, [string, string]> = { a: ['अ', ''], i: ['इ', 'ि'], u: ['उ', 'ु'], e: ['ए', 'े'], o: ['ओ', 'ो'] }
const LONG: Record<string, [string, string]> = { a: ['आ', 'ा'], i: ['ई', 'ी'], u: ['ऊ', 'ू'], e: ['ए', 'े'], o: ['ओ', 'ो'] }

// kana → [consonant, vowel]
const K: Record<string, [string, keyof typeof V]> = {}
const rows: [string, string, string][] = [
  ['あいうえお', '', ''], ['かきくけこ', 'क', ''], ['がぎぐげご', 'ग', ''], ['さしすせそ', 'स', ''], ['ざじずぜぞ', 'ज़', ''],
  ['たちつてと', 'त', ''], ['だぢづでど', 'द', ''], ['なにぬねの', 'न', ''], ['はひふへほ', 'ह', ''], ['ばびぶべぼ', 'ब', ''],
  ['ぱぴぷぺぽ', 'प', ''], ['まみむめも', 'म', ''], ['らりるれろ', 'र', ''],
]
for (const [kana, c] of rows) [...kana].forEach((k, i) => { K[k] = [c, 'aiueo'[i] as keyof typeof V] })
Object.assign(K, {
  し: ['श', 'i'], じ: ['ज', 'i'], ち: ['च', 'i'], つ: ['त्स', 'u'], ふ: ['फ़', 'u'], ぢ: ['ज', 'i'], づ: ['ज़', 'u'],
  や: ['य', 'a'], ゆ: ['य', 'u'], よ: ['य', 'o'], わ: ['व', 'a'], を: ['', 'o'],
})
// Small ゃゅょ after an i-kana: きゃ → क्य, しゃ → शा, ちゃ → चा, じゃ → जा
const SMALL: Record<string, keyof typeof V> = { ゃ: 'a', ゅ: 'u', ょ: 'o' }
const PALATAL = new Set(['श', 'च', 'ज'])

export function toDevanagari(text: string): string {
  // The greeting は is said わ
  const h = toHiragana(text).replace(/(こんにち|こんばん)は/g, '$1わ')
  let out = ''
  let double = false
  const chars = [...h]
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i]
    if (ch === 'っ') { double = true; continue }
    if (ch === 'ん') { out += 'न्'; continue }
    if (ch === 'ー') continue // already lengthened the vowel before it
    const k = K[ch]
    if (!k) { out += ch; double = false; continue }
    let [c, v] = k
    const next = chars[i + 1]
    if (next && SMALL[next]) {
      v = SMALL[next]
      c = PALATAL.has(c) ? c : c ? c + '्य' : 'य'
      i++
    }
    // Long vowels: おう / えい / same vowel twice / ー
    const after = chars[i + 1]
    const long = after === 'ー' || (after === 'う' && (v === 'o' || v === 'u')) || (after === 'い' && v === 'e') ||
      (after && K[after] && !K[after][0] && K[after][1] === v)
    if (long) i++
    // Hindi drops a final short a (देन्श reads densh), so write it long at a word's end
    const nx = chars[i + 1]
    const end = !nx || !(K[nx] || nx === 'ん' || nx === 'っ' || nx === 'ー')
    const [ind, mat] = long || (end && v === 'a' && c) ? LONG[v] : V[v]
    if (double && c) out += c.replace('्य', '') + '्'
    double = false
    out += c ? c + mat : ind
  }
  return out.replace(/न्(?=[पबम])/g, 'म्').replace(/न्$/, 'न')
}
