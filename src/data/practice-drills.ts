// Content for the newer Practice tabs: conjugation drills, numbers, kana games.
// Hand-written; the logic that uses it lives in src/lib/drills.ts.

export type DrillGroup = 'godan' | 'ichidan' | 'irregular' | 'adj-i' | 'adj-na'

export type DrillWord = {
  /** Dictionary form as usually written (may contain kanji). */
  jp: string
  /** Dictionary form in hiragana. */
  kana: string
  en: string
  group: DrillGroup
}

const v = (group: DrillGroup) => (jp: string, kana: string, en: string): DrillWord => ({ jp, kana, en, group })
const g = v('godan'), ic = v('ichidan'), ir = v('irregular'), ai = v('adj-i'), na = v('adj-na')

/** Common N5 verbs and adjectives, grouped the way textbooks teach them. */
export const DRILL_WORDS: DrillWord[] = [
  g('行く', 'いく', 'to go'), g('書く', 'かく', 'to write'), g('聞く', 'きく', 'to listen, to ask'), g('歩く', 'あるく', 'to walk'),
  g('泳ぐ', 'およぐ', 'to swim'), g('話す', 'はなす', 'to speak'), g('待つ', 'まつ', 'to wait'), g('持つ', 'もつ', 'to hold, to have'),
  g('死ぬ', 'しぬ', 'to die'), g('遊ぶ', 'あそぶ', 'to play'), g('飲む', 'のむ', 'to drink'), g('読む', 'よむ', 'to read'),
  g('買う', 'かう', 'to buy'), g('会う', 'あう', 'to meet'), g('帰る', 'かえる', 'to go home'), g('入る', 'はいる', 'to enter'),
  g('作る', 'つくる', 'to make'), g('分かる', 'わかる', 'to understand'), g('乗る', 'のる', 'to ride, to get on'), g('休む', 'やすむ', 'to rest'),
  ic('食べる', 'たべる', 'to eat'), ic('見る', 'みる', 'to see, to watch'), ic('寝る', 'ねる', 'to sleep'), ic('起きる', 'おきる', 'to get up'),
  ic('出る', 'でる', 'to leave, to go out'), ic('着る', 'きる', 'to wear'), ic('教える', 'おしえる', 'to teach'), ic('開ける', 'あける', 'to open'),
  ic('忘れる', 'わすれる', 'to forget'), ic('借りる', 'かりる', 'to borrow'),
  ir('する', 'する', 'to do'), ir('来る', 'くる', 'to come'), ir('勉強する', 'べんきょうする', 'to study'), ir('料理する', 'りょうりする', 'to cook'),
  ai('高い', 'たかい', 'expensive, tall'), ai('安い', 'やすい', 'cheap'), ai('大きい', 'おおきい', 'big'), ai('小さい', 'ちいさい', 'small'),
  ai('新しい', 'あたらしい', 'new'), ai('古い', 'ふるい', 'old (things)'), ai('暑い', 'あつい', 'hot (weather)'), ai('寒い', 'さむい', 'cold (weather)'),
  ai('おいしい', 'おいしい', 'tasty'), ai('楽しい', 'たのしい', 'fun'), ai('いい', 'いい', 'good'), ai('難しい', 'むずかしい', 'difficult'),
  na('好き', 'すき', 'liked'), na('静か', 'しずか', 'quiet'), na('元気', 'げんき', 'well, lively'), na('有名', 'ゆうめい', 'famous'),
  na('きれい', 'きれい', 'pretty, clean'), na('便利', 'べんり', 'convenient'), na('簡単', 'かんたん', 'easy'), na('暇', 'ひま', 'free (not busy)'),
]

export const GROUP_LABEL: Record<DrillGroup, { title: string; jp: string; hint: string }> = {
  godan: { title: 'Godan verbs', jp: '五段', hint: 'う-verbs: 行く, 飲む, 帰る…' },
  ichidan: { title: 'Ichidan verbs', jp: '一段', hint: 'る-verbs: 食べる, 見る…' },
  irregular: { title: 'する and くる', jp: '不規則', hint: 'The two irregular verbs' },
  'adj-i': { title: 'い-adjectives', jp: 'い形容詞', hint: '高い, 新しい, いい…' },
  'adj-na': { title: 'な-adjectives', jp: 'な形容詞', hint: '静か, 好き, きれい…' },
}

// ---------------------------------------------------------------------
// Kana for the games
// ---------------------------------------------------------------------

/** Hiragana by row, in teaching order. Katakana is derived from these. */
export const KANA_ROWS: string[][] = [
  ['あ', 'い', 'う', 'え', 'お'],
  ['か', 'き', 'く', 'け', 'こ'],
  ['さ', 'し', 'す', 'せ', 'そ'],
  ['た', 'ち', 'つ', 'て', 'と'],
  ['な', 'に', 'ぬ', 'ね', 'の'],
  ['は', 'ひ', 'ふ', 'へ', 'ほ'],
  ['ま', 'み', 'む', 'め', 'も'],
  ['や', 'ゆ', 'よ'],
  ['ら', 'り', 'る', 'れ', 'ろ'],
  ['わ', 'を', 'ん'],
  ['が', 'ぎ', 'ぐ', 'げ', 'ご', 'ざ', 'じ', 'ず', 'ぜ', 'ぞ'],
  ['だ', 'で', 'ど', 'ば', 'び', 'ぶ', 'べ', 'ぼ', 'ぱ', 'ぴ', 'ぷ', 'ぺ', 'ぽ'],
  ['きゃ', 'きゅ', 'きょ', 'しゃ', 'しゅ', 'しょ', 'ちゃ', 'ちゅ', 'ちょ', 'にゃ', 'りょ', 'じゃ', 'じょ'],
]

export const toKatakana = (s: string) => s.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60))
export const toHira = (s: string) => s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))

/** Short everyday words for Memory match and the daily challenge (word, reading, meaning). */
export const MATCH_WORDS: [string, string, string][] = [
  ['水', 'みず', 'water'], ['猫', 'ねこ', 'cat'], ['犬', 'いぬ', 'dog'], ['本', 'ほん', 'book'], ['山', 'やま', 'mountain'],
  ['川', 'かわ', 'river'], ['車', 'くるま', 'car'], ['駅', 'えき', 'station'], ['雨', 'あめ', 'rain'], ['花', 'はな', 'flower'],
  ['魚', 'さかな', 'fish'], ['肉', 'にく', 'meat'], ['朝', 'あさ', 'morning'], ['夜', 'よる', 'night'], ['友達', 'ともだち', 'friend'],
  ['先生', 'せんせい', 'teacher'], ['学校', 'がっこう', 'school'], ['電車', 'でんしゃ', 'train'], ['お茶', 'おちゃ', 'green tea'], ['名前', 'なまえ', 'name'],
  ['今日', 'きょう', 'today'], ['明日', 'あした', 'tomorrow'], ['天気', 'てんき', 'weather'], ['家', 'いえ', 'house, home'], ['手', 'て', 'hand'],
  ['目', 'め', 'eye'], ['耳', 'みみ', 'ear'], ['口', 'くち', 'mouth'], ['空', 'そら', 'sky'], ['店', 'みせ', 'shop'],
  ['仕事', 'しごと', 'work, job'], ['時間', 'じかん', 'time'], ['お金', 'おかね', 'money'], ['日本語', 'にほんご', 'Japanese (language)'], ['電話', 'でんわ', 'telephone'],
  ['子供', 'こども', 'child'], ['部屋', 'へや', 'room'], ['写真', 'しゃしん', 'photo'], ['新聞', 'しんぶん', 'newspaper'], ['海', 'うみ', 'sea'],
]
