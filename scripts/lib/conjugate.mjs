// Minimal port of src/lib/conjugate.ts (verbs only) for build time.
// Only the plain forms needed by the "spoken" heuristics are produced.
const ROWS = {
  'う': ['わ', 'い', 'う', 'え', 'お'], 'く': ['か', 'き', 'く', 'け', 'こ'], 'ぐ': ['が', 'ぎ', 'ぐ', 'げ', 'ご'],
  'す': ['さ', 'し', 'す', 'せ', 'そ'], 'つ': ['た', 'ち', 'つ', 'て', 'と'], 'ぬ': ['な', 'に', 'ぬ', 'ね', 'の'],
  'ぶ': ['ば', 'び', 'ぶ', 'べ', 'ぼ'], 'む': ['ま', 'み', 'む', 'め', 'も'], 'る': ['ら', 'り', 'る', 'れ', 'ろ'],
}

/** @returns {{ dict: string, nai: string, ta: string, vol: string } | null} */
export function plainForms(word, type) {
  if (!word) return null
  let nai, ta, vol
  if (type === 'suru') {
    if (!word.endsWith('する')) return null
    const b = word.slice(0, -2)
    ;[nai, ta, vol] = [b + 'しない', b + 'した', b + 'しよう']
  } else if (type === 'kuru') {
    const k = word.startsWith('来') ? '来' : ''
    const r = (kana, rest) => (k ? k + rest : kana + rest)
    ;[nai, ta, vol] = [r('こ', 'ない'), r('き', 'た'), r('こ', 'よう')]
  } else if (type === 'ichidan') {
    if (!word.endsWith('る')) return null
    const s = word.slice(0, -1)
    ;[nai, ta, vol] = [s + 'ない', s + 'た', s + 'よう']
  } else {
    const end = word.at(-1)
    const row = ROWS[end]
    if (!row) return null
    const s = word.slice(0, -1)
    nai = word === 'ある' ? 'ない' : s + row[0] + 'ない'
    const isIku = word === 'いく' || word === '行く' || word.endsWith('行く')
    const tePart = isIku ? 'って' : 'うつる'.includes(end) ? 'って' : 'むぶぬ'.includes(end) ? 'んで' : end === 'く' ? 'いて' : end === 'ぐ' ? 'いで' : 'して'
    ta = s + tePart.replace(/て$/, 'た').replace(/で$/, 'だ')
    vol = s + row[4] + 'う'
  }
  return { dict: word, nai, ta, vol }
}

/** kuromoji conjugated_type → WordType of the app conjugator. */
export function typeFromKuromoji(ct) {
  if (ct.startsWith('一段')) return 'ichidan'
  if (ct === 'サ変・スル') return 'suru'
  if (ct.startsWith('カ変')) return 'kuru'
  if (ct.startsWith('五段') && !ct.includes('特殊')) return 'godan'
  return null // ラ行特殊 (くださる, いらっしゃる…) and others: not handled
}
