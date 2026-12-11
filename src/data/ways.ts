import type { Level, Scene, Sentence } from './samples'

/** One way to say a sentence, from most formal to most casual. */
export type Way = {
  level: Level
  jp: string
  /** Reading with spaces between blocks, to help a learner read it. */
  reading: string
  /** Only when the English changes from the original. */
  en?: string
  note: string
  scenes: Scene[]
}

/** Keyed by the full Japanese sentence. */
const WAYS: Record<string, Way[]> = {
  '私は毎朝パンを食べます。': [
    { level: 'humble', jp: '私は毎朝パンをいただいております。', reading: 'わたしは まいあさ パンを いただいております。', note: 'Very formal and humble: job interviews, talking about yourself to customers.', scenes: ['office'] },
    { level: 'polite', jp: '私は毎朝パンを食べます。', reading: 'わたしは まいあさ パンを たべます。', note: "Textbook polite. Fine with anyone you don't know well.", scenes: ['office', 'school'] },
    { level: 'polite', jp: '毎朝パンを食べています。', reading: 'まいあさ パンを たべています。', note: 'More natural for habits: ている means "regularly do". "I" is left out.', scenes: ['office', 'school'] },
    { level: 'plain', jp: '毎朝パンを食べる。', reading: 'まいあさ パンを たべる。', note: 'Plain form: diaries, or talking to friends.', scenes: ['friends', 'family'] },
    { level: 'plain', jp: '毎朝パン食べてる。', reading: 'まいあさ パン たべてる。', note: 'を dropped and ている shortened to てる: everyday chat.', scenes: ['friends', 'family'] },
    { level: 'rough', jp: '毎朝パン食ってる。', reading: 'まいあさ パン くってる。', note: 'Blunt; mostly men among close friends.', scenes: ['friends'] },
  ],
  '一緒に昼ご飯を食べませんか。': [
    { level: 'formal', jp: 'よろしければ、ご一緒に昼食はいかがですか。', reading: 'よろしければ、ごいっしょに ちゅうしょくは いかがですか。', en: 'If it suits you, how about lunch together?', note: 'To a boss or client: 昼食 is the formal word for lunch, いかが is a polite "how about".', scenes: ['office'] },
    { level: 'polite', jp: '一緒に昼ご飯を食べませんか。', reading: 'いっしょに ひるごはんを たべませんか。', note: 'Polite invitation to a coworker.', scenes: ['office'] },
    { level: 'polite', jp: '一緒に昼ご飯を食べましょう。', reading: 'いっしょに ひるごはんを たべましょう。', en: "Let's eat lunch together.", note: 'ましょう = "let\'s". Use it when you expect a yes.', scenes: ['office', 'school'] },
    { level: 'plain', jp: '一緒に昼ご飯食べない？', reading: 'いっしょに ひるごはん たべない？', note: 'Casual invitation: "won\'t you eat…?"', scenes: ['friends'] },
    { level: 'plain', jp: 'お昼行こうよ。', reading: 'おひる いこうよ。', en: "Let's go for lunch!", note: 'お昼 = lunch. Common among friends and same-level coworkers.', scenes: ['friends', 'office'] },
    { level: 'rough', jp: '昼飯行こうぜ。', reading: 'ひるめし いこうぜ。', en: "Let's go grab lunch.", note: '昼飯 and ぜ sound rough; mostly male speech.', scenes: ['friends'] },
  ],
  '手伝ってくれて、本当にありがとうございます。': [
    { level: 'formal', jp: 'お手伝いいただき、誠にありがとうございました。', reading: 'おてつだい いただき、まことに ありがとうございました。', note: 'Business email or a speech. 誠に = "sincerely".', scenes: ['letter', 'office'] },
    { level: 'humble', jp: '手伝っていただいて、本当にありがとうございます。', reading: 'てつだって いただいて、ほんとうに ありがとうございます。', note: 'To a boss or teacher: いただいて = "humbly received".', scenes: ['office', 'school'] },
    { level: 'polite', jp: '手伝ってくれて、本当にありがとうございます。', reading: 'てつだって くれて、ほんとうに ありがとうございます。', note: 'Polite but warm: coworkers, older friends.', scenes: ['office'] },
    { level: 'plain', jp: '手伝ってくれて、ほんとありがとう。', reading: 'てつだって くれて、ほんと ありがとう。', note: 'Friends and family.', scenes: ['friends', 'family'] },
    { level: 'rough', jp: '助かった、ありがとね！', reading: 'たすかった、ありがとね！', en: 'You saved me, thanks!', note: 'Very casual. 助かった = "that saved me".', scenes: ['friends'] },
  ],
  '田中先生は優しいです。': [
    { level: 'respect', jp: '田中先生はとてもお優しい方です。', reading: 'たなかせんせいは とても おやさしい かたです。', en: 'Tanaka-sensei is a very kind person.', note: 'Honorific お〜 and 方 (polite "person"): talking to parents or other teachers.', scenes: ['school', 'office'] },
    { level: 'polite', jp: '田中先生は優しいです。', reading: 'たなかせんせいは やさしいです。', note: 'Plain polite statement.', scenes: ['school'] },
    { level: 'plain', jp: '田中先生、優しいよね。', reading: 'たなかせんせい、やさしいよね。', en: 'Tanaka-sensei is kind, right?', note: 'よね asks the listener to agree.', scenes: ['friends'] },
    { level: 'rough', jp: '田中先生、マジ優しい。', reading: 'たなかせんせい、マジ やさしい。', en: 'Tanaka-sensei is seriously kind.', note: 'マジ = "seriously": slang, young people.', scenes: ['friends'] },
  ],
  '先生、質問してもいいですか。': [
    { level: 'humble', jp: '先生、一つ質問させていただいてもよろしいでしょうか。', reading: 'せんせい、ひとつ しつもん させていただいても よろしいでしょうか。', en: 'Teacher, might I ask one question?', note: 'Very polite: させていただく + よろしいでしょうか. University, seminars, business.', scenes: ['school', 'office'] },
    { level: 'polite', jp: '先生、質問してもいいですか。', reading: 'せんせい、しつもんしても いいですか。', note: 'Standard polite.', scenes: ['school'] },
    { level: 'polite', jp: '先生、ちょっといいですか。', reading: 'せんせい、ちょっと いいですか。', en: 'Teacher, do you have a moment?', note: 'Short and very common. ちょっと = "a little (of your time)".', scenes: ['school'] },
    { level: 'plain', jp: 'ねえ、ちょっと聞いてもいい？', reading: 'ねえ、ちょっと きいても いい？', en: 'Hey, can I ask you something?', note: 'To a classmate, not to the teacher.', scenes: ['friends'] },
  ],
  'コーヒーを一杯ください。': [
    { level: 'polite', jp: 'コーヒーを一つお願いします。', reading: 'コーヒーを ひとつ おねがいします。', en: 'One coffee, please.', note: 'お願いします is softer than ください and very common when ordering.', scenes: ['shop'] },
    { level: 'polite', jp: 'コーヒーを一杯ください。', reading: 'コーヒーを いっぱい ください。', note: 'Clear and polite.', scenes: ['shop'] },
    { level: 'plain', jp: 'コーヒー一つください。', reading: 'コーヒー ひとつ ください。', note: 'を dropped: how most people actually order.', scenes: ['shop'] },
    { level: 'plain', jp: 'コーヒーで。', reading: 'コーヒーで。', en: "Coffee (I'll have coffee).", note: 'Answer when staff ask what you want to drink. Add お願いします to sound politer.', scenes: ['shop'] },
  ],
  'コーヒーでも飲みに行かない？': [
    { level: 'formal', jp: 'よろしければ、コーヒーでもいかがですか。', reading: 'よろしければ、コーヒーでも いかがですか。', en: 'If you like, how about a coffee?', note: 'To a client or someone senior.', scenes: ['office'] },
    { level: 'polite', jp: 'コーヒーでも飲みに行きませんか。', reading: 'コーヒーでも のみに いきませんか。', note: 'Polite invitation to a coworker.', scenes: ['office'] },
    { level: 'plain', jp: 'コーヒーでも飲みに行かない？', reading: 'コーヒーでも のみに いかない？', note: 'Casual invitation.', scenes: ['friends'] },
    { level: 'plain', jp: 'お茶しない？', reading: 'おちゃ しない？', en: 'Want to go to a café?', note: 'お茶する = go to a café together (not only for tea).', scenes: ['friends'] },
  ],
  'すみません、駅はどこですか。': [
    { level: 'formal', jp: 'すみません、駅はどちらでしょうか。', reading: 'すみません、えきは どちらでしょうか。', note: 'どちら and でしょうか are extra polite: to staff or an older person.', scenes: ['travel'] },
    { level: 'polite', jp: 'すみません、駅はどこですか。', reading: 'すみません、えきは どこですか。', note: 'Standard way to ask a stranger.', scenes: ['travel'] },
    { level: 'polite', jp: 'すみません、駅は…？', reading: 'すみません、えきは…？', en: 'Excuse me, the station…?', note: 'Trailing off is polite and very natural; the rest is understood.', scenes: ['travel'] },
    { level: 'plain', jp: 'ねえ、駅どこ？', reading: 'ねえ、えき どこ？', en: "Hey, where's the station?", note: 'Only to friends.', scenes: ['friends'] },
  ],
  '郵便局で切手を買いました。': [
    { level: 'formal', jp: '郵便局にて切手を購入しました。', reading: 'ゆうびんきょくにて きってを こうにゅうしました。', en: 'Stamps were purchased at the post office.', note: 'Written, official style: にて = formal で, 購入 = formal "buy". Reports and letters.', scenes: ['letter'] },
    { level: 'polite', jp: '郵便局で切手を買いました。', reading: 'ゆうびんきょくで きってを かいました。', note: 'Everyday polite.', scenes: ['office'] },
    { level: 'plain', jp: '郵便局で切手を買った。', reading: 'ゆうびんきょくで きってを かった。', note: 'Plain past: diaries, friends.', scenes: ['family'] },
    { level: 'plain', jp: '郵便局で切手買ってきたよ。', reading: 'ゆうびんきょくで きって かってきたよ。', en: 'I went and bought stamps at the post office.', note: 'てきた = "went and did it (and I\'m back)". Natural at home.', scenes: ['family', 'friends'] },
  ],
}

export function sentenceText(s: Sentence) {
  return s.segs.map((g) => g.jp).join('')
}

export function waysFor(s: Sentence): Way[] {
  return WAYS[sentenceText(s)] ?? []
}
