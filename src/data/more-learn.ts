// Data for the "Go further" Learn topics: time & dates, katakana for foreign sounds,
// pitch accent, social rules and typing Japanese.
import type { Ex } from './grammar'

// ---------- Time & dates ----------

/** Readings of 1日–31日. irregular = a special reading to learn by heart. */
export const DAYS: { n: number; r: string; irregular?: boolean; note?: string }[] = [
  { n: 1, r: 'ついたち', irregular: true }, { n: 2, r: 'ふつか', irregular: true }, { n: 3, r: 'みっか', irregular: true },
  { n: 4, r: 'よっか', irregular: true }, { n: 5, r: 'いつか', irregular: true }, { n: 6, r: 'むいか', irregular: true },
  { n: 7, r: 'なのか', irregular: true }, { n: 8, r: 'ようか', irregular: true }, { n: 9, r: 'ここのか', irregular: true },
  { n: 10, r: 'とおか', irregular: true }, { n: 11, r: 'じゅういちにち' }, { n: 12, r: 'じゅうににち' },
  { n: 13, r: 'じゅうさんにち' }, { n: 14, r: 'じゅうよっか', irregular: true }, { n: 15, r: 'じゅうごにち' },
  { n: 16, r: 'じゅうろくにち' }, { n: 17, r: 'じゅうしちにち', note: 'しち, not なな' }, { n: 18, r: 'じゅうはちにち' },
  { n: 19, r: 'じゅうくにち', note: 'く, not きゅう' }, { n: 20, r: 'はつか', irregular: true }, { n: 21, r: 'にじゅういちにち' },
  { n: 22, r: 'にじゅうににち' }, { n: 23, r: 'にじゅうさんにち' }, { n: 24, r: 'にじゅうよっか', irregular: true },
  { n: 25, r: 'にじゅうごにち' }, { n: 26, r: 'にじゅうろくにち' }, { n: 27, r: 'にじゅうしちにち', note: 'しち' },
  { n: 28, r: 'にじゅうはちにち' }, { n: 29, r: 'にじゅうくにち', note: 'く' }, { n: 30, r: 'さんじゅうにち' },
  { n: 31, r: 'さんじゅういちにち' },
]

export const MONTHS: { r: string; irregular?: boolean }[] = [
  { r: 'いちがつ' }, { r: 'にがつ' }, { r: 'さんがつ' }, { r: 'しがつ', irregular: true }, { r: 'ごがつ' }, { r: 'ろくがつ' },
  { r: 'しちがつ', irregular: true }, { r: 'はちがつ' }, { r: 'くがつ', irregular: true }, { r: 'じゅうがつ' }, { r: 'じゅういちがつ' }, { r: 'じゅうにがつ' },
]

/** Sunday first, matching Date.getDay(). */
export const WEEKDAYS: { jp: string; r: string; en: string; kanji: string; meaning: string }[] = [
  { jp: '日曜日', r: 'にちようび', en: 'Sunday', kanji: '日', meaning: 'sun' },
  { jp: '月曜日', r: 'げつようび', en: 'Monday', kanji: '月', meaning: 'moon' },
  { jp: '火曜日', r: 'かようび', en: 'Tuesday', kanji: '火', meaning: 'fire' },
  { jp: '水曜日', r: 'すいようび', en: 'Wednesday', kanji: '水', meaning: 'water' },
  { jp: '木曜日', r: 'もくようび', en: 'Thursday', kanji: '木', meaning: 'tree / wood' },
  { jp: '金曜日', r: 'きんようび', en: 'Friday', kanji: '金', meaning: 'gold / metal' },
  { jp: '土曜日', r: 'どようび', en: 'Saturday', kanji: '土', meaning: 'earth / soil' },
]

export const HOURS: { r: string; irregular?: boolean }[] = [
  { r: 'いちじ' }, { r: 'にじ' }, { r: 'さんじ' }, { r: 'よじ', irregular: true }, { r: 'ごじ' }, { r: 'ろくじ' },
  { r: 'しちじ', irregular: true }, { r: 'はちじ' }, { r: 'くじ', irregular: true }, { r: 'じゅうじ' }, { r: 'じゅういちじ' }, { r: 'じゅうにじ' },
]

/** 分 is ふん after some numbers and ぷん after others. */
export const MINUTES: { n: number; jp: string; r: string; alt?: string; p: boolean }[] = [
  { n: 1, jp: '一分', r: 'いっぷん', p: true },
  { n: 2, jp: '二分', r: 'にふん', p: false },
  { n: 3, jp: '三分', r: 'さんぷん', p: true },
  { n: 4, jp: '四分', r: 'よんぷん', p: true },
  { n: 5, jp: '五分', r: 'ごふん', p: false },
  { n: 6, jp: '六分', r: 'ろっぷん', p: true },
  { n: 7, jp: '七分', r: 'ななふん', p: false },
  { n: 8, jp: '八分', r: 'はっぷん', alt: 'はちふん', p: true },
  { n: 9, jp: '九分', r: 'きゅうふん', p: false },
  { n: 10, jp: '十分', r: 'じゅっぷん', alt: 'じっぷん', p: true },
  { n: 15, jp: '十五分', r: 'じゅうごふん', p: false },
  { n: 20, jp: '二十分', r: 'にじゅっぷん', alt: 'にじっぷん', p: true },
  { n: 30, jp: '三十分', r: 'さんじゅっぷん', alt: 'さんじっぷん', p: true },
  { n: 45, jp: '四十五分', r: 'よんじゅうごふん', p: false },
]

export const TIME_EXAMPLES: Ex[] = [
  { jp: '今、何時ですか。', reading: 'いま、なんじですか。', en: 'What time is it now?' },
  { jp: '午後三時半です。', reading: 'ごご さんじはんです。', en: 'It\'s half past three in the afternoon.' },
  { jp: '朝七時十五分に起きます。', reading: 'あさ しちじ じゅうごふんに おきます。', en: 'I get up at 7:15 in the morning.' },
  { jp: '九時十分前です。', reading: 'くじ じゅっぷん まえです。', en: 'It\'s ten to nine.' },
  { jp: '会議は何日ですか。', reading: 'かいぎは なんにちですか。', en: 'What date is the meeting?' },
]

/** Columns: two before, one before, this, next, two after. */
export const RELATIVE: { row: string; cells: { jp: string; r: string; en: string }[] }[] = [
  {
    row: 'Day', cells: [
      { jp: '一昨日', r: 'おととい', en: 'the day before yesterday' }, { jp: '昨日', r: 'きのう', en: 'yesterday' }, { jp: '今日', r: 'きょう', en: 'today' },
      { jp: '明日', r: 'あした', en: 'tomorrow' }, { jp: '明後日', r: 'あさって', en: 'the day after tomorrow' },
    ],
  },
  {
    row: 'Week', cells: [
      { jp: '先々週', r: 'せんせんしゅう', en: 'the week before last' }, { jp: '先週', r: 'せんしゅう', en: 'last week' }, { jp: '今週', r: 'こんしゅう', en: 'this week' },
      { jp: '来週', r: 'らいしゅう', en: 'next week' }, { jp: '再来週', r: 'さらいしゅう', en: 'the week after next' },
    ],
  },
  {
    row: 'Month', cells: [
      { jp: '先々月', r: 'せんせんげつ', en: 'the month before last' }, { jp: '先月', r: 'せんげつ', en: 'last month' }, { jp: '今月', r: 'こんげつ', en: 'this month' },
      { jp: '来月', r: 'らいげつ', en: 'next month' }, { jp: '再来月', r: 'さらいげつ', en: 'the month after next' },
    ],
  },
  {
    row: 'Year', cells: [
      { jp: '一昨年', r: 'おととし', en: 'the year before last' }, { jp: '去年', r: 'きょねん', en: 'last year' }, { jp: '今年', r: 'ことし', en: 'this year' },
      { jp: '来年', r: 'らいねん', en: 'next year' }, { jp: '再来年', r: 'さらいねん', en: 'the year after next' },
    ],
  },
]

export const AGO: Ex[] = [
  { jp: '三日前', reading: 'みっか まえ', en: 'three days ago' },
  { jp: '二週間後', reading: 'にしゅうかん ご', en: 'two weeks from now / two weeks later' },
  { jp: '一か月前', reading: 'いっかげつ まえ', en: 'a month ago' },
  { jp: '五年後', reading: 'ごねん ご', en: 'five years from now' },
  { jp: '今朝', reading: 'けさ', en: 'this morning' },
  { jp: '今晩', reading: 'こんばん', en: 'this evening / tonight' },
  { jp: '毎日', reading: 'まいにち', en: 'every day' },
]

// ---------- Katakana for foreign sounds ----------
export const EXT_KATA: { k: string; romaji: string; words: { jp: string; en: string }[]; note?: string }[] = [
  { k: 'ティ', romaji: 'ti', words: [{ jp: 'パーティー', en: 'party' }, { jp: 'ティッシュ', en: 'tissue' }] },
  { k: 'ディ', romaji: 'di', words: [{ jp: 'ディズニー', en: 'Disney' }, { jp: 'ディナー', en: 'dinner (at a restaurant)' }] },
  { k: 'トゥ', romaji: 'tu', words: [{ jp: 'タトゥー', en: 'tattoo' }] },
  { k: 'デュ', romaji: 'dyu', words: [{ jp: 'デュエット', en: 'duet' }] },
  { k: 'ファ', romaji: 'fa', words: [{ jp: 'ファン', en: 'fan (of a singer)' }, { jp: 'ファミリー', en: 'family (in names)' }] },
  { k: 'フィ', romaji: 'fi', words: [{ jp: 'フィンランド', en: 'Finland' }] },
  { k: 'フェ', romaji: 'fe', words: [{ jp: 'カフェ', en: 'café' }] },
  { k: 'フォ', romaji: 'fo', words: [{ jp: 'フォーク', en: 'fork' }] },
  { k: 'フュ', romaji: 'fyu', words: [{ jp: 'フュージョン', en: 'fusion' }] },
  { k: 'ウィ', romaji: 'wi', words: [{ jp: 'ハロウィン', en: 'Halloween' }], note: 'Older words use a big イ: ウイスキー (whisky).' },
  { k: 'ウェ', romaji: 'we', words: [{ jp: 'ウェブサイト', en: 'website' }] },
  { k: 'ウォ', romaji: 'wo', words: [{ jp: 'ウォーキング', en: 'walking (as exercise)' }] },
  { k: 'ヴ', romaji: 'vu', words: [{ jp: 'ヴィーガン', en: 'vegan' }], note: 'ヴ is optional: most people write the v-sound with バ ビ ブ ベ ボ (バイオリン, ビーガン) and pronounce it as b.' },
  { k: 'チェ', romaji: 'che', words: [{ jp: 'チェック', en: 'check' }] },
  { k: 'シェ', romaji: 'she', words: [{ jp: 'シェフ', en: 'chef' }] },
  { k: 'ジェ', romaji: 'je', words: [{ jp: 'ジェットコースター', en: 'roller coaster' }] },
  { k: 'ツァ', romaji: 'tsa', words: [{ jp: 'モーツァルト', en: 'Mozart' }] },
]

export const KATA_RULES: { rule: string; detail: string; words: { jp: string; en: string }[] }[] = [
  { rule: 'Add a vowel after lone consonants', detail: 'Japanese syllables end in a vowel (or ン). Usually add ウ; after t and d add オ; after ch and j add イ.', words: [{ jp: 'ベスト', en: 'best' }, { jp: 'テスト', en: 'test' }, { jp: 'マッチ', en: 'match' }, { jp: 'ブリッジ', en: 'bridge' }] },
  { rule: 'ー for long sounds', detail: 'Long vowels and endings like -er, -or, -ar become ー.', words: [{ jp: 'カー', en: 'car' }, { jp: 'コーヒー', en: 'coffee' }, { jp: 'コンピューター', en: 'computer' }] },
  { rule: 'ッ for short, clipped sounds', detail: 'A short vowel before a final hard consonant gets a small ッ.', words: [{ jp: 'ベッド', en: 'bed' }, { jp: 'カップ', en: 'cup' }, { jp: 'バッグ', en: 'bag' }] },
  { rule: 'r and l both become ラ行', detail: 'Japanese has one sound between r and l, so "rice" and "lice" are both ライス.', words: [{ jp: 'ライス', en: 'rice (on menus)' }, { jp: 'ライト', en: 'light / right' }, { jp: 'ホテル', en: 'hotel' }] },
  { rule: 'th becomes サ行 or ザ行', detail: 'Voiceless th → s, voiced th → z.', words: [{ jp: 'サンキュー', en: 'thank you' }, { jp: 'マザー', en: 'mother' }] },
  { rule: '-tion becomes ション', detail: 'A common ending you can learn as one piece.', words: [{ jp: 'ステーション', en: 'station' }, { jp: 'アクション', en: 'action' }] },
]

export const WASEI: { jp: string; looksLike: string; means: string }[] = [
  { jp: 'サラリーマン', looksLike: 'salary man', means: 'office worker on a salary' },
  { jp: 'コンセント', looksLike: 'consent', means: 'power socket / outlet' },
  { jp: 'マンション', looksLike: 'mansion', means: 'apartment / condo in a solid building' },
  { jp: 'ノートパソコン', looksLike: 'note personal computer', means: 'laptop' },
  { jp: 'ペットボトル', looksLike: 'pet bottle', means: 'plastic drinks bottle (PET plastic)' },
  { jp: 'ガソリンスタンド', looksLike: 'gasoline stand', means: 'petrol / gas station' },
  { jp: 'シャーペン', looksLike: 'sharp pen', means: 'mechanical pencil' },
  { jp: 'フライドポテト', looksLike: 'fried potato', means: 'French fries / chips' },
  { jp: 'クーラー', looksLike: 'cooler', means: 'air conditioner' },
  { jp: 'マイペース', looksLike: 'my pace', means: 'doing things at your own pace (easy-going)' },
  { jp: 'スキンシップ', looksLike: 'skinship', means: 'physical closeness: hugs, touching' },
  { jp: 'ジェットコースター', looksLike: 'jet coaster', means: 'roller coaster' },
  { jp: 'アルバイト', looksLike: '(German "Arbeit", work)', means: 'part-time job; shortened to バイト' },
]

// ---------- Pitch accent ----------
export type PitchWord = { kana: string; jp: string; en: string; accent: number }

export const PITCH_TYPES: { key: string; jp: string; r: string; en: string; desc: string; word: PitchWord }[] = [
  { key: 'heiban', jp: '平板', r: 'へいばん', en: 'flat', desc: 'Low first, then high, and stays high on the particle after it.', word: { kana: 'さくら', jp: '桜', en: 'cherry blossom', accent: 0 } },
  { key: 'atamadaka', jp: '頭高', r: 'あたまだか', en: 'head-high', desc: 'High on the first mora, then drops and stays low.', word: { kana: 'てんき', jp: '天気', en: 'weather', accent: 1 } },
  { key: 'nakadaka', jp: '中高', r: 'なかだか', en: 'middle-high', desc: 'Low, rises, then drops inside the word.', word: { kana: 'ひこうき', jp: '飛行機', en: 'aeroplane', accent: 2 } },
  { key: 'odaka', jp: '尾高', r: 'おだか', en: 'tail-high', desc: 'Rises and stays high to the end of the word, then drops on the particle. On its own it sounds like 平板.', word: { kana: 'おとうと', jp: '弟', en: 'younger brother', accent: 4 } },
]

export const PITCH_PAIRS: { kana: string; words: PitchWord[]; note: string }[] = [
  { kana: 'はし', words: [{ kana: 'はし', jp: '箸', en: 'chopsticks', accent: 1 }, { kana: 'はし', jp: '橋', en: 'bridge', accent: 2 }, { kana: 'はし', jp: '端', en: 'edge', accent: 0 }], note: 'Bridge and edge sound the same alone; only the particle after them (はしが) shows the difference.' },
  { kana: 'あめ', words: [{ kana: 'あめ', jp: '雨', en: 'rain', accent: 1 }, { kana: 'あめ', jp: '飴', en: 'candy', accent: 0 }], note: 'The classic pair: rain is high-low, candy is low-high.' },
  { kana: 'かみ', words: [{ kana: 'かみ', jp: '神', en: 'god', accent: 1 }, { kana: 'かみ', jp: '紙', en: 'paper', accent: 2 }, { kana: 'かみ', jp: '髪', en: 'hair', accent: 2 }], note: 'Paper and hair have the same pitch in Tokyo speech; context tells them apart.' },
  { kana: 'はな', words: [{ kana: 'はな', jp: '花', en: 'flower', accent: 2 }, { kana: 'はな', jp: '鼻', en: 'nose', accent: 0 }], note: 'Identical alone; はなが shows it: flower drops on が, nose does not.' },
]

// ---------- Social rules ----------
export const CULTURE_EXAMPLES: Record<'uchi' | 'refuse' | 'sorry' | 'names', Ex[]> = {
  uchi: [
    { jp: '田中は今、席を外しております。', reading: 'たなかは いま、せきを はずしております。', en: 'Tanaka is away from his desk right now.', note: 'Said to a caller from outside the company about your own boss: no さん, humble おります.' },
    { jp: '母は元気です。', reading: 'ははは げんきです。', en: 'My mother is well.', note: 'Your own mother to others is 母; someone else\'s mother is お母さん.' },
  ],
  refuse: [
    { jp: '土曜日はちょっと…。', reading: 'どようびは ちょっと…。', en: 'Saturday is a bit… (= I can\'t make it).', note: 'Trailing off after ちょっと is a clear, polite no.' },
    { jp: '考えておきます。', reading: 'かんがえて おきます。', en: 'I\'ll think about it.', note: 'Often a gentle no, especially from shops or businesses.' },
    { jp: '今回は遠慮しておきます。', reading: 'こんかいは えんりょして おきます。', en: 'I\'ll pass this time.' },
    { jp: '行けたら行くね。', reading: 'いけたら いくね。', en: 'I\'ll go if I can.', note: 'Between friends this usually means "probably not".' },
  ],
  sorry: [
    { jp: 'すみません、ありがとうございます。', reading: 'すみません、ありがとうございます。', en: 'Sorry (for the trouble), thank you.', note: 'すみません is also "thanks" when someone does something for you.' },
    { jp: 'お待たせしました。', reading: 'おまたせしました。', en: 'Sorry to keep you waiting.' },
    { jp: '申し訳ありません。', reading: 'もうしわけ ありません。', en: 'I am very sorry.', note: 'Serious or formal apology.' },
    { jp: '失礼します。', reading: 'しつれいします。', en: 'Excuse me (for intruding / leaving).', note: 'When entering a room, leaving early, or hanging up the phone.' },
  ],
  names: [
    { jp: '山田さん、おはようございます。', reading: 'やまださん、おはようございます。', en: 'Good morning, Yamada-san.' },
    { jp: '田中さんはどう思いますか。', reading: 'たなかさんは どう おもいますか。', en: 'What do you think, Tanaka-san?', note: 'Use the name instead of "you" (あなた).' },
  ],
}

export const PRONOUNS: { jp: string; r: string; who: string }[] = [
  { jp: '私', r: 'わたし', who: 'Everyone, polite. The safe choice for learners.' },
  { jp: '私', r: 'わたくし', who: 'Very formal: speeches, business, apologies.' },
  { jp: '僕', r: 'ぼく', who: 'Boys and men; friendly, soft. Fine in casual work talk.' },
  { jp: '俺', r: 'おれ', who: 'Men among friends; sounds rough in polite settings.' },
  { jp: 'あたし', r: 'あたし', who: 'Women and girls, casual.' },
]

export const ENDINGS: { jp: string; who: string; ex: Ex }[] = [
  { jp: 'わ', who: 'Soft, traditionally feminine in Tokyo speech (rising tone); now sounds a bit old-fashioned or "drama". In Kansai, men use わ too.', ex: { jp: 'すてきだわ。', reading: 'すてきだわ。', en: 'How lovely.' } },
  { jp: 'ぜ', who: 'Rough, masculine, "come on!". Mostly men among friends, or in anime.', ex: { jp: '行こうぜ。', reading: 'いこうぜ。', en: 'Let\'s go!' } },
  { jp: 'ぞ', who: 'Strong, masculine emphasis. Can sound bossy.', ex: { jp: '始めるぞ。', reading: 'はじめるぞ。', en: 'We\'re starting!' } },
  { jp: 'よ / ね', who: 'Neutral; everyone uses them. よ = "I\'m telling you", ね = "right?"', ex: { jp: 'おいしいね。', reading: 'おいしいね。', en: 'It\'s tasty, isn\'t it?' } },
]

export const SUFFIXES: { jp: string; r: string; use: string }[] = [
  { jp: 'さん', r: 'さん', use: 'The default for anyone: classmates, coworkers, neighbours, shop staff.' },
  { jp: 'くん', r: 'くん', use: 'Boys, younger men; also bosses to junior staff.' },
  { jp: 'ちゃん', r: 'ちゃん', use: 'Children, close friends (mostly girls), family, pets. Cute and familiar.' },
  { jp: '様', r: 'さま', use: 'Customers, letters and email (田中様). Very polite.' },
  { jp: '先生', r: 'せんせい', use: 'Teachers, doctors, lawyers, authors, politicians.' },
]

export const KANSAI: { std: string; stdR: string; kansai: string; kansaiR: string; en: string; note?: string }[] = [
  { std: 'ありがとう', stdR: 'ありがとう', kansai: 'おおきに', kansaiR: 'おおきに', en: 'thank you', note: 'Now mostly heard from older people and in shops in Kyoto and Osaka.' },
  { std: 'だめ', stdR: 'だめ', kansai: 'あかん', kansaiR: 'あかん', en: 'no good / not allowed' },
  { std: 'そうだ', stdR: 'そうだ', kansai: 'そうや', kansaiR: 'そうや', en: 'that\'s right', note: 'The copula だ becomes や.' },
  { std: '本当', stdR: 'ほんとう', kansai: 'ほんま', kansaiR: 'ほんま', en: 'really / true' },
  { std: 'いくら', stdR: 'いくら', kansai: 'なんぼ', kansaiR: 'なんぼ', en: 'how much' },
  { std: '分からない', stdR: 'わからない', kansai: '分からへん', kansaiR: 'わからへん', en: 'I don\'t know', note: 'ない becomes へん (or ひん).' },
  { std: 'とても', stdR: 'とても', kansai: 'めっちゃ', kansaiR: 'めっちゃ', en: 'very', note: 'Started in Kansai; young people everywhere now say it.' },
]

// ---------- Typing ----------
export const KEYBOARDS: { device: string; steps: string[]; switch: string }[] = [
  {
    device: 'iPhone / iPad',
    steps: ['Settings → General → Keyboard → Keyboards', 'Add New Keyboard… → Japanese', 'Pick "Romaji" (type on QWERTY) and/or "Kana" (flick input)'],
    switch: 'Tap the 🌐 globe key to change keyboard.',
  },
  {
    device: 'Android (Gboard)',
    steps: ['Open Gboard settings (Settings → System → Keyboard, or the ⚙ on the keyboard)', 'Languages → Add keyboard → 日本語 (Japanese)', 'Choose "QWERTY" for romaji input or "12-key" for flick input'],
    switch: 'Tap the 🌐 globe key, or long-press the space bar.',
  },
  {
    device: 'Windows (Microsoft IME)',
    steps: ['Settings → Time & language → Language & region', 'Add a language → 日本語 (Japanese) → Next → Install', 'The Microsoft IME is added with it'],
    switch: 'Win + Space changes language. Inside Japanese, Alt + ` (or the 半角/全角 key) switches between A (English letters) and あ (kana).',
  },
  {
    device: 'Mac',
    steps: ['System Settings → Keyboard → Text Input → Edit…', 'Click + → Japanese → choose "Romaji"', 'Keep Hiragana and Katakana ticked'],
    switch: 'Ctrl + Space (or the 🌐 fn key) switches input source.',
  },
]

export const ROMAJI_RULES: { type: string; get: string; note: string }[] = [
  { type: 'nn  or  n\'', get: 'ん', note: 'Type nn when the next letter is a vowel or y: konnya → こんや, kon\'ya → こんや. Many keyboards need konnnichiha for こんにちは.' },
  { type: 'double consonant', get: 'っ', note: 'kitte → きって, zasshi → ざっし.' },
  { type: 'xtsu / ltsu', get: 'っ', note: 'A small っ on its own (e.g. at the end: あっ).' },
  { type: 'x or l + kana', get: 'small kana', note: 'xa → ぁ, lyu → ゅ, xo → ぉ.' },
  { type: '-', get: 'ー', note: 'Long vowel in katakana words: ko-hi- → コーヒー.' },
  { type: 'wo', get: 'を', note: 'The object particle を (pronounced o).' },
  { type: 'ha / he', get: 'は / へ', note: 'Type the particles as they are written, not as they sound: watashi ha → わたしは.' },
  { type: 'du / di', get: 'づ / ぢ', note: 'Rare spellings: tsuduku → つづく, hanadi → はなぢ.' },
  { type: 'space', get: 'convert', note: 'Press space to turn kana into kanji. Press again to see other choices; Enter to confirm.' },
  { type: 'F7', get: 'katakana', note: 'On Windows and Mac, F7 turns what you typed into katakana before you confirm.' },
]
