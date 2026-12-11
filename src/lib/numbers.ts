// Arabic number → kanji and reading, with the sound changes learners trip on
// (さんびゃく, ろっぴゃく, はっぴゃく, さんぜん, はっせん, いっせんまん).

const DIGIT_R = ['', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう']
const DIGIT_K = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九']

const HUNDREDS: Record<number, string> = { 1: 'ひゃく', 3: 'さんびゃく', 6: 'ろっぴゃく', 8: 'はっぴゃく' }
const THOUSANDS: Record<number, string> = { 1: 'せん', 3: 'さんぜん', 8: 'はっせん' }

function group(n: number, beforeBigUnit: boolean): { k: string; r: string } {
  const th = Math.floor(n / 1000), h = Math.floor(n / 100) % 10, t = Math.floor(n / 10) % 10, o = n % 10
  let k = '', r = ''
  if (th) {
    k += (th === 1 ? '' : DIGIT_K[th]) + '千'
    r += th === 1 && beforeBigUnit ? 'いっせん' : THOUSANDS[th] ?? DIGIT_R[th] + 'せん'
  }
  if (h) { k += (h === 1 ? '' : DIGIT_K[h]) + '百'; r += HUNDREDS[h] ?? DIGIT_R[h] + 'ひゃく' }
  if (t) { k += (t === 1 ? '' : DIGIT_K[t]) + '十'; r += (t === 1 ? '' : DIGIT_R[t]) + 'じゅう' }
  if (o) { k += DIGIT_K[o]; r += DIGIT_R[o] }
  return { k, r }
}

export function numberToJapanese(n: number): { kanji: string; reading: string } | null {
  if (!Number.isInteger(n) || n < 0 || n > 999_999_999_999) return null
  if (n === 0) return { kanji: '零', reading: 'ゼロ / れい' }
  const units = [{ k: '', r: '' }, { k: '万', r: 'まん' }, { k: '億', r: 'おく' }]
  const parts: string[][] = []
  for (let i = 0, rest = n; rest > 0; i++, rest = Math.floor(rest / 10000)) {
    const g = rest % 10000
    if (!g) continue
    const { k, r } = group(g, i > 0)
    // 一万 / 一億 keep the 一 (unlike 十, 百, 千)
    const kk = i > 0 && g === 1 ? '一' : k
    const rr = i > 0 && g === 1 ? 'いち' : r
    parts.unshift([kk + units[i].k, rr + units[i].r])
  }
  return { kanji: parts.map((p) => p[0]).join(''), reading: parts.map((p) => p[1]).join('') }
}

export const NATIVE = ['ひとつ', 'ふたつ', 'みっつ', 'よっつ', 'いつつ', 'むっつ', 'ななつ', 'やっつ', 'ここのつ', 'とお']

export type Counter = { suffix: string; reading: string; for: string; r: string[] }

/** Readings for 1–10; the irregular ones are why counters need practice. */
export const COUNTERS: Counter[] = [
  { suffix: '人', reading: 'にん', for: 'people', r: ['ひとり', 'ふたり', 'さんにん', 'よにん', 'ごにん', 'ろくにん', 'ななにん', 'はちにん', 'きゅうにん', 'じゅうにん'] },
  { suffix: '個', reading: 'こ', for: 'small things', r: ['いっこ', 'にこ', 'さんこ', 'よんこ', 'ごこ', 'ろっこ', 'ななこ', 'はっこ', 'きゅうこ', 'じゅっこ'] },
  { suffix: '本', reading: 'ほん', for: 'long thin things (bottles, pens)', r: ['いっぽん', 'にほん', 'さんぼん', 'よんほん', 'ごほん', 'ろっぽん', 'ななほん', 'はっぽん', 'きゅうほん', 'じゅっぽん'] },
  { suffix: '枚', reading: 'まい', for: 'flat things (paper, shirts, tickets)', r: ['いちまい', 'にまい', 'さんまい', 'よんまい', 'ごまい', 'ろくまい', 'ななまい', 'はちまい', 'きゅうまい', 'じゅうまい'] },
  { suffix: '杯', reading: 'はい', for: 'cups and glasses', r: ['いっぱい', 'にはい', 'さんばい', 'よんはい', 'ごはい', 'ろっぱい', 'ななはい', 'はっぱい', 'きゅうはい', 'じゅっぱい'] },
  { suffix: '匹', reading: 'ひき', for: 'small animals', r: ['いっぴき', 'にひき', 'さんびき', 'よんひき', 'ごひき', 'ろっぴき', 'ななひき', 'はっぴき', 'きゅうひき', 'じゅっぴき'] },
]
