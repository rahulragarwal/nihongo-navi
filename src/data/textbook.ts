// Companion to the textbook "Minna no Nihongo" (Shokyu I: lessons 1-25, Shokyu II: lessons 26-50).
// This is a study map, not the book: for each lesson it names the grammar the lesson is known
// to teach, in this app's own words and with this app's own example sentences, and points to
// the matching pages here. The book's word lists, dialogues, exercises and wording are not
// reproduced: learners type in the words from their own copy.
// Nihongo Navi is not affiliated with or endorsed by the book's publisher.

export type BookPoint = {
  /** The pattern, e.g. 'N1 は N2 です'. */
  p: string
  /** What it means, in plain English. */
  en: string
  /** An example sentence written for this app, and its translation. */
  ex: string
  exEn: string
  /** A page of this app that teaches it. */
  href?: string
}

export type BookLesson = { n: number; title: string; points: BookPoint[]; practice?: [string, string][] }

const P = (p: string, en: string, ex: string, exEn: string, href?: string): BookPoint => ({ p, en, ex, exEn, href })

const ORDER = '#/learn/order'
const PART = '#/learn/particles'
const MASU = '#/learn/masu'
const NUM = '#/learn/numbers'
const ADJ = '#/learn/adjectives'
const CONJ = '#/learn/conjugation'
const QUEST = '#/learn/questions'
const TIME = '#/learn/time'
const KEIGO = '#/learn/keigo'
const G = (key: string) => `#/learn/grammar/${key}`

const Q_PARTICLES: [string, string] = ['Particle quiz', '#/practice/particles']
const Q_ORDER: [string, string] = ['Sentence builder', '#/practice/builder']
const Q_CONJ: [string, string] = ['Conjugation quiz', '#/practice/conjugation']
const Q_NUM: [string, string] = ['Numbers quiz', '#/practice/numbers']

export const BOOK_NAME = 'Minna no Nihongo'

export const BOOK: BookLesson[] = [
  { n: 1, title: 'A is B: introducing yourself', practice: [Q_ORDER], points: [
    P('N1 は N2 です', 'N1 is N2', '私は学生です。', 'I am a student.', ORDER),
    P('N1 は N2 じゃありません', 'N1 is not N2', '田中さんは先生じゃありません。', 'Tanaka is not a teacher.', G('copula')),
    P('S か', 'question: add か', 'あの人は医者ですか。', 'Is that person a doctor?', QUEST),
    P('N も', 'also, too', '私も会社員です。', 'I am an office worker too.', PART),
    P('N1 の N2', 'N2 of / belonging to N1', '私は東京大学の学生です。', 'I am a student of Tokyo University.', PART),
  ] },
  { n: 2, title: 'This, that and whose', points: [
    P('これ / それ / あれ', 'this / that / that over there', 'これは辞書です。', 'This is a dictionary.', QUEST),
    P('この N / その N / あの N', 'this N / that N / that N over there', 'この本は私のです。', 'This book is mine.'),
    P('N1 の N2 (owner)', "N1's N2", 'それは友達の傘です。', "That is my friend's umbrella.", PART),
    P('S1 か、S2 か', 'is it A or B?', 'これはペンですか、鉛筆ですか。', 'Is this a pen or a pencil?', QUEST),
  ] },
  { n: 3, title: 'Places and prices', practice: [Q_NUM], points: [
    P('ここ / そこ / あそこ / どこ', 'here / there / over there / where', 'トイレはどこですか。', 'Where is the toilet?', QUEST),
    P('N は place です', 'N is at (place)', '受付はあそこです。', 'The reception is over there.', ORDER),
    P('こちら / そちら / あちら / どちら', 'polite: this way / that way / which way', 'エレベーターはこちらです。', 'The lift is this way.', KEIGO),
    P('いくら', 'how much', 'この時計はいくらですか。', 'How much is this watch?', NUM),
  ] },
  { n: 4, title: 'Clock time and ます verbs', practice: [Q_NUM], points: [
    P('今 〜時 〜分 です', 'it is … o\'clock now', '今九時半です。', 'It is half past nine now.', TIME),
    P('V ます / ません / ました / ませんでした', 'polite: do / don\'t / did / didn\'t', '昨日勉強しませんでした。', 'I did not study yesterday.', MASU),
    P('N (time) に V', 'at (a time)', '毎朝六時に起きます。', 'I get up at six every morning.', PART),
    P('N1 から N2 まで', 'from N1 to N2', '銀行は九時から三時までです。', 'The bank is open from nine to three.', PART),
  ] },
  { n: 5, title: 'Going, coming, returning', practice: [Q_PARTICLES], points: [
    P('place へ 行きます / 来ます / 帰ります', 'go / come / return to a place', '来週京都へ行きます。', 'I will go to Kyoto next week.', PART),
    P('vehicle で', 'by (vehicle)', '電車で会社へ行きます。', 'I go to the office by train.', PART),
    P('person と', 'together with', '友達と日本へ来ました。', 'I came to Japan with a friend.', PART),
    P('いつ', 'when', 'いつ国へ帰りますか。', 'When will you go back to your country?', QUEST),
  ] },
  { n: 6, title: 'Doing things, and inviting', practice: [Q_PARTICLES], points: [
    P('N を V', 'do something to N (object)', '毎朝コーヒーを飲みます。', 'I drink coffee every morning.', PART),
    P('place で V', 'do something at a place', '図書館で本を読みます。', 'I read books at the library.', PART),
    P('V ませんか', 'won\'t you …? (invitation)', '一緒に昼ご飯を食べませんか。', 'Won\'t you have lunch with me?', MASU),
    P('V ましょう', 'let\'s …', '少し休みましょう。', 'Let\'s rest a little.', MASU),
  ] },
  { n: 7, title: 'Tools, giving and receiving', points: [
    P('N (tool / language) で V', 'with a tool, in a language', '箸でご飯を食べます。', 'I eat rice with chopsticks.', PART),
    P('person に あげます / 貸します / 教えます', 'give / lend / teach to someone', '母に花をあげました。', 'I gave flowers to my mother.', G('giving')),
    P('person に もらいます / 借ります / 習います', 'receive / borrow / learn from someone', '友達に本を借りました。', 'I borrowed a book from a friend.', G('giving')),
    P('もう V ました', 'have already done', 'もう昼ご飯を食べました。', 'I have already eaten lunch.'),
  ] },
  { n: 8, title: 'Adjectives', points: [
    P('N は い-adj / な-adj です', 'N is (adjective)', 'この町は静かです。', 'This town is quiet.', ADJ),
    P('adj + N', 'adjective before a noun', '富士山は高い山です。', 'Mt Fuji is a tall mountain.', ADJ),
    P('とても / あまり 〜ない', 'very / not very', 'この映画はあまり面白くないです。', 'This film is not very interesting.', ADJ),
    P('N は どうですか / どんな N', 'how is N? / what kind of N?', '日本の生活はどうですか。', 'How is life in Japan?', QUEST),
    P('S1 が、S2', '…, but …', '日本語は難しいですが、面白いです。', 'Japanese is difficult, but interesting.', G('kedo')),
  ] },
  { n: 9, title: 'Likes, skills and reasons', practice: [Q_PARTICLES], points: [
    P('N が 好き / 嫌い / 上手 / 下手 です', 'like / dislike / be good at / be bad at N', '私は音楽が好きです。', 'I like music.', G('wa-ga')),
    P('N が あります / わかります', 'have N / understand N', '少し日本語がわかります。', 'I understand a little Japanese.', G('wa-ga')),
    P('よく / だいたい / 少し / あまり / 全然', 'how much: well … not at all', '漢字が全然わかりません。', 'I don\'t understand kanji at all.'),
    P('S1 から、S2', 'because S1, S2', '時間がありませんから、タクシーで行きます。', 'I have no time, so I will go by taxi.', G('kara-node')),
    P('どうして', 'why', 'どうして昨日来ませんでしたか。', 'Why didn\'t you come yesterday?', QUEST),
  ] },
  { n: 10, title: 'There is / there are', practice: [Q_PARTICLES], points: [
    P('place に N が あります / います', 'there is N (thing / living) at a place', '机の上に本があります。', 'There is a book on the desk.', PART),
    P('N は place に あります / います', 'N is at a place', '田中さんは事務所にいます。', 'Tanaka is in the office.', PART),
    P('N の 上 / 下 / 前 / 後ろ / 中 / 隣', 'on / under / in front of / behind / inside / next to N', '駅の前に銀行があります。', 'There is a bank in front of the station.'),
    P('N1 や N2', 'N1, N2 and so on', '箱の中に手紙や写真があります。', 'There are letters, photos and so on in the box.', PART),
  ] },
  { n: 11, title: 'Counting things and time spans', practice: [Q_NUM], points: [
    P('ひとつ、ふたつ… / counters', 'counting things, people, flat things, machines', 'りんごを三つ買いました。', 'I bought three apples.', NUM),
    P('period に 〜回', '… times per period', '一週間に二回テニスをします。', 'I play tennis twice a week.', NUM),
    P('どのくらい', 'how long / how much', '日本にどのくらいいますか。', 'How long will you be in Japan?', QUEST),
    P('N だけ', 'only N', '休みは日曜日だけです。', 'My only day off is Sunday.'),
  ] },
  { n: 12, title: 'Past of adjectives, and comparing', points: [
    P('adj / N past: 〜かったです / 〜でした', 'was (adjective / noun)', '昨日は寒かったです。', 'It was cold yesterday.', ADJ),
    P('N1 は N2 より adj', 'N1 is more … than N2', '東京は大阪より大きいです。', 'Tokyo is bigger than Osaka.', PART),
    P('N1 と N2 と どちらが adj', 'which is more …, N1 or N2?', '肉と魚とどちらが好きですか。', 'Which do you like better, meat or fish?', QUEST),
    P('N1 の中で 何が いちばん adj', 'which is the most … among N1?', 'スポーツの中で何がいちばん好きですか。', 'Which sport do you like best?', QUEST),
  ] },
  { n: 13, title: 'Wanting, and going to do something', points: [
    P('N が 欲しいです', 'I want N (a thing)', '新しいパソコンが欲しいです。', 'I want a new computer.'),
    P('V たいです', 'I want to (do)', '日本の映画を見たいです。', 'I want to watch a Japanese film.', G('tai')),
    P('place へ V-stem / N に 行きます', 'go somewhere in order to do something', 'デパートへ靴を買いに行きます。', 'I am going to the department store to buy shoes.', PART),
    P('どこか / 何か', 'somewhere / something', '夏休みにどこか行きますか。', 'Are you going somewhere in the summer holidays?'),
  ] },
  { n: 14, title: 'The て-form', practice: [Q_CONJ], points: [
    P('V て-form', 'the joining form of a verb', '書く → 書いて、食べる → 食べて', 'write → writing, eat → eating', CONJ),
    P('V て ください', 'please (do)', 'ここに名前を書いてください。', 'Please write your name here.', G('tekudasai')),
    P('V て います', 'is …ing (right now)', '今、雨が降っています。', 'It is raining now.', G('teiru')),
    P('V ましょうか', 'shall I …? (offering help)', '荷物を持ちましょうか。', 'Shall I carry your bags?', MASU),
  ] },
  { n: 15, title: 'Permission, prohibition and states', practice: [Q_CONJ], points: [
    P('V ても いいです', 'you may … / is it OK to …?', 'ここで写真を撮ってもいいですか。', 'May I take photos here?', G('temoii')),
    P('V ては いけません', 'you must not …', 'ここでたばこを吸ってはいけません。', 'You must not smoke here.', G('tehaikenai')),
    P('V て います (state)', 'a lasting state: live, know, be married', '私は大阪に住んでいます。', 'I live in Osaka.', G('teiru')),
  ] },
  { n: 16, title: 'Joining sentences', practice: [Q_CONJ], points: [
    P('V て、V て、V', 'do A, then B, then C', '朝起きて、顔を洗って、会社へ行きます。', 'I get up, wash my face and go to work.', CONJ),
    P('い-adj くて / な-adj で / N で', 'and (joining descriptions)', 'この部屋は広くて、明るいです。', 'This room is spacious and bright.', ADJ),
    P('V1 てから、V2', 'after doing V1, V2', '仕事が終わってから、泳ぎに行きます。', 'After work finishes, I go swimming.', CONJ),
    P('N1 は N2 が adj', 'as for N1, its N2 is …', '東京は人が多いです。', 'Tokyo has a lot of people.', G('wa-ga')),
  ] },
  { n: 17, title: 'The ない-form', practice: [Q_CONJ], points: [
    P('V ない-form', 'the plain negative of a verb', '行く → 行かない、食べる → 食べない', 'go → not go, eat → not eat', CONJ),
    P('V ないで ください', 'please don\'t …', 'ここに車を止めないでください。', 'Please don\'t park here.', G('naidekudasai')),
    P('V なければ なりません', 'must / have to', '薬を飲まなければなりません。', 'I have to take medicine.', G('nakereba')),
    P('V なくても いいです', 'don\'t have to', '明日は来なくてもいいです。', 'You don\'t have to come tomorrow.', G('nakereba')),
    P('N (time) までに', 'by (a deadline)', '金曜日までにレポートを出します。', 'I will hand in the report by Friday.', PART),
  ] },
  { n: 18, title: 'Dictionary form and ability', practice: [Q_CONJ], points: [
    P('V dictionary form', 'the plain, dictionary form of a verb', '読みます → 読む、します → する', 'read (polite) → read (plain)', CONJ),
    P('N / V こと が できます', 'can (do)', '私は漢字を読むことができます。', 'I can read kanji.', CONJ),
    P('趣味は V こと です', 'my hobby is …ing', '趣味は写真を撮ることです。', 'My hobby is taking photos.'),
    P('V1 dictionary / N の 前に、V2', 'before doing V1, V2', '寝る前に、本を読みます。', 'I read a book before going to sleep.', G('maeni-atode')),
  ] },
  { n: 19, title: 'The た-form and experience', practice: [Q_CONJ], points: [
    P('V た-form', 'the plain past of a verb', '行く → 行った、食べる → 食べた', 'go → went, eat → ate', CONJ),
    P('V た ことが あります', 'have (ever) done', '富士山に登ったことがあります。', 'I have climbed Mt Fuji.', G('takotogaaru')),
    P('V たり、V たり します', 'do things like A and B', '休みの日は掃除したり、買い物したりします。', 'On my days off I clean, go shopping and so on.', CONJ),
    P('い-adj く / な-adj に / N に なります', 'become …', '寒くなりました。', 'It has become cold.', ADJ),
  ] },
  { n: 20, title: 'Plain (casual) style', practice: [Q_CONJ], points: [
    P('polite style → plain style', 'how friends and family talk', '明日東京へ行く。', 'I am going to Tokyo tomorrow. (casual)', CONJ),
    P('plain questions', 'drop か, raise your voice', 'コーヒー、飲む？', 'Want some coffee? (casual)', CONJ),
    P('N だ / な-adj だ', 'plain form of です', '今日は休みだ。', 'Today is a day off. (casual)', G('copula')),
  ] },
  { n: 21, title: 'Thinking and saying', points: [
    P('plain form と 思います', 'I think that …', '明日は雨が降ると思います。', 'I think it will rain tomorrow.', G('toomou')),
    P('"S" / plain form と 言います', 'say that …', '田中さんは来週出張すると言いました。', 'Tanaka said he is going on a business trip next week.', G('toiu')),
    P('plain form でしょう？', '…, right? (checking)', '明日は休みでしょう？', 'Tomorrow is a day off, right?'),
    P('place で N が あります', 'an event takes place at …', '東京でサッカーの試合があります。', 'There is a football match in Tokyo.', PART),
  ] },
  { n: 22, title: 'Describing nouns with a clause', points: [
    P('clause + N', 'the N that …', 'これは私が作ったケーキです。', 'This is the cake that I made.', G('relative')),
    P('V dictionary 時間 / 約束 / 用事', 'time / an appointment / an errand to do …', '朝ご飯を食べる時間がありません。', 'I have no time to eat breakfast.', G('relative')),
  ] },
  { n: 23, title: 'When, and whenever', points: [
    P('V / adj / N の とき', 'when …', '暇なとき、音楽を聞きます。', 'When I am free, I listen to music.'),
    P('V dictionary と、S', 'whenever / if A, B always follows', 'このボタンを押すと、お釣りが出ます。', 'When you press this button, the change comes out.', G('conditionals')),
    P('N が adj / V', 'が for what is noticed or described', '音が小さいです。', 'The sound is quiet.', G('wa-ga')),
    P('place を motion V', 'pass through or along a place', 'この道をまっすぐ行きます。', 'Go straight along this road.', PART),
  ] },
  { n: 24, title: 'Doing favours', points: [
    P('person は 私に N を くれます', 'someone gives me N', '友達がチョコレートをくれました。', 'A friend gave me chocolate.', G('giving')),
    P('V て あげます', 'do something for someone', '友達に傘を貸してあげました。', 'I lent my umbrella to a friend.', G('giving')),
    P('V て もらいます', 'have someone do something for me', '先生に漢字を教えてもらいました。', 'I had the teacher teach me kanji.', G('giving')),
    P('V て くれます', 'someone does something for me', '母がセーターを送ってくれました。', 'My mother sent me a sweater.', G('giving')),
  ] },
  { n: 25, title: 'If, and even if', points: [
    P('plain past + ら', 'if … / when … (after it happens)', '雨が降ったら、出かけません。', 'If it rains, I won\'t go out.', G('conditionals')),
    P('V たら (sequence)', 'once … has happened', '駅に着いたら、電話してください。', 'Please call me when you get to the station.', G('conditionals')),
    P('V て も / adj くても / N でも', 'even if …', '高くても、買います。', 'Even if it is expensive, I will buy it.'),
    P('もし / いくら', 'if by chance / no matter how much', 'いくら考えても、わかりません。', 'No matter how much I think, I don\'t understand.'),
  ] },
  { n: 26, title: 'Explaining with んです', points: [
    P('plain form + んです', 'explaining or asking for an explanation', 'どうして遅れたんですか。', 'Why were you late?'),
    P('V て いただけませんか', 'could you please …? (very polite)', '駅への道を教えていただけませんか。', 'Could you please tell me the way to the station?', KEIGO),
    P('question word + V たら いいですか', 'what / where / how should I …?', 'どこで切符を買ったらいいですか。', 'Where should I buy a ticket?', G('conditionals')),
  ] },
  { n: 27, title: 'Potential verbs', practice: [Q_CONJ], points: [
    P('potential form', 'can (do): 読める, 食べられる, できる', '私は日本語が少し話せます。', 'I can speak a little Japanese.', CONJ),
    P('見えます / 聞こえます', 'can be seen / can be heard', '窓から山が見えます。', 'You can see the mountains from the window.'),
    P('N しか 〜ない', 'only N, nothing but N', '百円しかありません。', 'I only have a hundred yen.'),
    P('N は (contrast)', 'は to contrast two things', 'ビールは飲みますが、ワインは飲みません。', 'I drink beer, but I don\'t drink wine.', G('wa-ga')),
  ] },
  { n: 28, title: 'Two things at once, and listing reasons', points: [
    P('V1 ながら V2', 'do V2 while doing V1', '音楽を聞きながら勉強します。', 'I study while listening to music.', G('nagara')),
    P('V て います (habit)', 'regularly do', '毎朝ジョギングをしています。', 'I go jogging every morning.', G('teiru')),
    P('plain form し、〜し', 'and what\'s more (listing reasons)', 'この店は安いし、おいしいし、よく来ます。', 'This place is cheap and tasty, so I come often.'),
  ] },
  { n: 29, title: 'Result states and regret', points: [
    P('N が V て います (result)', 'the state left after something happened', '窓が開いています。', 'The window is open.', G('transitive')),
    P('V て しまいました', 'did completely / did by mistake', '財布を忘れてしまいました。', 'I have gone and forgotten my wallet.'),
  ] },
  { n: 30, title: 'Getting things ready', points: [
    P('V て あります', 'has been done (on purpose) and is still so', '壁に地図が貼ってあります。', 'A map has been put up on the wall.', G('transitive')),
    P('V て おきます', 'do in advance / leave as it is', '会議の前に資料を読んでおきます。', 'I will read the papers before the meeting.'),
    P('まだ V て います', 'is still …ing', 'まだ雨が降っています。', 'It is still raining.', G('teiru')),
  ] },
  { n: 31, title: 'Intentions and plans', practice: [Q_CONJ], points: [
    P('volitional form', 'let\'s … / I shall … (plain)', '行く → 行こう、食べる → 食べよう', 'go → let\'s go, eat → let\'s eat', CONJ),
    P('volitional と 思っています', 'I am thinking of doing', '来年日本へ留学しようと思っています。', 'I am thinking of studying in Japan next year.', G('toomou')),
    P('V dictionary / V ない つもりです', 'intend to / intend not to', '明日は出かけないつもりです。', 'I intend not to go out tomorrow.', G('tsumori')),
    P('V dictionary / N の 予定です', 'be scheduled to', '来週大阪へ出張する予定です。', 'I am scheduled to go to Osaka on business next week.'),
  ] },
  { n: 32, title: 'Advice and guesses', points: [
    P('V た / V ない ほうが いいです', 'you had better (not) …', '今日は早く帰ったほうがいいです。', 'You had better go home early today.'),
    P('plain form でしょう', 'probably', '明日は晴れるでしょう。', 'It will probably be sunny tomorrow.'),
    P('plain form かもしれません', 'might, may', '午後から雪が降るかもしれません。', 'It might snow from the afternoon.'),
  ] },
  { n: 33, title: 'Commands, signs and messages', practice: [Q_CONJ], points: [
    P('imperative / prohibitive form', 'Do it! / Don\'t!', '急げ。 / 触るな。', 'Hurry up! / Don\'t touch!', CONJ),
    P('〜と 読みます / 〜と 書いてあります', 'is read as … / it says …', 'あそこに「立入禁止」と書いてあります。', 'It says "No entry" over there.', G('toiu')),
    P('X は Y という 意味です', 'X means Y', 'このマークは「止まれ」という意味です。', 'This sign means "stop".', G('toiu')),
    P('plain form と 言っていました', '(someone) said that … (passing on a message)', '田中さんは少し遅れると言っていました。', 'Tanaka said he would be a little late.', G('toiu')),
  ] },
  { n: 34, title: 'In the way that, and after', points: [
    P('V た / N の とおりに', 'exactly as …', '私が言ったとおりに書いてください。', 'Please write it exactly as I said.'),
    P('V た / N の あとで', 'after …', '仕事のあとで、飲みに行きませんか。', 'Shall we go for a drink after work?', G('maeni-atode')),
    P('V て / V ないで V', 'do V with / without doing', '傘を持たないで出かけました。', 'I went out without taking an umbrella.', CONJ),
  ] },
  { n: 35, title: 'The ば conditional', practice: [Q_CONJ], points: [
    P('conditional (ば) form', 'if …', '急げば、間に合います。', 'If you hurry, you will make it.', G('conditionals')),
    P('N なら', 'if it is N / speaking of N', '温泉なら、箱根がいいですよ。', 'If it is hot springs you want, Hakone is good.', G('conditionals')),
    P('〜ば 〜ほど', 'the more …, the more …', '練習すればするほど、上手になります。', 'The more you practise, the better you get.', G('conditionals')),
  ] },
  { n: 36, title: 'So that, and coming to do', points: [
    P('V dictionary / V ない ように', 'so that …', '忘れないように、メモします。', 'I take notes so that I don\'t forget.'),
    P('V dictionary ように なります', 'come to be able to / start doing', '日本語が話せるようになりました。', 'I have become able to speak Japanese.'),
    P('V dictionary / V ない ように します', 'make an effort to (not) …', '毎日野菜を食べるようにしています。', 'I try to eat vegetables every day.'),
  ] },
  { n: 37, title: 'The passive', practice: [Q_CONJ], points: [
    P('passive form', 'is done (to the subject)', '私は先生に褒められました。', 'I was praised by the teacher.', CONJ),
    P('N1 は N2 に N3 を V passive', 'something of mine was …ed (I was affected)', '弟にカメラを壊されました。', 'My younger brother broke my camera (and I suffered).', CONJ),
    P('N が / は V passive', 'things: was built, is spoken, is sold', 'このお寺は五百年前に建てられました。', 'This temple was built five hundred years ago.', CONJ),
  ] },
  { n: 38, title: 'Turning a verb into a noun with の', points: [
    P('V dictionary のは adj です', 'doing … is (adjective)', '一人で旅行するのは楽しいです。', 'Travelling alone is fun.'),
    P('V dictionary のが adj です', 'like / be good at doing', '私は絵を描くのが好きです。', 'I like drawing pictures.'),
    P('V dictionary のを 忘れました', 'forgot to do', '鍵を掛けるのを忘れました。', 'I forgot to lock up.'),
  ] },
  { n: 39, title: 'Causes and reasons', points: [
    P('V て / adj くて / N で、(feeling)', 'because … (and so I feel / cannot)', 'ニュースを聞いて、びっくりしました。', 'I was surprised to hear the news.', CONJ),
    P('plain form ので', 'because … (soft, polite)', '用事があるので、お先に失礼します。', 'I have something to do, so excuse me for leaving first.', G('kara-node')),
  ] },
  { n: 40, title: 'Questions inside sentences, and trying', points: [
    P('question word + plain form か', 'I don\'t know what / when / where …', '会議は何時に始まるか、わかりません。', 'I don\'t know what time the meeting starts.'),
    P('plain form かどうか', 'whether or not', 'その話は本当かどうか、わかりません。', 'I don\'t know whether that story is true.'),
    P('V て みます', 'try doing (to see what it is like)', 'この靴を履いてみてもいいですか。', 'May I try these shoes on?'),
  ] },
  { n: 41, title: 'Giving and receiving, politely', points: [
    P('いただきます / くださいます / やります', 'receive (humble) / give me (respectful) / give (to a junior, pet, plant)', '部長にお土産をいただきました。', 'I received a souvenir from the department head.', KEIGO),
    P('V て いただきます / くださいます', 'a superior kindly does something for me', '先生が推薦状を書いてくださいました。', 'My teacher kindly wrote a letter of recommendation for me.', G('giving')),
    P('V て くださいませんか', 'would you kindly …?', 'もう少しゆっくり話してくださいませんか。', 'Would you kindly speak a little more slowly?', KEIGO),
  ] },
  { n: 42, title: 'Purpose', points: [
    P('V dictionary / N の ために', 'in order to / for the sake of', '家を買うために、貯金しています。', 'I am saving money in order to buy a house.'),
    P('V dictionary の / N に 使います', 'is used for …', 'このはさみは花を切るのに使います。', 'These scissors are used for cutting flowers.'),
    P('quantity は / も', 'at least / as much as', '修理に三週間もかかりました。', 'The repair took as long as three weeks.', PART),
  ] },
  { n: 43, title: 'It looks like', points: [
    P('V-stem / adj-stem そうです', 'looks like / about to', '今にも雨が降りそうです。', 'It looks like it is going to rain any moment.'),
    P('V て 来ます', 'go, do something and come back', 'ちょっと切符を買ってきます。', 'I will just go and buy the tickets.', CONJ),
  ] },
  { n: 44, title: 'Too much, easy and hard', points: [
    P('V-stem / adj-stem すぎます', 'too much, too …', '昨日は食べすぎました。', 'I ate too much yesterday.'),
    P('V-stem やすい / にくい', 'easy to / hard to', 'このペンは書きやすいです。', 'This pen is easy to write with.'),
    P('adj く / に します', 'make something (adjective)', '音を小さくしてください。', 'Please turn the sound down.', ADJ),
    P('N に します', 'decide on N', '私はコーヒーにします。', 'I will have coffee.', PART),
  ] },
  { n: 45, title: 'In case, and although', points: [
    P('plain form 場合は', 'in case of / if it should happen that', '遅れる場合は、連絡してください。', 'If you are going to be late, please let us know.'),
    P('plain form のに', 'although, even though (surprise or complaint)', '約束をしたのに、彼は来ませんでした。', 'Although he promised, he did not come.'),
  ] },
  { n: 46, title: 'Just about to, just did, should be', points: [
    P('V dictionary / V て いる / V た ところです', 'about to / in the middle of / have just', '今から出かけるところです。', 'I am just about to go out.'),
    P('V た ばかりです', 'have only just', '先週日本に来たばかりです。', 'I only came to Japan last week.'),
    P('plain form はずです', 'should be, I expect', '荷物は明日届くはずです。', 'The parcel should arrive tomorrow.'),
  ] },
  { n: 47, title: 'I hear, and it seems', points: [
    P('plain form そうです', 'I hear that …', '天気予報によると、明日は雪だそうです。', 'According to the forecast, it will snow tomorrow.'),
    P('plain form ようです', 'it seems that … (from what I sense)', '隣の部屋に誰かいるようです。', 'There seems to be someone in the next room.'),
  ] },
  { n: 48, title: 'The causative', practice: [Q_CONJ], points: [
    P('causative form', 'make / let someone do', '子供に部屋を掃除させます。', 'I make my child clean the room.', CONJ),
    P('V causative て いただけませんか', 'could you let me …?', '明日休ませていただけませんか。', 'Could you let me take tomorrow off?', KEIGO),
  ] },
  { n: 49, title: 'Respectful language', points: [
    P('V passive form as respect', 'respectful: the same shape as the passive', '部長はもう帰られました。', 'The department head has already gone home.', KEIGO),
    P('お V-stem に なります', 'respectful form of a verb', '先生はもうお帰りになりました。', 'The teacher has already gone home.', KEIGO),
    P('special respectful verbs', 'いらっしゃいます, 召し上がります, おっしゃいます, ご覧になります', '社長は会議室にいらっしゃいます。', 'The president is in the meeting room.', KEIGO),
    P('お V-stem ください', 'please do (respectful request)', '少々お待ちください。', 'Please wait a moment.', KEIGO),
  ] },
  { n: 50, title: 'Humble language', points: [
    P('お V-stem します / ご N します', 'humble form: I do it for you', 'お荷物をお持ちします。', 'I will carry your luggage.', KEIGO),
    P('special humble verbs', '参ります, おります, いただきます, 申します, 拝見します', '田中と申します。', 'My name is Tanaka.', KEIGO),
    P('ございます / でございます', 'extra-polite あります / です', 'お手洗いは二階にございます。', 'The toilets are on the second floor.', KEIGO),
  ] },
]
