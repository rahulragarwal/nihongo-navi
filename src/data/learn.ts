import { toHiragana, toKatakana } from 'wanakana'
import type { Level } from './samples'

// ---------- 1. Hiragana ----------

/** Romaji grid; '' marks an empty cell. Kana are generated with wanakana. */
export const KANA_BASIC: string[][] = [
  ['a', 'i', 'u', 'e', 'o'],
  ['ka', 'ki', 'ku', 'ke', 'ko'],
  ['sa', 'shi', 'su', 'se', 'so'],
  ['ta', 'chi', 'tsu', 'te', 'to'],
  ['na', 'ni', 'nu', 'ne', 'no'],
  ['ha', 'hi', 'fu', 'he', 'ho'],
  ['ma', 'mi', 'mu', 'me', 'mo'],
  ['ya', '', 'yu', '', 'yo'],
  ['ra', 'ri', 'ru', 're', 'ro'],
  ['wa', '', '', '', 'wo'],
  ['nn', '', '', '', ''],
]

export const KANA_VOICED: string[][] = [
  ['ga', 'gi', 'gu', 'ge', 'go'],
  ['za', 'ji', 'zu', 'ze', 'zo'],
  ['da', 'di', 'du', 'de', 'do'],
  ['ba', 'bi', 'bu', 'be', 'bo'],
  ['pa', 'pi', 'pu', 'pe', 'po'],
]

export const KANA_COMBO: string[][] = [
  ['kya', 'kyu', 'kyo'], ['sha', 'shu', 'sho'], ['cha', 'chu', 'cho'], ['nya', 'nyu', 'nyo'],
  ['hya', 'hyu', 'hyo'], ['mya', 'myu', 'myo'], ['rya', 'ryu', 'ryo'], ['gya', 'gyu', 'gyo'],
  ['ja', 'ju', 'jo'], ['bya', 'byu', 'byo'], ['pya', 'pyu', 'pyo'],
]

// ---------- 3. Aizuchi ----------

export type Phrase = { jp: string; reading?: string; en: string; note: string; level: Level }

export const AIZUCHI: Phrase[] = [
  { jp: 'はい', en: 'Yes / I\'m listening', note: 'Not always "I agree": often just "go on, I hear you".', level: 'polite' },
  { jp: 'ええ', en: 'Yes (soft)', note: 'Softer, slightly formal "yes".', level: 'polite' },
  { jp: 'うん', en: 'Yeah / uh-huh', note: 'Casual version of はい. Repeat it (うんうん) to say "keep going".', level: 'plain' },
  { jp: 'そうですね', en: "That's right / Let me see", note: 'Agreeing politely; also a filler while you think.', level: 'polite' },
  { jp: 'そうなんですか', en: 'Oh, is that so?', note: 'Shows interest in new information.', level: 'polite' },
  { jp: 'そうなんだ', en: 'Oh, really? / I see', note: 'Casual version of そうなんですか.', level: 'plain' },
  { jp: 'へえ', en: 'Wow / Huh!', note: 'Mild surprise or interest. Stretch it (へえー) for more feeling.', level: 'plain' },
  { jp: 'なるほど', en: 'I see / That makes sense', note: 'Can sound like you are judging the speaker; with a boss say そうなんですね instead.', level: 'plain' },
  { jp: '本当ですか', reading: 'ほんとうですか', en: 'Really?', note: 'Polite surprise.', level: 'polite' },
  { jp: 'ほんと？', en: 'Really?', note: 'Casual surprise.', level: 'plain' },
  { jp: 'たしかに', en: 'True / Fair point', note: 'Agreeing with someone\'s reasoning.', level: 'plain' },
  { jp: 'ですよね', en: 'I know, right?', note: 'Polite strong agreement.', level: 'polite' },
  { jp: 'だよね', en: 'Right?!', note: 'Casual strong agreement.', level: 'plain' },
  { jp: 'えー', en: 'What?! / No way', note: 'Surprise or disbelief; tone changes the meaning.', level: 'plain' },
  { jp: 'さすが', en: 'As expected (of you)!', note: 'Praise: "you\'re so good at this".', level: 'plain' },
  { jp: 'マジで？', en: 'Seriously?', note: 'Slang; only with friends.', level: 'rough' },
]

// ---------- 5. Keigo ----------

export type KeigoVerb = { plain: string; plainR: string; en: string; respect: string; respectR: string; humble: string; humbleR: string }

export const KEIGO: KeigoVerb[] = [
  { plain: 'する', plainR: 'する', en: 'do', respect: 'なさる', respectR: 'なさる', humble: 'いたす', humbleR: 'いたす' },
  { plain: '行く', plainR: 'いく', en: 'go', respect: 'いらっしゃる', respectR: 'いらっしゃる', humble: '参る', humbleR: 'まいる' },
  { plain: '来る', plainR: 'くる', en: 'come', respect: 'いらっしゃる', respectR: 'いらっしゃる', humble: '参る', humbleR: 'まいる' },
  { plain: 'いる', plainR: 'いる', en: 'be (somewhere)', respect: 'いらっしゃる', respectR: 'いらっしゃる', humble: 'おる', humbleR: 'おる' },
  { plain: '言う', plainR: 'いう', en: 'say', respect: 'おっしゃる', respectR: 'おっしゃる', humble: '申す', humbleR: 'もうす' },
  { plain: '見る', plainR: 'みる', en: 'see', respect: 'ご覧になる', respectR: 'ごらんになる', humble: '拝見する', humbleR: 'はいけんする' },
  { plain: '食べる', plainR: 'たべる', en: 'eat', respect: '召し上がる', respectR: 'めしあがる', humble: 'いただく', humbleR: 'いただく' },
  { plain: '知っている', plainR: 'しっている', en: 'know', respect: 'ご存じだ', respectR: 'ごぞんじだ', humble: '存じている', humbleR: 'ぞんじている' },
  { plain: '聞く', plainR: 'きく', en: 'ask / hear', respect: 'お聞きになる', respectR: 'おききになる', humble: '伺う', humbleR: 'うかがう' },
  { plain: '会う', plainR: 'あう', en: 'meet', respect: 'お会いになる', respectR: 'おあいになる', humble: 'お目にかかる', humbleR: 'おめにかかる' },
  { plain: 'もらう', plainR: 'もらう', en: 'receive', respect: '—', respectR: '', humble: 'いただく', humbleR: 'いただく' },
  { plain: 'あげる', plainR: 'あげる', en: 'give', respect: '—', respectR: '', humble: '差し上げる', humbleR: 'さしあげる' },
  { plain: 'くれる', plainR: 'くれる', en: 'give (to me)', respect: 'くださる', respectR: 'くださる', humble: '—', humbleR: '' },
]

// ---------- 8. Chunks (set phrases) ----------

export type Chunk = Phrase & { group: string }

export const CHUNKS: Chunk[] = [
  { group: 'Greetings', jp: 'おはようございます', en: 'Good morning', note: 'To anyone; おはよう with friends and family.', level: 'polite' },
  { group: 'Greetings', jp: 'こんにちは', en: 'Hello (daytime)', note: 'Not used with family or your own coworkers.', level: 'polite' },
  { group: 'Greetings', jp: 'こんばんは', en: 'Good evening', note: 'From about sunset.', level: 'polite' },
  { group: 'Greetings', jp: 'お久しぶりです', reading: 'おひさしぶりです', en: 'Long time no see', note: '久しぶり！ with friends.', level: 'polite' },
  { group: 'Greetings', jp: '気をつけて', reading: 'きをつけて', en: 'Take care (on your way)', note: 'When someone is leaving.', level: 'plain' },
  { group: 'Work', jp: 'お疲れ様です', reading: 'おつかれさまです', en: 'Thanks for your hard work', note: 'The all-purpose hello and goodbye between coworkers.', level: 'polite' },
  { group: 'Work', jp: 'よろしくお願いします', reading: 'よろしくおねがいします', en: "Please treat me well / I'm counting on you", note: 'After introducing yourself, or when asking for something.', level: 'polite' },
  { group: 'Work', jp: 'お先に失礼します', reading: 'おさきにしつれいします', en: 'Excuse me for leaving first', note: 'Leaving work while others are still there.', level: 'polite' },
  { group: 'Work', jp: '失礼します', reading: 'しつれいします', en: 'Excuse me (coming in / going out)', note: "Entering or leaving a room or someone's office.", level: 'polite' },
  { group: 'Home', jp: '行ってきます', reading: 'いってきます', en: "I'm off (and I'll be back)", note: 'Leaving home. The reply is 行ってらっしゃい.', level: 'plain' },
  { group: 'Home', jp: '行ってらっしゃい', reading: 'いってらっしゃい', en: 'See you / Have a good day', note: 'Said to the person leaving.', level: 'plain' },
  { group: 'Home', jp: 'ただいま', en: "I'm home", note: 'Coming home. The reply is おかえり(なさい).', level: 'plain' },
  { group: 'Home', jp: 'おかえりなさい', en: 'Welcome back', note: 'おかえり is the casual form.', level: 'polite' },
  { group: 'Home', jp: 'お邪魔します', reading: 'おじゃまします', en: 'Sorry to intrude', note: "Entering someone else's home.", level: 'polite' },
  { group: 'Eating', jp: 'いただきます', en: '(before eating)', note: 'Said before every meal; literally "I humbly receive".', level: 'polite' },
  { group: 'Eating', jp: 'ごちそうさまでした', en: 'Thank you for the meal', note: 'After eating; also to whoever cooked or paid.', level: 'polite' },
  { group: 'Eating', jp: 'お会計お願いします', reading: 'おかいけいおねがいします', en: 'The bill, please', note: 'At a restaurant.', level: 'polite' },
  { group: 'Shopping', jp: 'これください', en: 'This one, please', note: 'Point and say it.', level: 'polite' },
  { group: 'Shopping', jp: 'いくらですか', en: 'How much is it?', note: 'いくら？ with friends.', level: 'polite' },
  { group: 'Shopping', jp: '袋はいりません', reading: 'ふくろはいりません', en: "I don't need a bag", note: 'At the register.', level: 'polite' },
  { group: 'Everyday', jp: '大丈夫です', reading: 'だいじょうぶです', en: "I'm OK / No thank you", note: 'Also a polite "no" when offered something.', level: 'polite' },
  { group: 'Everyday', jp: 'ちょっと待ってください', reading: 'ちょっとまってください', en: 'Please wait a moment', note: 'ちょっと待って with friends.', level: 'polite' },
  { group: 'Everyday', jp: 'どうぞ', en: 'Please / Go ahead / Here you are', note: 'Offering something or letting someone go first.', level: 'polite' },
  { group: 'Everyday', jp: 'いえいえ', en: 'No no, not at all', note: 'The natural reply to thanks; どういたしまして sounds stiff.', level: 'plain' },
  { group: 'Everyday', jp: 'お大事に', reading: 'おだいじに', en: 'Take care of yourself', note: 'To someone who is sick.', level: 'polite' },
]

// ---------- 9. Questions ----------

export type QWord = { jp: string; reading: string; en: string; polite?: string; example: string; exampleEn: string }

export const QWORDS: QWord[] = [
  { jp: '何', reading: 'なに / なん', en: 'what', example: 'これは何ですか。', exampleEn: 'What is this?' },
  { jp: '誰', reading: 'だれ', en: 'who', polite: 'どなた', example: 'あの人は誰ですか。', exampleEn: 'Who is that person?' },
  { jp: 'いつ', reading: 'いつ', en: 'when', example: 'いつ来ますか。', exampleEn: 'When will you come?' },
  { jp: 'どこ', reading: 'どこ', en: 'where', polite: 'どちら', example: 'トイレはどこですか。', exampleEn: 'Where is the toilet?' },
  { jp: 'どれ', reading: 'どれ', en: 'which one (of 3+)', example: 'どれがいいですか。', exampleEn: 'Which one is good?' },
  { jp: 'どっち', reading: 'どっち', en: 'which (of two)', polite: 'どちら', example: 'どっちが好き？', exampleEn: 'Which do you like?' },
  { jp: 'どの', reading: 'どの', en: 'which + noun', example: 'どの電車ですか。', exampleEn: 'Which train is it?' },
  { jp: 'どう', reading: 'どう', en: 'how', polite: 'いかが', example: '日本はどうですか。', exampleEn: 'How is Japan?' },
  { jp: 'なんで', reading: 'なんで', en: 'why (casual)', polite: 'どうして / なぜ', example: 'なんで笑ってるの？', exampleEn: 'Why are you laughing?' },
  { jp: 'いくら', reading: 'いくら', en: 'how much (price)', example: 'これはいくらですか。', exampleEn: 'How much is this?' },
  { jp: 'いくつ', reading: 'いくつ', en: 'how many / how old', example: 'りんごはいくつありますか。', exampleEn: 'How many apples are there?' },
  { jp: '何時', reading: 'なんじ', en: 'what time', example: '今何時ですか。', exampleEn: 'What time is it now?' },
]

/** One question, from most polite to slang. */
export const ASK_WAYS: Phrase[] = [
  { jp: 'どちらにお住まいですか。', reading: 'どちらに おすまいですか。', en: 'Where do you live?', note: 'Very polite: honorific お住まい + どちら.', level: 'respect' },
  { jp: 'どこに住んでいますか。', reading: 'どこに すんでいますか。', en: 'Where do you live?', note: 'Standard polite: ます + か.', level: 'polite' },
  { jp: 'どこに住んでるの？', reading: 'どこに すんでるの？', en: 'Where do you live?', note: 'Casual: の？ asks softly, rising voice.', level: 'plain' },
  { jp: 'どこ住み？', reading: 'どこずみ？', en: 'Where you live?', note: 'Slang among young people.', level: 'rough' },
]

/** Kana for a chart cell; 'nn' is written alone so it doesn't become んん. */
export function kanaOf(romaji: string, katakana: boolean): string {
  if (romaji === 'nn') return katakana ? 'ン' : 'ん'
  return katakana ? toKatakana(romaji) : toHiragana(romaji)
}
