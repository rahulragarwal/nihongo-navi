// Verb and adjective conjugation, working on the kana/kanji string directly.

export type WordType = 'godan' | 'ichidan' | 'suru' | 'kuru' | 'adj-i' | 'adj-na'

export type Form = { label: string; jp: string; en: string; polite?: boolean }

const ROWS: Record<string, string[]> = {
  'う': ['わ', 'い', 'う', 'え', 'お'], 'く': ['か', 'き', 'く', 'け', 'こ'], 'ぐ': ['が', 'ぎ', 'ぐ', 'げ', 'ご'],
  'す': ['さ', 'し', 'す', 'せ', 'そ'], 'つ': ['た', 'ち', 'つ', 'て', 'と'], 'ぬ': ['な', 'に', 'ぬ', 'ね', 'の'],
  'ぶ': ['ば', 'び', 'ぶ', 'べ', 'ぼ'], 'む': ['ま', 'み', 'む', 'め', 'も'], 'る': ['ら', 'り', 'る', 'れ', 'ろ'],
}

const E_I_SOUNDS = 'いきぎしじちぢにひびぴみりえけげせぜてでねへべぺめれ'

/** Common る-verbs that look ichidan but are godan. (いる "to be" is ichidan; 要る is godan, see AMBIGUOUS.) */
const GODAN_RU = ['はいる', 'はしる', 'しる', 'かえる', 'きる', 'しゃべる', 'へる', 'まいる', 'にぎる', 'ける', 'あせる', 'かぎる', 'ちる', 'いじる', 'すべる', 'もどる', 'まじる', 'ひねる', 'せまる', 'てる']
/** These spellings are both: e.g. かえる = 帰る (godan) or 変える (ichidan). */
export const AMBIGUOUS: Record<string, string> = {
  'かえる': '帰る (go home) is godan; 変える (change) is ichidan.',
  'きる': '切る (cut) is godan; 着る (wear) is ichidan.',
  'いる': 'いる (be) is ichidan; 要る (need) is godan.',
}

/** One-kanji る-verbs that are ichidan (the kanji hides the i/e sound). */
const ICHIDAN_KANJI = ['見る', '着る', '寝る', '居る', '出る', '似る', '煮る', '得る', '経る']
/** Kanji る-verbs whose kanji hides an i/e sound but which are godan. */
const GODAN_KANJI = ['帰る', '切る', '入る', '走る', '知る', '要る', '減る', '参る', '握る', '蹴る', '焦る', '限る', '散る', '滑る', '喋る', '戻る', '混じる', '照る']

/**
 * Common な-adjectives. Several end in い (きれい, きらい, ゆうめい) and would otherwise be
 * taken for い-adjectives; the dictionary's part of speech settles it where we have one.
 */
export const NA_ADJ = new Set([
  'きれい', '綺麗', 'きらい', '嫌い', 'ゆうめい', '有名', 'しつれい', '失礼', 'とくい', '得意', 'すき', '好き', 'だいすき', '大好き', 'だいきらい', '大嫌い',
  'しずか', '静か', 'げんき', '元気', 'べんり', '便利', 'ふべん', '不便', 'かんたん', '簡単', 'たいへん', '大変', 'だいじょうぶ', '大丈夫',
  'ひま', '暇', 'じょうず', '上手', 'へた', '下手', 'しんせつ', '親切', 'にぎやか', '賑やか', 'ゆうめい', 'たいせつ', '大切', 'だいじ', '大事',
  'じょうぶ', '丈夫', 'すてき', '素敵', 'いろいろ', '色々', 'おなじ', '同じ', 'ていねい', '丁寧', 'ざんねん', '残念', 'あんぜん', '安全', 'きけん', '危険',
  'ひつよう', '必要', 'むり', '無理', 'へん', '変', 'まじめ', '真面目', 'しあわせ', '幸せ', 'にがて', '苦手', 'じゆう', '自由', 'とくべつ', '特別',
  'あんしん', '安心', 'しんぱい', '心配', 'たしか', '確か', 'さかん', '盛ん', 'けっこう', '結構', 'ハンサム', 'らく', '楽', 'ゆたか', '豊か',
])

/** い-adjectives built on いい/よい ("good") conjugate on よ-: かっこいい → かっこよくない. かわいい is regular. */
const YOI = /(^|[っこどちがもうのは])いい$/
function adjStem(word: string): string {
  if (/かわいい$|可愛い$/.test(word)) return word.slice(0, -1)
  return YOI.test(word) ? word.slice(0, -2) + 'よ' : word.slice(0, -1)
}

/** Best guess of the word type from spelling alone. Pass the dictionary part of speech when known. */
export function guessType(word: string, pos?: string): WordType {
  if (pos) {
    if (/な-adjective|adjectival noun|na-adj/.test(pos)) return 'adj-na'
    if (/い-adjective|adjective \(i\)/.test(pos)) return 'adj-i'
    if (/ichidan/.test(pos)) return 'ichidan'
    if (/godan/.test(pos)) return 'godan'
    if (/くる|kuru/.test(pos)) return 'kuru'
    if (/する|suru/.test(pos)) return 'suru'
  }
  if (NA_ADJ.has(word)) return 'adj-na'
  if (ICHIDAN_KANJI.some((v) => word.endsWith(v))) return 'ichidan'
  if (GODAN_KANJI.some((v) => word.endsWith(v))) return 'godan'
  if (word.endsWith('する')) return 'suru'
  if (word === 'くる' || word === '来る') return 'kuru'
  if (word.endsWith('い')) return 'adj-i'
  if (word.endsWith('る') && !GODAN_RU.includes(word)) {
    const before = word.at(-2) ?? ''
    if (E_I_SOUNDS.includes(before)) return 'ichidan'
  }
  return 'godan'
}

/**
 * Verbs whose ている form describes a state after a change ("has gone", "is married", "knows"),
 * not an action in progress.
 */
const STATE_VERBS = new Set(['いく', '行く', 'くる', '来る', 'しる', '知る', 'けっこんする', '結婚する', 'しぬ', '死ぬ', 'きる', '着る', 'すむ', '住む',
  'もつ', '持つ', 'つく', '着く', 'かえる', '帰る', 'でかける', '出かける', 'ふとる', '太る', 'やせる', '痩せる', 'つかれる', '疲れる', 'おきる', '起きる',
  'すわる', '座る', 'たつ', '立つ', 'あく', '開く', 'しまる', '閉まる', 'こわれる', '壊れる', 'にる', '似る', 'はいる', '入る', 'でる', '出る', 'おぼえる', '覚える'])
export const isStateVerb = (word: string) => STATE_VERBS.has(word)

export function conjugate(word: string, type: WordType): Form[] | null {
  if (!word) return null
  if (type === 'adj-na') {
    const w = word.replace(/[なだ]$/, '')
    return [
      { label: 'Present', jp: w + 'です', en: 'is …', polite: true },
      { label: 'Negative', jp: w + 'じゃありません', en: 'is not …', polite: true },
      { label: 'Past', jp: w + 'でした', en: 'was …', polite: true },
      { label: 'Past negative', jp: w + 'じゃありませんでした', en: 'was not …', polite: true },
      { label: 'Present', jp: w + 'だ', en: 'is …' },
      { label: 'Negative', jp: w + 'じゃない', en: 'is not … (written: ではない)' },
      { label: 'Past', jp: w + 'だった', en: 'was …' },
      { label: 'Past negative', jp: w + 'じゃなかった', en: 'was not …' },
      { label: 'Before a noun', jp: w + 'な', en: 'a … (thing): add な before a noun' },
      { label: 'て-form', jp: w + 'で', en: '… and (linking)' },
      { label: 'If', jp: w + 'なら', en: 'if it is …' },
      { label: 'Adverb', jp: w + 'に', en: '…ly' },
    ]
  }
  if (type === 'adj-i') {
    if (!word.endsWith('い')) return null
    const stem = adjStem(word)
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
    if (!word.endsWith('する')) return null
    const b = word.slice(0, -2)
    ;[masu, nai, te, ta, pot, vol, pass, caus, imp, ba] = ['し', 'しない', 'して', 'した', 'できる', 'しよう', 'される', 'させる', 'しろ', 'すれば'].map((x) => b + x)
  } else if (type === 'kuru') {
    if (!/(くる|来る)$/.test(word)) return null
    const pre = word.slice(0, -2)
    const k = word.endsWith('来る') ? '来' : ''
    const r = (kana: string, rest: string) => pre + (k ? k + rest : kana + rest)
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

  const state = isStateVerb(word)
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
    state
      ? { label: 'State', jp: te + 'いる', en: 'has …-ed / is … (the result of a change; casual: ' + te + 'る)' }
      : { label: 'Doing now', jp: te + 'いる', en: 'am …ing (casual: ' + te + 'る)' },
    { label: 'Want to', jp: masu + 'たい', en: 'want to …' },
    { label: 'Can', jp: pot, en: 'can …' },
    { label: 'If', jp: ba, en: 'if (I) …' },
    { label: 'Passive', jp: pass, en: 'is …ed (by someone)' },
    { label: 'Make / let', jp: caus, en: 'make / let someone …' },
    { label: 'Command', jp: imp, en: '… ! (blunt)' },
  ]
}
