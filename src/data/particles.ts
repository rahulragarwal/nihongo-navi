export type Mark = { mark: string; romaji: string; role: string; example: string; exampleEn: string }

/** Particles: small words that show each word's job in a sentence, like English prepositions. */
export const PARTICLES: Mark[] = [
  { mark: 'は', romaji: 'wa', role: 'Topic: "as for…"', example: '私は学生です。', exampleEn: 'I am a student.' },
  { mark: 'が', romaji: 'ga', role: 'Subject, or new information', example: '猫がいる。', exampleEn: 'There is a cat.' },
  { mark: 'を', romaji: 'o', role: 'Object of the action', example: 'パンを食べる。', exampleEn: 'I eat bread.' },
  { mark: 'に', romaji: 'ni', role: 'Target, time, or "to/at"', example: '七時に起きる。', exampleEn: 'I get up at seven.' },
  { mark: 'で', romaji: 'de', role: 'Where an action happens, or "by means of"', example: '駅で会う。', exampleEn: 'We meet at the station.' },
  { mark: 'へ', romaji: 'e', role: 'Direction: "toward"', example: '日本へ行く。', exampleEn: 'I go to Japan.' },
  { mark: 'と', romaji: 'to', role: '"and" (between nouns) or "with"', example: '友達と話す。', exampleEn: 'I talk with a friend.' },
  { mark: 'も', romaji: 'mo', role: '"also / too"', example: '私も行く。', exampleEn: 'I will go too.' },
  { mark: 'の', romaji: 'no', role: "Possession: like English 's", example: '母の本', exampleEn: "mother's book" },
  { mark: 'から', romaji: 'kara', role: '"from", or "because"', example: '東京から来た。', exampleEn: 'I came from Tokyo.' },
  { mark: 'まで', romaji: 'made', role: '"until / up to"', example: '五時まで働く。', exampleEn: 'I work until five.' },
  { mark: 'より', romaji: 'yori', role: '"than" (comparison)', example: '犬より猫が好き。', exampleEn: 'I like cats more than dogs.' },
  { mark: 'か', romaji: 'ka', role: 'Question mark (spoken)', example: '元気ですか。', exampleEn: 'How are you?' },
  { mark: 'よ', romaji: 'yo', role: 'Ending: "I\'m telling you"', example: 'おいしいよ。', exampleEn: "It's tasty, you know." },
  { mark: 'ね', romaji: 'ne', role: 'Ending: "right?" (asks agreement)', example: '暑いね。', exampleEn: "It's hot, isn't it?" },
]

/** Punctuation and writing marks, compared with English. */
export const MARKS: Mark[] = [
  { mark: '。', romaji: 'maru', role: 'Full stop, like "."', example: '行きます。', exampleEn: 'I will go.' },
  { mark: '、', romaji: 'ten', role: 'Comma, like ","', example: 'はい、そうです。', exampleEn: "Yes, that's right." },
  { mark: '「」', romaji: 'kagi-kakko', role: 'Quotation marks, like " "', example: '「おはよう」と言った。', exampleEn: 'I said "good morning."' },
  { mark: '『』', romaji: 'nijū kagi', role: 'Titles, or a quote inside a quote', example: '『千と千尋』', exampleEn: 'a film title' },
  { mark: '・', romaji: 'nakaguro', role: 'Separates words, e.g. foreign names', example: 'ジョン・スミス', exampleEn: 'John Smith' },
  { mark: 'ー', romaji: 'chōon', role: 'Long vowel in katakana', example: 'コーヒー', exampleEn: 'coffee' },
  { mark: '〜', romaji: 'nami', role: 'Range "from–to", or a playful drawn-out sound', example: '三〜五人', exampleEn: 'three to five people' },
  { mark: '？！', romaji: '', role: 'Same as English; common in casual writing', example: '本当？！', exampleEn: 'Really?!' },
]
