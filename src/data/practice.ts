// Exercise content for the Practice page. All hand-written.
import { toHiragana, toRomaji } from 'wanakana'
import { SAMPLES, type Level, type Sentence } from './samples'
import { sentenceText, waysFor } from './ways'

// =====================================================================
// Particle quiz
// =====================================================================
export type ParticleItem = {
  before: string
  after: string
  answer: string
  /** Other answers that are also correct (shown as "also fine"). */
  accept?: string[]
  choices: string[]
  /** Whole sentence in hiragana, with the answer filled in. */
  reading: string
  en: string
  why: string
  /** The most tempting wrong choice and why it is wrong. */
  trap?: [string, string]
}

export const PARTICLE_ITEMS: ParticleItem[] = [
  { before: '私', after: '学生です。', answer: 'は', choices: ['は', 'が', 'を'], reading: 'わたしは がくせいです。', en: 'I am a student.', why: 'は marks the topic: "As for me, (I am) a student."', trap: ['が', 'が would answer "who is the student?": "*I* am the student (not someone else)."'] },
  { before: '誰', after: '来ましたか。', answer: 'が', choices: ['は', 'が', 'を'], reading: 'だれが きましたか。', en: 'Who came?', why: 'Question words like 誰 and 何 as the subject always take が.', trap: ['は', '誰は is not possible: you can\'t make an unknown person the topic.'] },
  { before: 'パン', after: '食べます。', answer: 'を', choices: ['を', 'が', 'で'], reading: 'パンを たべます。', en: 'I eat bread.', why: 'を marks the object: the thing the action is done to.', trap: ['で', 'で marks the place or the means, not what you eat.'] },
  { before: '図書館', after: '勉強します。', answer: 'で', choices: ['で', 'に', 'を'], reading: 'としょかんで べんきょうします。', en: 'I study at the library.', why: 'で marks the place where an action happens.', trap: ['に', 'に is for where something exists (いる/ある) or where you go, not where you do something.'] },
  { before: '部屋', after: '猫がいます。', answer: 'に', choices: ['に', 'で', 'を'], reading: 'へやに ねこが います。', en: 'There is a cat in the room.', why: 'いる and ある (to exist) take に for the location.', trap: ['で', 'で is for actions. Being somewhere isn\'t an action, so it takes に.'] },
  { before: '毎朝七時', after: '起きます。', answer: 'に', choices: ['に', 'で', 'は'], reading: 'まいあさ しちじに おきます。', en: 'I get up at seven every morning.', why: 'に marks a specific clock time or date. (Relative words like 毎朝 or 明日 take no に.)', trap: ['で', 'で doesn\'t mark points in time.'] },
  { before: '母', after: 'の手紙を書きました。', answer: 'へ', choices: ['へ', 'に', 'で'], reading: 'ははへの てがみを かきました。', en: 'I wrote a letter to my mother.', why: 'Only へ can be followed by の to describe a noun: 母への手紙 = "a letter to Mum".', trap: ['に', 'にの does not exist. に works with a verb (母に書く) but not before の.'] },
  { before: '学校', after: '行きます。', answer: 'に', accept: ['へ'], choices: ['に', 'へ', 'を'], reading: 'がっこうに いきます。', en: 'I go to school.', why: 'For a destination, に and へ are both correct. に points at the goal; へ stresses the direction.', trap: ['を', '学校を行く is wrong. を with movement verbs marks the space you move through, not where you\'re going.'] },
  { before: '公園', after: '散歩します。', answer: 'を', choices: ['を', 'に', 'へ'], reading: 'こうえんを さんぽします。', en: 'I take a walk in the park.', why: 'With movement verbs (散歩する, 歩く, 走る, 渡る) を marks the area you move through. (公園で散歩する is also heard.)', trap: ['に', 'に would mean going *to* the park, not walking around in it.'] },
  { before: '橋', after: '渡ります。', answer: 'を', choices: ['を', 'に', 'で'], reading: 'はしを わたります。', en: 'I cross the bridge.', why: 'を marks the space you cross or move along.', trap: ['に', '渡る never takes に for the thing you cross.'] },
  { before: '電車', after: '降ります。', answer: 'を', choices: ['を', 'に', 'で'], reading: 'でんしゃを おります。', en: 'I get off the train.', why: 'を marks the place you leave: 電車を降りる, 家を出る, 大学を卒業する.', trap: ['に', 'に is for getting *on*: 電車に乗る.'] },
  { before: 'バス', after: '乗ります。', answer: 'に', choices: ['に', 'を', 'で'], reading: 'バスに のります。', en: 'I get on the bus.', why: '乗る takes に: you get "into" the vehicle.', trap: ['を', 'English "ride the bus" tempts you to use を, but 乗る always takes に.'] },
  { before: 'バス', after: '学校に行きます。', answer: 'で', choices: ['で', 'に', 'を'], reading: 'バスで がっこうに いきます。', en: 'I go to school by bus.', why: 'で marks the means: by bus, with chopsticks, in Japanese.', trap: ['に', 'バスに would mean "onto the bus", which doesn\'t fit with 学校に行きます.'] },
  { before: '箸', after: '食べます。', answer: 'で', choices: ['で', 'を', 'に'], reading: 'はしで たべます。', en: 'I eat with chopsticks.', why: 'で marks the tool.', trap: ['を', '箸を食べます would mean you eat the chopsticks!'] },
  { before: '友達', after: '映画を見ました。', answer: 'と', choices: ['と', 'に', 'で'], reading: 'ともだちと えいがを みました。', en: 'I watched a movie with a friend.', why: 'と = "with (someone)".', trap: ['に', '友達に would mean "to/for my friend".'] },
  { before: '私', after: '行きます。', answer: 'も', choices: ['も', 'は', 'を'], reading: 'わたしも いきます。', en: 'I\'m going too.', why: 'も = "also". It replaces は or が.', trap: ['は', '私は行きます is grammatical but means just "I\'m going", without "too".'] },
  { before: 'これは私', after: '本です。', answer: 'の', choices: ['の', 'は', 'が'], reading: 'これは わたしの ほんです。', en: 'This is my book.', why: 'の links two nouns: 私の本 = "my book".' },
  { before: '九時', after: '五時まで働きます。', answer: 'から', choices: ['から', 'まで', 'に'], reading: 'くじから ごじまで はたらきます。', en: 'I work from nine to five.', why: 'から = "from", まで = "until". They often come as a pair.' },
  { before: '駅', after: '歩きました。', answer: 'まで', choices: ['まで', 'を', 'で'], reading: 'えきまで あるきました。', en: 'I walked to the station.', why: 'まで = "as far as / up to": the end point of the walk.', trap: ['を', '駅を歩きました means you walked around inside the station.'] },
  { before: '東京は大阪', after: '大きいです。', answer: 'より', choices: ['より', 'から', 'まで'], reading: 'とうきょうは おおさかより おおきいです。', en: 'Tokyo is bigger than Osaka.', why: 'より = "than" in comparisons.' },
  { before: 'コーヒー', after: '紅茶と、どちらがいいですか。', answer: 'と', choices: ['と', 'か', 'も'], reading: 'コーヒーと こうちゃと、どちらが いいですか。', en: 'Which would you like, coffee or tea?', why: 'In "A と B と、どちら…" questions, と lists the two options.', trap: ['か', 'か is "or" in other places (コーヒーか紅茶にします), but not in the どちら pattern.'] },
  { before: '日本人です', after: '。', answer: 'か', choices: ['か', 'が', 'を'], reading: 'にほんじんですか。', en: 'Are you Japanese?', why: 'か at the end turns a polite sentence into a question.' },
  { before: '肉は食べますが、魚', after: '食べません。', answer: 'は', choices: ['は', 'に', 'で'], reading: 'にくは たべますが、さかなは たべません。', en: 'I eat meat, but I don\'t eat fish.', why: 'Contrast: は on both items sets meat against fish. (を is grammatical too, but loses the contrast.)' },
  { before: '猫', after: '好きです。', answer: 'が', choices: ['が', 'を', 'に'], reading: 'ねこが すきです。', en: 'I like cats.', why: '好き is an adjective ("pleasing"), so the thing you like takes が.', trap: ['を', 'English "like X" makes を tempting. You hear it in casual speech, but が is correct.'] },
  { before: '日本語', after: '分かります。', answer: 'が', choices: ['が', 'を', 'で'], reading: 'にほんごが わかります。', en: 'I understand Japanese.', why: '分かる, できる and 好き take が for the thing understood, possible or liked.', trap: ['を', '分かる never takes を.'] },
  { before: 'あ、雨', after: '降ってきた。', answer: 'が', choices: ['が', 'は', 'を'], reading: 'あ、あめが ふってきた。', en: 'Oh, it\'s started to rain.', why: 'Something you just noticed is new information, so it takes が.', trap: ['は', '雨は sounds like you are contrasting rain with something else.'] },
  { before: '私', after: '作ったケーキです。', answer: 'が', choices: ['が', 'は', 'を'], reading: 'わたしが つくった ケーキです。', en: 'It\'s a cake I made.', why: 'Inside a clause that describes a noun (私が作った → ケーキ), the subject takes が, not は.', trap: ['は', 'は can\'t go inside a describing clause.'] },
  { before: '友達', after: 'プレゼントをあげました。', answer: 'に', choices: ['に', 'を', 'で'], reading: 'ともだちに プレゼントを あげました。', en: 'I gave my friend a present.', why: 'に marks the person who receives.', trap: ['を', 'There is already an object (プレゼントを); the receiver takes に.'] },
  { before: '先生', after: '質問しました。', answer: 'に', choices: ['に', 'を', 'で'], reading: 'せんせいに しつもんしました。', en: 'I asked the teacher a question.', why: 'に marks the person the action is directed at.' },
  { before: '毎日、日本語', after: '勉強しています。', answer: 'を', choices: ['を', 'に', 'が'], reading: 'まいにち、にほんごを べんきょうしています。', en: 'I study Japanese every day.', why: 'Japanese is what you study: the object, so を.' },
  { before: '駅の前', after: '待っています。', answer: 'で', choices: ['で', 'に', 'を'], reading: 'えきの まえで まっています。', en: 'I\'m waiting in front of the station.', why: 'Waiting is an action, so its place takes で.', trap: ['に', 'に is for existing somewhere (駅の前にいます = I am in front of the station).'] },
  { before: '机の上', after: '本があります。', answer: 'に', choices: ['に', 'で', 'を'], reading: 'つくえの うえに ほんが あります。', en: 'There is a book on the desk.', why: 'ある (to exist) takes に for the location.', trap: ['で', 'Nothing is being done, so で doesn\'t fit.'] },
  { before: '東京', after: '住んでいます。', answer: 'に', choices: ['に', 'で', 'を'], reading: 'とうきょうに すんでいます。', en: 'I live in Tokyo.', why: '住む is about where you are (like いる), so it takes に.', trap: ['で', 'A very common mistake. Compare 東京で働いています (I work in Tokyo): work is an action, so で.'] },
  { before: '東京', after: '働いています。', answer: 'で', choices: ['で', 'に', 'を'], reading: 'とうきょうで はたらいています。', en: 'I work in Tokyo.', why: 'Working is an action, so the place takes で.', trap: ['に', 'に is for 住む (live) and いる/ある (be), not for actions.'] },
  { before: '七時に家', after: '出ます。', answer: 'を', choices: ['を', 'に', 'で'], reading: 'しちじに いえを でます。', en: 'I leave home at seven.', why: 'を marks the place you leave.', trap: ['に', '家に出る is wrong. (に with 出る means "go out to": 外に出る.)'] },
  { before: '姉', after: '電話しました。', answer: 'に', choices: ['に', 'を', 'で'], reading: 'あねに でんわしました。', en: 'I phoned my older sister.', why: 'に marks the person you phone.', trap: ['を', '電話する doesn\'t take the person as an object.'] },
  { before: '田中さん', after: '話しました。', answer: 'と', choices: ['と', 'を', 'で'], reading: 'たなかさんと はなしました。', en: 'I talked with Tanaka-san.', why: 'と = talking together. (田中さんに話しました is also possible: "I told Tanaka-san", one-way.)', trap: ['を', '田中さんを話す would make Tanaka-san the thing you speak.'] },
  { before: '一人', after: '行きました。', answer: 'で', choices: ['で', 'に', 'と'], reading: 'ひとりで いきました。', en: 'I went alone.', why: 'で after 一人 / みんな / 二人 shows how many people do something.', trap: ['と', '一人と would mean "with one person".'] },
  { before: '何', after: 'ありますか。', answer: 'が', choices: ['が', 'は', 'を'], reading: 'なにが ありますか。', en: 'What is there?', why: 'Question words as the subject take が.', trap: ['は', '何は is not used as a subject.'] },
  { before: '冬休みは十二月二十日', after: '一月七日までです。', answer: 'から', choices: ['から', 'に', 'で'], reading: 'ふゆやすみは じゅうにがつ はつかから いちがつ なのかまでです。', en: 'Winter break is from 20 December to 7 January.', why: 'から … まで = "from … to".' },
  { before: '宿題は明日', after: 'に出してください。', answer: 'まで', choices: ['まで', 'から', 'に'], reading: 'しゅくだいは あしたまでに だしてください。', en: 'Please hand in your homework by tomorrow.', why: 'までに = "by (a deadline)". まで alone = "until".', trap: ['から', '明日から = "from tomorrow".'] },
  { before: '兄は私', after: '三歳年上です。', answer: 'より', choices: ['より', 'から', 'まで'], reading: 'あには わたしより さんさい としうえです。', en: 'My older brother is three years older than me.', why: 'より = "than".' },
  { before: '京都', after: '行ったことがありますか。', answer: 'に', accept: ['へ'], choices: ['に', 'へ', 'で'], reading: 'きょうとに いったことが ありますか。', en: 'Have you ever been to Kyoto?', why: 'Destination: に (or へ).', trap: ['で', '京都で行った is wrong: で is for where an action happens, not where you go.'] },
  { before: '山田さん', after: 'いう人を知っていますか。', answer: 'と', choices: ['と', 'を', 'が'], reading: 'やまださんと いう ひとを しっていますか。', en: 'Do you know someone called Yamada?', why: 'と marks a name or quote before いう: "a person called…".' },
  { before: '父', after: '医者です。', answer: 'は', choices: ['は', 'を', 'に'], reading: 'ちちは いしゃです。', en: 'My father is a doctor.', why: 'は marks the topic you are describing.' },
  { before: '英語', after: '書いてもいいですか。', answer: 'で', choices: ['で', 'に', 'が'], reading: 'えいごで かいても いいですか。', en: 'May I write in English?', why: 'で marks the language you use: 英語で, 日本語で.', trap: ['に', '英語に書く would mean writing *into* English (not natural).'] },
  { before: '鍵', after: 'ありません。', answer: 'が', choices: ['が', 'を', 'で'], reading: 'かぎが ありません。', en: 'I can\'t find the key. / There\'s no key.', why: 'ある / ない take が for the thing that exists (or doesn\'t).', trap: ['を', 'ある never takes を.'] },
  { before: 'このケーキ', after: 'おいしいね。', answer: 'は', choices: ['は', 'を', 'で'], reading: 'この ケーキは おいしいね。', en: 'This cake is tasty, isn\'t it?', why: 'The cake is the topic you comment on. In casual speech は is often dropped entirely.', trap: ['を', 'おいしい is an adjective, not an action, so there is no object.'] },
  { before: '仕事は五時', after: '終わります。', answer: 'に', choices: ['に', 'で', 'を'], reading: 'しごとは ごじに おわります。', en: 'Work finishes at five.', why: 'A clock time takes に.', trap: ['で', 'で does not mark time points.'] },
]

// =====================================================================
// Sentence builder: extra sentences in the Sentence/Seg shape
// =====================================================================
export const BUILDER_SENTENCES: Sentence[] = [
  {
    segs: [
      { id: 'i', jp: '私', reading: 'わたし', en: 'I', role: 'topic' }, { jp: 'は', role: 'particle' },
      { id: 't', jp: '毎晩', reading: 'まいばん', en: 'every evening', role: 'detail', slot: 'time' },
      { id: 'o', jp: '日本語', reading: 'にほんご', en: 'Japanese', role: 'object' }, { jp: 'を', role: 'particle' },
      { id: 'v', jp: '勉強します', reading: 'べんきょうします', en: 'study', role: 'action' }, { jp: '。', role: 'mark' },
    ],
    en: [['I', 'i'], ' ', ['study', 'v'], ' ', ['Japanese', 'o'], ' ', ['every evening', 't'], '.'], scenes: ['school'],
  },
  {
    segs: [
      { id: 's', jp: '母', reading: 'はは', en: 'my mother', role: 'topic' }, { jp: 'は', role: 'particle' },
      { id: 'p', jp: '台所', reading: 'だいどころ', en: 'in the kitchen', role: 'detail', slot: 'place' }, { jp: 'で', role: 'particle' },
      { id: 'o', jp: '料理', reading: 'りょうり', en: 'food / cooking', role: 'object' }, { jp: 'を', role: 'particle' },
      { id: 'v', jp: '作っています', reading: 'つくっています', en: 'is making', role: 'action' }, { jp: '。', role: 'mark' },
    ],
    en: [['My mother', 's'], ' ', ['is cooking', 'v'], ' ', ['in the kitchen', 'p'], '.'], scenes: ['family'],
  },
  {
    segs: [
      { id: 't', jp: '明日', reading: 'あした', en: 'tomorrow', role: 'detail', slot: 'time' }, { jp: '、', role: 'mark' },
      { id: 'w', jp: '友達', reading: 'ともだち', en: 'with a friend', role: 'detail', slot: 'with' }, { jp: 'と', role: 'particle' },
      { id: 'o', jp: '映画', reading: 'えいが', en: 'a movie', role: 'object' }, { jp: 'を', role: 'particle' },
      { id: 'v', jp: '見に', reading: 'みに', en: 'to see', role: 'action' }, { id: 'v', jp: '行きます', reading: 'いきます', en: 'am going', role: 'action' }, { jp: '。', role: 'mark' },
    ],
    en: [['Tomorrow', 't'], ' ', ['I\'m going to see', 'v'], ' ', ['a movie', 'o'], ' ', ['with a friend', 'w'], '.'], scenes: ['friends'],
  },
  {
    segs: [
      { id: 'p', jp: '駅の前', reading: 'えきのまえ', en: 'in front of the station', role: 'detail', slot: 'place' }, { jp: 'で', role: 'particle' },
      { id: 'o', jp: '友達', reading: 'ともだち', en: 'my friend', role: 'object' }, { jp: 'を', role: 'particle' },
      { id: 'v', jp: '待っています', reading: 'まっています', en: 'am waiting for', role: 'action' }, { jp: '。', role: 'mark' },
    ],
    en: [['(I)', 'implied'], ' ', ['am waiting for', 'v'], ' ', ['my friend', 'o'], ' ', ['in front of the station', 'p'], '.'], scenes: ['friends'],
  },
  {
    segs: [
      { id: 't', jp: '先週', reading: 'せんしゅう', en: 'last week', role: 'detail', slot: 'time' }, { jp: '、', role: 'mark' },
      { id: 'p', jp: '京都', reading: 'きょうと', en: 'in Kyoto', role: 'detail', slot: 'place' }, { jp: 'で', role: 'particle' },
      { id: 'o', jp: 'お寺', reading: 'おてら', en: 'temples', role: 'object' }, { jp: 'を', role: 'particle' },
      { id: 'v', jp: '見ました', reading: 'みました', en: 'saw', role: 'action' }, { jp: '。', role: 'mark' },
    ],
    en: [['Last week', 't'], ' ', ['(I)', 'implied'], ' ', ['saw', 'v'], ' ', ['temples', 'o'], ' ', ['in Kyoto', 'p'], '.'], scenes: ['friends', 'office'],
  },
  {
    segs: [
      { id: 'c', jp: '田中さん', reading: 'たなかさん', en: 'Tanaka-san', role: 'other' }, { jp: '、', role: 'mark' },
      { id: 's', jp: 'この本', reading: 'このほん', en: 'this book', role: 'topic' }, { jp: 'は', role: 'particle' },
      { id: 'h', jp: 'とても', en: 'really', role: 'detail', slot: 'how' },
      { id: 'v', jp: '面白いですよ', reading: 'おもしろいですよ', en: 'is interesting', role: 'action' }, { jp: '。', role: 'mark' },
    ],
    en: [['Tanaka-san', 'c'], ', ', ['this book', 's'], ' ', ['is', 'v'], ' ', ['really', 'h'], ' ', ['interesting', 'v'], '.'], scenes: ['office'],
  },
  {
    segs: [
      { id: 'i', jp: '私', reading: 'わたし', en: 'I', role: 'topic' }, { jp: 'は', role: 'particle' },
      { id: 't', jp: '週末', reading: 'しゅうまつ', en: 'at weekends', role: 'detail', slot: 'time' }, { jp: 'に', role: 'particle' },
      { id: 'p', jp: '公園', reading: 'こうえん', en: 'in the park', role: 'detail', slot: 'place' }, { jp: 'を', role: 'particle' },
      { id: 'v', jp: '散歩します', reading: 'さんぽします', en: 'take a walk', role: 'action' }, { jp: '。', role: 'mark' },
    ],
    en: [['At weekends', 't'], ' ', ['I', 'i'], ' ', ['take a walk', 'v'], ' ', ['in the park', 'p'], '.'], scenes: ['friends'],
  },
  {
    segs: [
      { id: 's', jp: '兄', reading: 'あに', en: 'my older brother', role: 'topic' }, { jp: 'は', role: 'particle' },
      { id: 'p', jp: '銀行', reading: 'ぎんこう', en: 'at a bank', role: 'detail', slot: 'place' }, { jp: 'で', role: 'particle' },
      { id: 'v', jp: '働いています', reading: 'はたらいています', en: 'works', role: 'action' }, { jp: '。', role: 'mark' },
    ],
    en: [['My older brother', 's'], ' ', ['works', 'v'], ' ', ['at a bank', 'p'], '.'], scenes: ['family'],
  },
  {
    segs: [
      { id: 't', jp: '毎朝', reading: 'まいあさ', en: 'every morning', role: 'detail', slot: 'time' }, { jp: '、', role: 'mark' },
      { id: 'p', jp: '駅', reading: 'えき', en: 'to the station', role: 'detail', slot: 'place' }, { jp: 'まで', role: 'particle' },
      { id: 'h', jp: 'バス', en: 'by bus', role: 'detail', slot: 'how' }, { jp: 'で', role: 'particle' },
      { id: 'v', jp: '行きます', reading: 'いきます', en: 'go', role: 'action' }, { jp: '。', role: 'mark' },
    ],
    en: [['Every morning', 't'], ' ', ['(I)', 'implied'], ' ', ['go', 'v'], ' ', ['to the station', 'p'], ' ', ['by bus', 'h'], '.'], scenes: ['office'],
  },
  {
    segs: [
      { id: 't', jp: '昨日', reading: 'きのう', en: 'yesterday', role: 'detail', slot: 'time' }, { jp: '、', role: 'mark' },
      { id: 'p', jp: 'デパート', en: 'at the department store', role: 'detail', slot: 'place' }, { jp: 'で', role: 'particle' },
      { id: 'o', jp: '新しい靴', reading: 'あたらしいくつ', en: 'new shoes', role: 'object' }, { jp: 'を', role: 'particle' },
      { id: 'v', jp: '買いました', reading: 'かいました', en: 'bought', role: 'action' }, { jp: '。', role: 'mark' },
    ],
    en: [['Yesterday', 't'], ' ', ['(I)', 'implied'], ' ', ['bought', 'v'], ' ', ['new shoes', 'o'], ' ', ['at the department store', 'p'], '.'], scenes: ['shop'],
  },
  {
    segs: [
      { id: 'x', jp: 'すみません', en: 'excuse me', role: 'other' }, { jp: '、', role: 'mark' },
      { id: 's', jp: 'トイレ', en: 'the toilet', role: 'topic' }, { jp: 'は', role: 'particle' },
      { id: 'w', jp: 'どこ', en: 'where', role: 'detail', slot: 'place' },
      { id: 'v', jp: 'ですか', en: 'is', role: 'action' }, { jp: '。', role: 'mark' },
    ],
    en: [['Excuse me', 'x'], ', ', ['where', 'w'], ' ', ['is', 'v'], ' ', ['the toilet', 's'], '?'], scenes: ['travel'],
  },
  {
    segs: [
      { id: 't', jp: '週末', reading: 'しゅうまつ', en: 'at the weekend', role: 'detail', slot: 'time' }, { jp: 'は', role: 'particle' },
      { id: 'p', jp: '家', reading: 'いえ', en: 'at home', role: 'detail', slot: 'place' }, { jp: 'で', role: 'particle' },
      { id: 'h', jp: 'ゆっくり', en: 'take it easy', role: 'detail', slot: 'how' },
      { id: 'v', jp: '休みます', reading: 'やすみます', en: 'rest', role: 'action' }, { jp: '。', role: 'mark' },
    ],
    en: [['At the weekend', 't'], ' ', ['(I)', 'implied'], ' ', ['rest', 'v'], ' ', ['and take it easy', 'h'], ' ', ['at home', 'p'], '.'], scenes: ['friends'],
  },
  {
    segs: [
      { id: 'i', jp: '私', reading: 'わたし', en: 'I', role: 'topic' }, { jp: 'は', role: 'particle' },
      { id: 't', jp: '来年', reading: 'らいねん', en: 'next year', role: 'detail', slot: 'time' },
      { id: 'p', jp: '日本', reading: 'にほん', en: 'to Japan', role: 'detail', slot: 'place' }, { jp: 'に', role: 'particle' },
      { id: 'v', jp: '行きたいです', reading: 'いきたいです', en: 'want to go', role: 'action' }, { jp: '。', role: 'mark' },
    ],
    en: [['I', 'i'], ' ', ['want to go', 'v'], ' ', ['to Japan', 'p'], ' ', ['next year', 't'], '.'], scenes: ['school'],
  },
  {
    segs: [
      { id: 's', jp: '弟', reading: 'おとうと', en: 'my little brother', role: 'topic' }, { jp: 'は', role: 'particle' },
      { id: 't', jp: '毎日', reading: 'まいにち', en: 'every day', role: 'detail', slot: 'time' },
      { id: 'o', jp: 'ゲーム', en: 'video games', role: 'object' }, { jp: 'を', role: 'particle' },
      { id: 'v', jp: 'しています', en: 'plays', role: 'action' }, { jp: '。', role: 'mark' },
    ],
    en: [['My little brother', 's'], ' ', ['plays', 'v'], ' ', ['video games', 'o'], ' ', ['every day', 't'], '.'], scenes: ['family'],
  },
  {
    segs: [
      { id: 's', jp: '姉', reading: 'あね', en: 'my older sister', role: 'topic' }, { jp: 'は', role: 'particle' },
      { id: 'r', jp: '友達', reading: 'ともだち', en: 'to a friend', role: 'detail', slot: 'with' }, { jp: 'に', role: 'particle' },
      { id: 'o', jp: '手紙', reading: 'てがみ', en: 'a letter', role: 'object' }, { jp: 'を', role: 'particle' },
      { id: 'v', jp: '書きました', reading: 'かきました', en: 'wrote', role: 'action' }, { jp: '。', role: 'mark' },
    ],
    en: [['My older sister', 's'], ' ', ['wrote', 'v'], ' ', ['a letter', 'o'], ' ', ['to a friend', 'r'], '.'], scenes: ['family'],
  },
  {
    segs: [
      { id: 'i', jp: '私', reading: 'わたし', en: 'I', role: 'topic' }, { jp: 'は', role: 'particle' },
      { id: 't', jp: '夜十一時', reading: 'よるじゅういちじ', en: 'at 11 at night', role: 'detail', slot: 'time' }, { jp: 'に', role: 'particle' },
      { id: 'v', jp: '寝ます', reading: 'ねます', en: 'go to bed', role: 'action' }, { jp: '。', role: 'mark' },
    ],
    en: [['I', 'i'], ' ', ['go to bed', 'v'], ' ', ['at 11 at night', 't'], '.'], scenes: ['family'],
  },
  {
    segs: [
      { id: 's', jp: 'この店のラーメン', reading: 'このみせのラーメン', en: 'the ramen at this shop', role: 'topic' }, { jp: 'は', role: 'particle' },
      { id: 'h', jp: 'とても', en: 'very', role: 'detail', slot: 'how' },
      { id: 'v', jp: 'おいしいです', en: 'is tasty', role: 'action' }, { jp: '。', role: 'mark' },
    ],
    en: [['The ramen at this shop', 's'], ' ', ['is', 'v'], ' ', ['very', 'h'], ' ', ['tasty', 'v'], '.'], scenes: ['shop', 'friends'],
  },
  {
    segs: [
      { id: 'p', jp: '駅', reading: 'えき', en: 'at the station', role: 'detail', slot: 'place' }, { jp: 'で', role: 'particle' },
      { id: 'o', jp: '財布', reading: 'さいふ', en: 'my wallet', role: 'object' }, { jp: 'を', role: 'particle' },
      { id: 'v', jp: 'なくしました', en: 'lost', role: 'action' }, { jp: '。', role: 'mark' },
    ],
    en: [['(I)', 'implied'], ' ', ['lost', 'v'], ' ', ['my wallet', 'o'], ' ', ['at the station', 'p'], '.'], scenes: ['travel'],
  },
  {
    segs: [
      { id: 'c', jp: '先生', reading: 'せんせい', en: 'Teacher', role: 'other' }, { jp: '、', role: 'mark' },
      { id: 'h', jp: 'もう一度', reading: 'もういちど', en: 'once more', role: 'detail', slot: 'how' },
      { id: 'v', jp: '言ってください', reading: 'いってください', en: 'please say (it)', role: 'action' }, { jp: '。', role: 'mark' },
    ],
    en: [['Teacher', 'c'], ', ', ['please say it', 'v'], ' ', ['once more', 'h'], '.'], scenes: ['school'],
  },
  {
    segs: [
      { id: 't', jp: '日曜日', reading: 'にちようび', en: 'on Sunday', role: 'detail', slot: 'time' }, { jp: 'に', role: 'particle' },
      { id: 'w', jp: '家族', reading: 'かぞく', en: 'with my family', role: 'detail', slot: 'with' }, { jp: 'と', role: 'particle' },
      { id: 'p', jp: '海', reading: 'うみ', en: 'to the sea', role: 'detail', slot: 'place' }, { jp: 'へ', role: 'particle' },
      { id: 'v', jp: '行きました', reading: 'いきました', en: 'went', role: 'action' }, { jp: '。', role: 'mark' },
    ],
    en: [['On Sunday', 't'], ' ', ['(I)', 'implied'], ' ', ['went', 'v'], ' ', ['to the sea', 'p'], ' ', ['with my family', 'w'], '.'], scenes: ['family'],
  },
  {
    segs: [
      { id: 's', jp: '私の部屋', reading: 'わたしのへや', en: 'my room', role: 'topic' }, { jp: 'は', role: 'particle' },
      { id: 'p', jp: '二階', reading: 'にかい', en: 'on the second floor', role: 'detail', slot: 'place' }, { jp: 'に', role: 'particle' },
      { id: 'v', jp: 'あります', en: 'is', role: 'action' }, { jp: '。', role: 'mark' },
    ],
    en: [['My room', 's'], ' ', ['is', 'v'], ' ', ['on the second floor', 'p'], '.'], scenes: ['family'],
  },
  {
    segs: [
      { id: 'w', jp: '友達', reading: 'ともだち', en: 'with a friend', role: 'detail', slot: 'with' }, { jp: 'と', role: 'particle' },
      { id: 'p', jp: '駅前のカフェ', reading: 'えきまえのカフェ', en: 'at the café by the station', role: 'detail', slot: 'place' }, { jp: 'で', role: 'particle' },
      { id: 'o', jp: 'コーヒー', en: 'coffee', role: 'object' }, { jp: 'を', role: 'particle' },
      { id: 'v', jp: '飲みました', reading: 'のみました', en: 'drank', role: 'action' }, { jp: '。', role: 'mark' },
    ],
    en: [['(I)', 'implied'], ' ', ['had', 'v'], ' ', ['coffee', 'o'], ' ', ['with a friend', 'w'], ' ', ['at the café by the station', 'p'], '.'], scenes: ['friends'],
  },
  {
    segs: [
      { id: 's', jp: '子どもたち', reading: 'こどもたち', en: 'the children', role: 'topic' }, { jp: 'は', role: 'particle' },
      { id: 'p', jp: '公園', reading: 'こうえん', en: 'in the park', role: 'detail', slot: 'place' }, { jp: 'で', role: 'particle' },
      { id: 'h', jp: '元気に', reading: 'げんきに', en: 'happily', role: 'detail', slot: 'how' },
      { id: 'v', jp: '遊んでいます', reading: 'あそんでいます', en: 'are playing', role: 'action' }, { jp: '。', role: 'mark' },
    ],
    en: [['The children', 's'], ' ', ['are playing', 'v'], ' ', ['happily', 'h'], ' ', ['in the park', 'p'], '.'], scenes: ['family'],
  },
  {
    segs: [
      { id: 't', jp: '来週の月曜日', reading: 'らいしゅうのげつようび', en: 'next Monday', role: 'detail', slot: 'time' }, { jp: 'に', role: 'particle' },
      { id: 's', jp: 'テスト', en: 'a test', role: 'topic' }, { jp: 'が', role: 'particle' },
      { id: 'v', jp: 'あります', en: 'there is', role: 'action' }, { jp: '。', role: 'mark' },
    ],
    en: [['There is', 'v'], ' ', ['a test', 's'], ' ', ['next Monday', 't'], '.'], scenes: ['school'],
  },
]

// =====================================================================
// Listening: hand-written items (more are added from waysFor at runtime)
// =====================================================================
export type ListenItem = { jp: string; reading: string; en: string; wrong: [string, string, string]; level?: Level }

export const LISTEN_ITEMS: ListenItem[] = [
  { jp: 'ちょっと待ってください。', reading: 'ちょっと まってください。', en: 'Please wait a moment.', wrong: ['Please come a little closer.', 'Please speak a little louder.', 'I\'ll wait a little.'] },
  { jp: '写真を撮ってもいいですか。', reading: 'しゃしんを とっても いいですか。', en: 'May I take a photo?', wrong: ['Could you take a photo of me?', 'Did you take a photo?', 'Photos are not allowed.'] },
  { jp: '日本に行きたいです。', reading: 'にほんに いきたいです。', en: 'I want to go to Japan.', wrong: ['I went to Japan.', 'I live in Japan.', 'I came from Japan.'] },
  { jp: '今、何時ですか。', reading: 'いま、なんじですか。', en: 'What time is it now?', wrong: ['Where are you now?', 'How many people are there?', 'What day is it today?'] },
  { jp: '駅はどこですか。', reading: 'えきは どこですか。', en: 'Where is the station?', wrong: ['When does the train leave?', 'Is this the station?', 'How far is the station?'] },
  { jp: 'これはいくらですか。', reading: 'これは いくらですか。', en: 'How much is this?', wrong: ['What is this?', 'How many are there?', 'Which one is this?'] },
  { jp: '昨日、友達と映画を見ました。', reading: 'きのう、ともだちと えいがを みました。', en: 'Yesterday I watched a movie with a friend.', wrong: ['Tomorrow I\'ll watch a movie with a friend.', 'Yesterday my friend made a film.', 'Yesterday I went shopping with a friend.'] },
  { jp: '雨が降ったら、行きません。', reading: 'あめが ふったら、いきません。', en: 'If it rains, I won\'t go.', wrong: ['It rained, so I didn\'t go.', 'Even if it rains, I\'ll go.', 'It\'s raining, let\'s go.'] },
  { jp: '納豆を食べたことがありますか。', reading: 'なっとうを たべたことが ありますか。', en: 'Have you ever eaten natto?', wrong: ['Do you want to eat natto?', 'Did you eat natto this morning?', 'Can you make natto?'] },
  { jp: 'ここでたばこを吸ってはいけません。', reading: 'ここで たばこを すっては いけません。', en: 'You must not smoke here.', wrong: ['You may smoke here.', 'Where can I smoke?', 'Please buy cigarettes here.'] },
  { jp: '明日は早く起きなければなりません。', reading: 'あしたは はやく おきなければ なりません。', en: 'I have to get up early tomorrow.', wrong: ['I got up early today.', 'I don\'t have to get up early tomorrow.', 'Please wake me up early tomorrow.'] },
  { jp: '心配しないでください。', reading: 'しんぱい しないでください。', en: 'Please don\'t worry.', wrong: ['I\'m very worried.', 'Please be careful.', 'Don\'t forget, please.'] },
  { jp: '音楽を聞きながら勉強します。', reading: 'おんがくを ききながら べんきょうします。', en: 'I study while listening to music.', wrong: ['I study music.', 'After studying I listen to music.', 'I can\'t study when there\'s music.'] },
  { jp: '寝る前に歯を磨きます。', reading: 'ねる まえに はを みがきます。', en: 'I brush my teeth before I go to bed.', wrong: ['I go to bed after brushing my teeth.', 'I brush my teeth after I wake up.', 'I forgot to brush my teeth.'] },
  { jp: '母が駅まで送ってくれました。', reading: 'ははが えきまで おくって くれました。', en: 'My mother took me to the station.', wrong: ['I took my mother to the station.', 'My mother met me at the station.', 'My mother sent a parcel to the station.'] },
  { jp: '猫が好きです。', reading: 'ねこが すきです。', en: 'I like cats.', wrong: ['I have a cat.', 'The cat likes me.', 'I don\'t like cats.'] },
  { jp: '日本語が少し分かります。', reading: 'にほんごが すこし わかります。', en: 'I understand a little Japanese.', wrong: ['I don\'t understand Japanese.', 'I\'m studying Japanese.', 'Japanese is a little difficult.'] },
  { jp: '体調が悪いので、今日は休みます。', reading: 'たいちょうが わるいので、きょうは やすみます。', en: 'I\'m not feeling well, so I\'ll take today off.', wrong: ['The weather is bad, so I\'ll stay home.', 'I was sick yesterday, but I\'m fine today.', 'Today is a holiday, so I\'ll rest.'] },
  { jp: '高いけど、おいしい。', reading: 'たかいけど、おいしい。', en: 'It\'s expensive, but it\'s tasty.', wrong: ['It\'s cheap and tasty.', 'It\'s tall but light.', 'It\'s expensive, so I won\'t buy it.'] },
  { jp: '電気を消してください。', reading: 'でんきを けしてください。', en: 'Please turn off the light.', wrong: ['Please turn on the light.', 'The light went out.', 'Please open the window.'] },
  { jp: '先生は明日テストがあると言っていました。', reading: 'せんせいは あした テストが あると いっていました。', en: 'The teacher said there\'s a test tomorrow.', wrong: ['The teacher said there\'s no test tomorrow.', 'The test was yesterday.', 'I asked the teacher about the test.'] },
  { jp: '一緒に昼ご飯を食べましょう。', reading: 'いっしょに ひるごはんを たべましょう。', en: 'Let\'s have lunch together.', wrong: ['Have you eaten lunch?', 'Let\'s have dinner together.', 'I ate lunch alone.'] },
  { jp: '今日は暑いですね。', reading: 'きょうは あついですね。', en: 'It\'s hot today, isn\'t it?', wrong: ['It\'s cold today, isn\'t it?', 'It was hot yesterday.', 'It will be hot tomorrow.'] },
  { jp: 'もう一度言ってください。', reading: 'もう いちど いってください。', en: 'Please say it once more.', wrong: ['Please say it more slowly.', 'Please go once more.', 'Please write it down.'] },
  { jp: '土曜日はちょっと…。', reading: 'どようびは ちょっと…。', en: 'Saturday is a bit… (I can\'t make it).', wrong: ['Saturday is perfect.', 'Let\'s meet on Saturday.', 'Wait a little until Saturday.'] },
  { jp: '弟は毎日ゲームをしています。', reading: 'おとうとは まいにち ゲームを しています。', en: 'My little brother plays video games every day.', wrong: ['My older brother works every day.', 'My little brother bought a game.', 'I play games with my brother on Sundays.'] },
]

// =====================================================================
// Translate
// =====================================================================
export type TransVersion = { jp: string; reading: string; alt?: string[] }
export type TransItem = { en: string; polite: TransVersion; casual: TransVersion; note?: string }

export const TRANSLATE_ITEMS: TransItem[] = [
  { en: 'I am a student.', polite: { jp: '私は学生です。', reading: 'わたしは がくせいです。', alt: ['がくせいです'] }, casual: { jp: '学生だよ。', reading: 'がくせいだよ。', alt: ['がくせい', 'がくせいだ', 'わたしはがくせい', 'わたしはがくせいだよ'] } },
  { en: 'I eat bread every morning.', polite: { jp: '毎朝パンを食べます。', reading: 'まいあさ パンを たべます。', alt: ['わたしはまいあさパンをたべます', 'まいあさパンをたべています'] }, casual: { jp: '毎朝パン食べる。', reading: 'まいあさ パン たべる。', alt: ['まいあさパンをたべる', 'まいあさパンたべてる', 'まいあさパンをたべてる'] } },
  { en: 'Where is the station?', polite: { jp: '駅はどこですか。', reading: 'えきは どこですか。', alt: ['すみませんえきはどこですか'] }, casual: { jp: '駅どこ？', reading: 'えき どこ？', alt: ['えきはどこ'] } },
  { en: 'I want to drink water.', polite: { jp: '水が飲みたいです。', reading: 'みずが のみたいです。', alt: ['みずをのみたいです'] }, casual: { jp: '水飲みたい。', reading: 'みず のみたい。', alt: ['みずがのみたい', 'みずをのみたい'] } },
  { en: 'Please wait a moment.', polite: { jp: 'ちょっと待ってください。', reading: 'ちょっと まってください。', alt: ['すこしまってください', 'しょうしょうおまちください'] }, casual: { jp: 'ちょっと待って。', reading: 'ちょっと まって。' } },
  { en: 'May I take a photo?', polite: { jp: '写真を撮ってもいいですか。', reading: 'しゃしんを とっても いいですか。', alt: ['しゃしんとってもいいですか'] }, casual: { jp: '写真撮ってもいい？', reading: 'しゃしん とっても いい？', alt: ['しゃしんをとってもいい', 'しゃしんとっていい'] } },
  { en: 'I went to Kyoto yesterday.', polite: { jp: '昨日、京都に行きました。', reading: 'きのう、きょうとに いきました。', alt: ['きのうきょうとへいきました'] }, casual: { jp: '昨日、京都に行った。', reading: 'きのう、きょうとに いった。', alt: ['きのうきょうとへいった', 'きのうきょうといった'] } },
  { en: 'It\'s hot today, isn\'t it?', polite: { jp: '今日は暑いですね。', reading: 'きょうは あついですね。', alt: ['きょうはあついです'] }, casual: { jp: '今日暑いね。', reading: 'きょう あついね。', alt: ['きょうはあついね', 'きょうはあつい', 'あついね'] } },
  { en: 'Let\'s eat lunch together.', polite: { jp: '一緒に昼ご飯を食べましょう。', reading: 'いっしょに ひるごはんを たべましょう。', alt: ['いっしょにひるごはんたべましょう'] }, casual: { jp: '一緒に昼ご飯食べよう。', reading: 'いっしょに ひるごはん たべよう。', alt: ['いっしょにひるごはんをたべよう', 'ひるごはんたべよう'] } },
  { en: 'I don\'t understand.', polite: { jp: '分かりません。', reading: 'わかりません。' }, casual: { jp: '分からない。', reading: 'わからない。', alt: ['わかんない'] } },
  { en: 'What time is it now?', polite: { jp: '今、何時ですか。', reading: 'いま、なんじですか。', alt: ['なんじですか'] }, casual: { jp: '今、何時？', reading: 'いま、なんじ？', alt: ['なんじ'] } },
  { en: 'I like cats.', polite: { jp: '猫が好きです。', reading: 'ねこが すきです。', alt: ['わたしはねこがすきです'] }, casual: { jp: '猫が好き。', reading: 'ねこが すき。', alt: ['ねこすき', 'ねこがすきだ', 'ねこがすきなんだ'] } },
  { en: 'This is delicious.', polite: { jp: 'これはおいしいです。', reading: 'これは おいしいです。', alt: ['おいしいです', 'これおいしいです'] }, casual: { jp: 'これ、おいしい。', reading: 'これ、おいしい。', alt: ['おいしい', 'これはおいしい', 'これおいしいね'] } },
  { en: 'I have been to Japan (before).', polite: { jp: '日本に行ったことがあります。', reading: 'にほんに いったことが あります。', alt: ['にほんへいったことがあります'] }, casual: { jp: '日本に行ったことある。', reading: 'にほんに いったこと ある。', alt: ['にほんにいったことがある', 'にほんいったことある'] } },
  { en: 'I\'m tired.', polite: { jp: '疲れました。', reading: 'つかれました。' }, casual: { jp: '疲れた。', reading: 'つかれた。' }, note: 'Japanese uses the past tense here: "I have become tired".' },
  { en: 'Please speak slowly.', polite: { jp: 'ゆっくり話してください。', reading: 'ゆっくり はなしてください。', alt: ['もっとゆっくりはなしてください'] }, casual: { jp: 'ゆっくり話して。', reading: 'ゆっくり はなして。', alt: ['もっとゆっくりはなして'] } },
  { en: 'I live in Tokyo.', polite: { jp: '東京に住んでいます。', reading: 'とうきょうに すんでいます。', alt: ['わたしはとうきょうにすんでいます'] }, casual: { jp: '東京に住んでる。', reading: 'とうきょうに すんでる。', alt: ['とうきょうにすんでいる', 'とうきょうにすんでるよ'] } },
  { en: 'Did you eat breakfast?', polite: { jp: '朝ご飯を食べましたか。', reading: 'あさごはんを たべましたか。', alt: ['あさごはんたべましたか'] }, casual: { jp: '朝ご飯食べた？', reading: 'あさごはん たべた？', alt: ['あさごはんをたべた'] } },
  { en: 'I don\'t have time.', polite: { jp: '時間がありません。', reading: 'じかんが ありません。', alt: ['じかんがないです'] }, casual: { jp: '時間がない。', reading: 'じかんが ない。', alt: ['じかんない'] } },
  { en: 'What is this?', polite: { jp: 'これは何ですか。', reading: 'これは なんですか。', alt: ['これなんですか'] }, casual: { jp: 'これ、何？', reading: 'これ、なに？', alt: ['これなん', 'これはなに', 'これなあに'] } },
  { en: 'I\'ll go home now.', polite: { jp: 'もう帰ります。', reading: 'もう かえります。', alt: ['そろそろかえります'] }, casual: { jp: 'もう帰る。', reading: 'もう かえる。', alt: ['そろそろかえる', 'もうかえるね'] } },
  { en: 'Thank you for yesterday.', polite: { jp: '昨日はありがとうございました。', reading: 'きのうは ありがとうございました。' }, casual: { jp: '昨日はありがとう。', reading: 'きのうは ありがとう。', alt: ['きのうありがとう', 'きのうはありがとね'] } },
  { en: 'Is it OK to sit here?', polite: { jp: 'ここに座ってもいいですか。', reading: 'ここに すわっても いいですか。', alt: ['ここすわってもいいですか'] }, casual: { jp: 'ここ座ってもいい？', reading: 'ここ すわっても いい？', alt: ['ここにすわってもいい', 'ここすわっていい'] } },
  { en: 'I\'m busy tomorrow.', polite: { jp: '明日は忙しいです。', reading: 'あしたは いそがしいです。' }, casual: { jp: '明日は忙しい。', reading: 'あしたは いそがしい。', alt: ['あしたいそがしい', 'あしたはいそがしいんだ'] } },
  { en: 'I can\'t eat meat.', polite: { jp: '肉が食べられません。', reading: 'にくが たべられません。', alt: ['にくはたべられません', 'にくをたべられません'] }, casual: { jp: '肉、食べられない。', reading: 'にく、たべられない。', alt: ['にくがたべられない', 'にくはたべられない', 'にくたべれない'] }, note: '食べれない (without ら) is very common in casual speech, but textbooks write 食べられない.' },
  { en: 'Let\'s go!', polite: { jp: '行きましょう。', reading: 'いきましょう。' }, casual: { jp: '行こう。', reading: 'いこう。', alt: ['いこうよ'] } },
  { en: 'How much is this?', polite: { jp: 'これはいくらですか。', reading: 'これは いくらですか。', alt: ['これいくらですか'] }, casual: { jp: 'これ、いくら？', reading: 'これ、いくら？', alt: ['これはいくら'] } },
  { en: 'It was fun.', polite: { jp: '楽しかったです。', reading: 'たのしかったです。' }, casual: { jp: '楽しかった。', reading: 'たのしかった。', alt: ['たのしかったね'] } },
]

// =====================================================================
// Reading
// =====================================================================
export type Tok = { t: string; r?: string; en?: string; pos?: 'particle' }
export type ReadSentence = { toks: Tok[]; en: string }
export type ReadQ = { q: string; choices: string[]; answer: number }
export type ReadText = { key: string; title: string; jp: string; level: 'very easy' | 'easy'; sentences: ReadSentence[]; questions: ReadQ[] }

const p = (t: string, en?: string): Tok => ({ t, en, pos: 'particle' })
const w = (t: string, en: string, r?: string): Tok => (r ? { t, r, en } : { t, en })
const m = (t: string): Tok => ({ t })

export const READING_TEXTS: ReadText[] = [
  {
    key: 'intro', title: 'Nice to meet you', jp: '自己紹介', level: 'very easy',
    sentences: [
      { toks: [w('はじめまして', 'nice to meet you (first meeting)'), m('。')], en: 'Nice to meet you.' },
      { toks: [w('私', 'I', 'わたし'), p('は', 'topic marker'), w('アンナ', 'Anna'), w('です', 'am / is'), m('。')], en: 'I\'m Anna.' },
      { toks: [w('アメリカ', 'America'), p('から', 'from'), w('来ました', 'came', 'きました'), m('。')], en: 'I\'m from America. (I came from America.)' },
      { toks: [w('大学生', 'university student', 'だいがくせい'), w('です', 'am'), m('。')], en: 'I\'m a university student.' },
      { toks: [w('趣味', 'hobby', 'しゅみ'), p('は', 'topic marker'), w('料理', 'cooking', 'りょうり'), w('です', 'is'), m('。')], en: 'My hobby is cooking.' },
      { toks: [w('よろしくお願いします', 'please treat me kindly (said when meeting someone)', 'よろしくおねがいします'), m('。')], en: 'I look forward to getting to know you.' },
    ],
    questions: [
      { q: 'Where is Anna from?', choices: ['America', 'Japan', 'France', 'China'], answer: 0 },
      { q: 'What does Anna do?', choices: ['She\'s a teacher', 'She\'s a university student', 'She\'s an office worker', 'She\'s a cook'], answer: 1 },
      { q: 'What is her hobby?', choices: ['Reading', 'Music', 'Cooking', 'Sport'], answer: 2 },
    ],
  },
  {
    key: 'family', title: 'My family', jp: '私の家族', level: 'very easy',
    sentences: [
      { toks: [w('私', 'I', 'わたし'), p('の', '\'s / of'), w('家族', 'family', 'かぞく'), p('は', 'topic marker'), w('四人', 'four people', 'よにん'), w('です', 'is'), m('。')], en: 'There are four people in my family.' },
      { toks: [w('父', '(my) father', 'ちち'), p('と', 'and'), w('母', '(my) mother', 'はは'), p('と', 'and'), w('妹', '(my) younger sister', 'いもうと'), p('が', 'subject marker'), w('います', 'there is / I have (people, animals)'), m('。')], en: 'I have a father, a mother and a younger sister.' },
      { toks: [w('父', 'father', 'ちち'), p('は', 'topic marker'), w('会社員', 'office worker', 'かいしゃいん'), w('です', 'is'), m('。')], en: 'My father is an office worker.' },
      { toks: [w('母', 'mother', 'はは'), p('は', 'topic marker'), w('先生', 'teacher', 'せんせい'), w('です', 'is'), m('。')], en: 'My mother is a teacher.' },
      { toks: [w('妹', 'younger sister', 'いもうと'), p('は', 'topic marker'), w('高校生', 'high-school student', 'こうこうせい'), w('です', 'is'), m('。')], en: 'My younger sister is a high-school student.' },
      { toks: [w('犬', 'dog', 'いぬ'), p('も', 'also'), w('います', 'there is / we have'), m('。')], en: 'We have a dog too.' },
      { toks: [w('名前', 'name', 'なまえ'), p('は', 'topic marker'), w('ポチ', 'Pochi (a classic dog name)'), w('です', 'is'), m('。')], en: 'Its name is Pochi.' },
    ],
    questions: [
      { q: 'How many people are in the family?', choices: ['Three', 'Four', 'Five', 'Six'], answer: 1 },
      { q: 'What does the mother do?', choices: ['She\'s a teacher', 'She\'s an office worker', 'She\'s a student', 'She\'s a doctor'], answer: 0 },
      { q: 'Who is Pochi?', choices: ['The younger sister', 'The father', 'The dog', 'A friend'], answer: 2 },
    ],
  },
  {
    key: 'day', title: 'My day', jp: '私の一日', level: 'very easy',
    sentences: [
      { toks: [w('私', 'I', 'わたし'), p('は', 'topic marker'), w('毎朝', 'every morning', 'まいあさ'), w('七時', 'seven o\'clock', 'しちじ'), p('に', 'at (time)'), w('起きます', 'get up', 'おきます'), m('。')], en: 'I get up at seven every morning.' },
      { toks: [w('朝ご飯', 'breakfast', 'あさごはん'), p('は', 'topic marker'), w('パン', 'bread'), p('と', 'and'), w('コーヒー', 'coffee'), w('です', 'is'), m('。')], en: 'Breakfast is bread and coffee.' },
      { toks: [w('八時', 'eight o\'clock', 'はちじ'), p('に', 'at (time)'), w('家', 'home / house', 'いえ'), p('を', 'leaving from'), w('出ます', 'leave', 'でます'), m('。')], en: 'I leave home at eight.' },
      { toks: [w('電車', 'train', 'でんしゃ'), p('で', 'by'), w('会社', 'company / office', 'かいしゃ'), p('に', 'to'), w('行きます', 'go', 'いきます'), m('。')], en: 'I go to the office by train.' },
      { toks: [w('昼ご飯', 'lunch', 'ひるごはん'), p('は', 'topic marker'), w('同僚', 'coworkers', 'どうりょう'), p('と', 'with'), w('食べます', 'eat', 'たべます'), m('。')], en: 'I eat lunch with my coworkers.' },
      { toks: [w('夜', 'evening / night', 'よる'), p('は', 'topic marker'), w('七時ごろ', 'around seven', 'しちじごろ'), w('帰ります', 'go home', 'かえります'), m('。')], en: 'In the evening I get home around seven.' },
      { toks: [w('十一時', 'eleven o\'clock', 'じゅういちじ'), p('に', 'at (time)'), w('寝ます', 'go to bed', 'ねます'), m('。')], en: 'I go to bed at eleven.' },
    ],
    questions: [
      { q: 'What time do they get up?', choices: ['6:00', '7:00', '8:00', '11:00'], answer: 1 },
      { q: 'How do they get to work?', choices: ['By bus', 'By car', 'By train', 'On foot'], answer: 2 },
      { q: 'Who do they eat lunch with?', choices: ['Alone', 'Their family', 'Friends from school', 'Coworkers'], answer: 3 },
    ],
  },
  {
    key: 'weekend', title: 'Last weekend', jp: '週末', level: 'easy',
    sentences: [
      { toks: [w('先週', 'last week', 'せんしゅう'), p('の', '\'s / of'), w('土曜日', 'Saturday', 'どようび'), m('、'), w('友達', 'friend', 'ともだち'), p('と', 'with'), w('海', 'the sea / beach', 'うみ'), p('に', 'to'), w('行きました', 'went', 'いきました'), m('。')], en: 'Last Saturday I went to the beach with a friend.' },
      { toks: [w('天気', 'weather', 'てんき'), p('が', 'subject marker'), w('とても', 'very'), w('よかったです', 'was good'), m('。')], en: 'The weather was really good.' },
      { toks: [w('海', 'sea', 'うみ'), p('で', 'at / in'), w('泳いだり', 'swimming (and other things)', 'およいだり'), m('、'), w('写真', 'photos', 'しゃしん'), p('を', 'object marker'), w('撮ったり', 'taking (and other things)', 'とったり'), w('しました', 'did'), m('。')], en: 'We swam in the sea, took photos and so on.' },
      { toks: [w('昼', 'midday / lunchtime', 'ひる'), p('は', 'topic marker'), w('近く', 'nearby', 'ちかく'), p('の', '\'s / of'), w('店', 'shop / restaurant', 'みせ'), p('で', 'at'), w('魚', 'fish', 'さかな'), p('を', 'object marker'), w('食べました', 'ate', 'たべました'), m('。')], en: 'At lunchtime we ate fish at a restaurant nearby.' },
      { toks: [w('とても', 'very'), w('おいしかったです', 'was delicious'), m('。')], en: 'It was very tasty.' },
      { toks: [w('日曜日', 'Sunday', 'にちようび'), p('は', 'topic marker'), w('家', 'home', 'いえ'), p('で', 'at'), w('ゆっくり', 'in a relaxed way'), w('休みました', 'rested', 'やすみました'), m('。')], en: 'On Sunday I relaxed at home.' },
      { toks: [w('少し', 'a little', 'すこし'), w('疲れました', 'got tired', 'つかれました'), p('が', 'but'), m('、'), w('楽しい', 'fun', 'たのしい'), w('週末', 'weekend', 'しゅうまつ'), w('でした', 'was'), m('。')], en: 'I got a bit tired, but it was a fun weekend.' },
    ],
    questions: [
      { q: 'Where did they go on Saturday?', choices: ['The mountains', 'The beach', 'A department store', 'A friend\'s house'], answer: 1 },
      { q: 'What did they eat for lunch?', choices: ['Fish', 'Ramen', 'Sandwiches', 'Nothing'], answer: 0 },
      { q: 'What did they do on Sunday?', choices: ['Went swimming again', 'Worked', 'Rested at home', 'Went shopping'], answer: 2 },
    ],
  },
  {
    key: 'shopping', title: 'Buying a coat', jp: '買い物', level: 'easy',
    sentences: [
      { toks: [w('昨日', 'yesterday', 'きのう'), m('、'), w('駅', 'station', 'えき'), p('の', '\'s / of'), w('近く', 'near', 'ちかく'), p('の', '\'s / of'), w('デパート', 'department store'), p('に', 'to'), w('買い物', 'shopping', 'かいもの'), p('に', 'for (purpose)'), w('行きました', 'went', 'いきました'), m('。')], en: 'Yesterday I went shopping at the department store near the station.' },
      { toks: [w('冬', 'winter', 'ふゆ'), p('の', '\'s / of'), w('コート', 'coat'), p('が', 'subject marker'), w('欲しかったです', 'wanted', 'ほしかったです'), m('。')], en: 'I wanted a winter coat.' },
      { toks: [w('三階', 'third floor', 'さんがい'), p('で', 'on / at'), w('青い', 'blue', 'あおい'), w('コート', 'coat'), p('を', 'object marker'), w('見つけました', 'found', 'みつけました'), m('。')], en: 'I found a blue coat on the third floor.' },
      { toks: [w('でも', 'but'), m('、'), w('少し', 'a little', 'すこし'), w('高かったです', 'was expensive', 'たかかったです'), m('。')], en: 'But it was a bit expensive.' },
      { toks: [w('店員さん', 'shop assistant', 'てんいんさん'), p('に', 'to (asked)'), m('「'), w('もっと', 'more'), w('安い', 'cheap', 'やすい'), w('の', 'one'), p('は', 'topic marker'), w('ありますか', 'is there…?'), m('」'), p('と', 'quote marker'), w('聞きました', 'asked', 'ききました'), m('。')], en: 'I asked the shop assistant, "Do you have a cheaper one?"' },
      { toks: [w('店員さん', 'shop assistant', 'てんいんさん'), p('は', 'topic marker'), w('黒い', 'black', 'くろい'), w('コート', 'coat'), p('を', 'object marker'), w('見せてくれました', 'showed me', 'みせてくれました'), m('。')], en: 'The shop assistant showed me a black coat.' },
      { toks: [w('一万円', '10,000 yen', 'いちまんえん'), w('でした', 'was'), m('。')], en: 'It was 10,000 yen.' },
      { toks: [w('それ', 'that (one)'), p('を', 'object marker'), w('買いました', 'bought', 'かいました'), m('。')], en: 'I bought it.' },
    ],
    questions: [
      { q: 'What were they looking for?', choices: ['Shoes', 'A winter coat', 'A bag', 'A present'], answer: 1 },
      { q: 'What was the problem with the blue coat?', choices: ['Wrong size', 'It was a bit expensive', 'It was sold out', 'They didn\'t like the colour'], answer: 1 },
      { q: 'What did they buy in the end?', choices: ['The blue coat', 'Nothing', 'A black coat for ¥10,000', 'A black coat for ¥1,000'], answer: 2 },
    ],
  },
  {
    key: 'trip', title: 'A trip to Hokkaido', jp: '旅行', level: 'easy',
    sentences: [
      { toks: [w('夏休み', 'summer holidays', 'なつやすみ'), p('に', 'in / during'), w('家族', 'family', 'かぞく'), p('と', 'with'), w('北海道', 'Hokkaido (northern island)', 'ほっかいどう'), p('へ', 'to'), w('旅行しました', 'travelled', 'りょこうしました'), m('。')], en: 'In the summer holidays I travelled to Hokkaido with my family.' },
      { toks: [w('東京', 'Tokyo', 'とうきょう'), p('から', 'from'), w('飛行機', 'plane', 'ひこうき'), p('で', 'by'), w('一時間半', 'an hour and a half', 'いちじかんはん'), w('ぐらい', 'about'), w('でした', 'was'), m('。')], en: 'It was about an hour and a half by plane from Tokyo.' },
      { toks: [w('北海道', 'Hokkaido', 'ほっかいどう'), p('は', 'topic marker'), w('東京', 'Tokyo', 'とうきょう'), p('より', 'than'), w('涼しかったです', 'was cool (pleasantly)', 'すずしかったです'), m('。')], en: 'Hokkaido was cooler than Tokyo.' },
      { toks: [w('札幌', 'Sapporo (a city)', 'さっぽろ'), p('で', 'in / at'), w('ラーメン', 'ramen'), p('を', 'object marker'), w('食べました', 'ate', 'たべました'), m('。')], en: 'We ate ramen in Sapporo.' },
      { toks: [w('次', 'next', 'つぎ'), p('の', '\'s / of'), w('日', 'day', 'ひ'), p('は', 'topic marker'), w('車', 'car', 'くるま'), p('で', 'by'), w('湖', 'lake', 'みずうみ'), p('を', 'object marker'), w('見に', 'to see', 'みに'), w('行きました', 'went', 'いきました'), m('。')], en: 'The next day we drove to see a lake.' },
      { toks: [w('とても', 'very'), w('きれいでした', 'was beautiful'), m('。')], en: 'It was very beautiful.' },
      { toks: [w('また', 'again'), w('行きたいです', 'want to go', 'いきたいです'), m('。')], en: 'I want to go again.' },
    ],
    questions: [
      { q: 'How did they travel from Tokyo to Hokkaido?', choices: ['By train', 'By ferry', 'By car', 'By plane'], answer: 3 },
      { q: 'How was the weather compared with Tokyo?', choices: ['Hotter', 'Cooler', 'Rainier', 'The same'], answer: 1 },
      { q: 'What did they do on the next day?', choices: ['Went to see a lake', 'Ate ramen', 'Went back to Tokyo', 'Went skiing'], answer: 0 },
    ],
  },
]

// =====================================================================
// Helpers (kept here so the component files only export components)
// =====================================================================
export function shuffle<T>(items: readonly T[]): T[] {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export const ROUND = 10

/** English line of a Sentence as plain text. */
export function sentenceEn(s: Sentence): string {
  return s.en.map((part) => (typeof part === 'string' ? part : part[0])).join('')
}

/** Every listening item: the hand-written ones plus each politeness variant of the sample sentences. */
export function listeningPool(): ListenItem[] {
  const groups = SAMPLES.flatMap((e) => e.sentences).map((s) => ({ key: sentenceText(s), en: sentenceEn(s), ways: waysFor(s) }))
  const fromWays: ListenItem[] = groups.flatMap((g) => g.ways.map((wy) => {
    const en = wy.en ?? g.en
    const others = shuffle(groups.filter((o) => o.key !== g.key).map((o) => o.en)).filter((x, i, a) => x !== en && a.indexOf(x) === i)
    return { jp: wy.jp, reading: wy.reading, en, wrong: [others[0], others[1], others[2]] as [string, string, string], level: wy.level }
  }))
  return [...LISTEN_ITEMS, ...fromWays].filter((it, i, all) => all.findIndex((x) => x.jp === it.jp) === i)
}

const KATAKANA = /[ァ-ヶ]/g
const PUNCT = /[\s。、，,．.！!？?「」『』（）()…・〜~"']/g

/** Compare answers loosely: katakana = hiragana, spaces and punctuation ignored, long vowels written either way. */
export function normalizeKana(s: string): string {
  const hira = s.replace(KATAKANA, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60)).replace(PUNCT, '')
  return toRomaji(hira)
    .replace(/([aeiou])-/g, '$1$1')
    .replace(/-/g, '')
    .replace(/ou/g, 'oo')
    .replace(/ei/g, 'ee')
}

/** Accepted answers for one version, in kana. Particles may be typed as they sound (wa/e/o) or as written (ha/he/wo). */
export function acceptedAnswers(v: TransVersion): string[] {
  const asSaid = v.reading.split(/\s+/).map((b) => b.replace(/は([、。？！…]*)$/, 'わ$1').replace(/へ([、。？！…]*)$/, 'え$1').replace(/を([、。？！…]*)$/, 'お$1')).join('')
  return [v.reading, asSaid, ...(v.alt ?? [])]
}

export function matches(input: string, v: TransVersion): boolean {
  const raw = input.replace(PUNCT, '')
  if (!raw) return false
  if (raw === v.jp.replace(PUNCT, '')) return true // typed with a Japanese keyboard, kanji and all
  const n = normalizeKana(toHiragana(raw))
  return acceptedAnswers(v).some((a) => normalizeKana(a) === n)
}

export type ChoiceState = 'idle' | 'right' | 'wrong' | 'dim'
/** State of option `c` given the answer and what was picked. */
export const choiceState = (c: string, answer: string, picked: string | null, alsoRight: string[] = []): ChoiceState =>
  picked === null ? 'idle' : c === answer || alsoRight.includes(c) ? 'right' : c === picked ? 'wrong' : 'dim'
