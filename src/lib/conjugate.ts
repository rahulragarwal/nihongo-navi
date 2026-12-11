// Verb and い-adjective conjugation, working on the kana/kanji string directly.

export type WordType = 'godan' | 'ichidan' | 'suru' | 'kuru' | 'adj-i'

export type Form = { label: string; jp: string; en: string; polite?: boolean }

const ROWS: Record<string, string[]> = {
  'う': ['わ', 'い', 'う', 'え', 'お'], 'く': ['か', 'き', 'く', 'け', 'こ'], 'ぐ': ['が', 'ぎ', 'ぐ', 'げ', 'ご'],
  'す': ['さ', 'し', 'す', 'せ', 'そ'], 'つ': ['た', 'ち', 'つ', 'て', 'と'], 'ぬ': ['な', 'に', 'ぬ', 'ね', 'の'],
  'ぶ': ['ば', 'び', 'ぶ', 'べ', 'ぼ'], 'む': ['ま', 'み', 'む', 'め', 'も'], 'る': ['ら', 'り', 'る', 'れ', 'ろ'],
}

const E_I_SOUNDS = 'いきぎしじちぢにひびぴみりえけげせぜてでねへべぺめれ'

/** Common る-verbs that look ichidan but are godan. */
const GODAN_RU = ['はいる', 'はしる', 'しる', 'かえる', 'きる', 'いる', 'しゃべる', 'へる', 'まいる', 'にぎる', 'ける', 'あせる', 'かぎる', 'ちる', 'いじる', 'すべる']
/** These spellings are both: e.g. かえる = 帰る (godan) or 変える (ichidan). */
export const AMBIGUOUS: Record<string, string> = {
  'かえる': '帰る (go home) is godan; 変える (change) is ichidan.',
  'きる': '切る (cut) is godan; 着る (wear) is ichidan.',
  'いる': '要る (need) is godan; いる (be) is ichidan.',
}

/** One-kanji る-verbs that are ichidan (the kanji hides the i/e sound). */
const ICHIDAN_KANJI = ['見る', '着る', '寝る', '居る', '出る', '似る', '煮る', '得る', '経る']

export function guessType(word: string): WordType {
  if (ICHIDAN_KANJI.some((v) => word.endsWith(v))) return 'ichidan'
  if (word.endsWith('する')) return 'suru'
  if (word === 'くる' || word === '来る') return 'kuru'
  if (word.endsWith('い')) return 'adj-i'
  if (word.endsWith('る') && !GODAN_RU.includes(word)) {
    const before = word.at(-2) ?? ''
    if (E_I_SOUNDS.includes(before)) return 'ichidan'
  }
  return 'godan'
}

export function conjugate(word: string, type: WordType): Form[] | null {
  if (!word) return null
  if (type === 'adj-i') {
    if (!word.endsWith('い')) return null
    const stem = word === 'いい' ? 'よ' : word.endsWith('いい') ? word.slice(0, -2) + 'よ' : word.slice(0, -1)
    return [
      { label: 'Present', jp: word + 'です', en: 'is …', polite: true },
      { label: 'Negative', jp: stem + 'くないです', en: 'is not …', polite: true },
      { label: 'Past', jp: stem + 'かったです', en: 'was …', polite: true },
      { label: 'Past negative', jp: stem + 'くなかったです', en: 'was not …', polite: true },
      { label: 'Present', jp: word, en: 'is …' },
      { label: 'Negative', jp: stem + 'くない', en: 'is not …' },
      { label: 'Past', jp: stem + 'かった', en: 'was …' },
      { label: 'Past negative', jp: stem + 'くなかった', en: 'was not …' },
      { label: 'て-form', jp: stem + 'くて', en: '… and (linking)' },
      { label: 'If', jp: stem + 'ければ', en: 'if it is …' },
      { label: 'Adverb', jp: stem + 'く', en: '…ly' },
    ]
  }

  let masu: string, nai: string, te: string, ta: string, pot: string, vol: string, pass: string, caus: string, imp: string, ba: string
  if (type === 'suru') {
    const b = word.slice(0, -2)
    ;[masu, nai, te, ta, pot, vol, pass, caus, imp, ba] = ['し', 'しない', 'して', 'した', 'できる', 'しよう', 'される', 'させる', 'しろ', 'すれば'].map((x) => b + x)
  } else if (type === 'kuru') {
    const k = word.startsWith('来') ? '来' : ''
    const r = (kana: string, rest: string) => (k ? k + rest : kana + rest)
    masu = r('き', ''); nai = r('こ', 'ない'); te = r('き', 'て'); ta = r('き', 'た'); pot = r('こ', 'られる')
    vol = r('こ', 'よう'); pass = r('こ', 'られる'); caus = r('こ', 'させる'); imp = r('こ', 'い'); ba = r('く', 'れば')
  } else if (type === 'ichidan') {
    if (!word.endsWith('る')) return null
    const s = word.slice(0, -1)
    ;[masu, nai, te, ta, pot, vol, pass, caus, imp, ba] = [s, s + 'ない', s + 'て', s + 'た', s + 'られる', s + 'よう', s + 'られる', s + 'させる', s + 'ろ', s + 'れば']
  } else {
    const end = word.at(-1)!
    const row = ROWS[end]
    if (!row) return null
    const s = word.slice(0, -1)
    masu = s + row[1]
    nai = word === 'ある' ? 'ない' : s + row[0] + 'ない'
    const isIku = word === 'いく' || word === '行く' || word.endsWith('行く')
    const tePart = isIku ? 'って' : 'うつる'.includes(end) ? 'って' : 'むぶぬ'.includes(end) ? 'んで' : end === 'く' ? 'いて' : end === 'ぐ' ? 'いで' : 'して'
    te = s + tePart
    ta = s + tePart.replace(/て$/, 'た').replace(/で$/, 'だ')
    pot = s + row[3] + 'る'; vol = s + row[4] + 'う'; pass = s + row[0] + 'れる'; caus = s + row[0] + 'せる'
    imp = s + row[3]; ba = s + row[3] + 'ば'
  }

  return [
    { label: 'Present', jp: masu + 'ます', en: 'do / will do', polite: true },
    { label: 'Negative', jp: masu + 'ません', en: "don't", polite: true },
    { label: 'Past', jp: masu + 'ました', en: 'did', polite: true },
    { label: 'Past negative', jp: masu + 'ませんでした', en: "didn't", polite: true },
    { label: "Let's", jp: masu + 'ましょう', en: "let's …", polite: true },
    { label: 'Present', jp: word, en: 'do / will do' },
    { label: 'Negative', jp: nai, en: "don't" },
    { label: 'Past', jp: ta, en: 'did' },
    { label: 'Past negative', jp: nai.slice(0, -1) + 'かった', en: "didn't" },
    { label: "Let's", jp: vol, en: "let's …" },
    { label: 'て-form', jp: te, en: '… and / please (+ください)' },
    { label: 'Doing now', jp: te + 'いる', en: 'am …ing (casual: ' + te + 'る)' },
    { label: 'Want to', jp: masu + 'たい', en: 'want to …' },
    { label: 'Can', jp: pot, en: 'can …' },
    { label: 'If', jp: ba, en: 'if (I) …' },
    { label: 'Passive', jp: pass, en: 'is …ed (by someone)' },
    { label: 'Make / let', jp: caus, en: 'make / let someone …' },
    { label: 'Command', jp: imp, en: '… ! (blunt)' },
  ]
}
