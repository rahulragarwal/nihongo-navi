import type { Role } from './roles'

/**
 * Hand-written sample entries used to design the UI before the offline
 * dictionary (phase 2) exists. The dictionary will produce this same shape.
 */

export type Scene = 'friends' | 'family' | 'office' | 'shop' | 'school' | 'travel' | 'letter' | 'news'

export const SCENES: Record<Scene, { icon: string; label: string }> = {
  friends: { icon: '🧑‍🤝‍🧑', label: 'Friends' },
  family: { icon: '🏠', label: 'Family' },
  office: { icon: '🏢', label: 'Work' },
  shop: { icon: '🏪', label: 'Shop / café' },
  school: { icon: '🏫', label: 'School' },
  travel: { icon: '🧭', label: 'Asking strangers' },
  letter: { icon: '✉️', label: 'Letters / email' },
  news: { icon: '📰', label: 'News' },
}

export type Slot = 'call' | 'topic' | 'time' | 'place' | 'with' | 'how' | 'reason' | 'object' | 'verb'

export type Seg = {
  /** Links this Japanese part to the English words that share the same id. */
  id?: string
  jp: string
  /** Hiragana reading, only when jp contains kanji. */
  reading?: string
  /** Meaning of just this part. */
  en?: string
  role: Role
  /** What happens to this part in everyday speech. */
  spoken?: { drop: true; why: string } | { to: string; reading?: string; why: string }
  /** Its place in the sentence order. Defaults from role (topic, object, verb, call). */
  slot?: Slot
  /** Why this part must stay, shown in "What can go" mode. */
  keep?: string
}

/** English line: plain glue text, or [text, id of the Japanese part it translates]. "implied" = not said in Japanese. */
export type EnPart = string | [string, string]

export type Sentence = {
  segs: Seg[]
  en: EnPart[]
  scenes: Scene[]
  spokenScenes?: Scene[]
  /** Middle parts can be reordered as a demo (only where it stays natural). */
  shuffle?: boolean
  /** Shown in Spoken mode when the sentence has no casual version. */
  stays?: string
}

export type Level = 'formal' | 'respect' | 'humble' | 'polite' | 'plain' | 'rough'

export const LEVELS: Record<Level, string> = {
  formal: 'Formal',
  respect: 'Honorific',
  humble: 'Humble',
  polite: 'Polite',
  plain: 'Plain',
  rough: 'Very casual',
}

export type Form = { jp: string; reading?: string; level: Level; note: string; isWord?: boolean }

export type Entry = {
  key: string
  kanji: string | null
  kanjiNote?: string
  meaning: string
  pos: string
  /** Ordered from most formal to most casual. */
  forms: Form[]
  /** 0 = everyday talk, 100 = official / written. */
  register: number
  /** 0–5 */
  common: number
  sentences: Sentence[]
}

export const SAMPLES: Entry[] = [
  {
    key: 'たべる',
    kanji: '食べる',
    meaning: 'to eat',
    pos: 'verb (ichidan)',
    forms: [
      { jp: '召し上がる', reading: 'めしあがる', level: 'respect', note: 'When someone you respect eats: customers, your boss' },
      { jp: 'いただく', level: 'humble', note: 'When you eat, said humbly. Also いただきます before a meal' },
      { jp: '食べます', reading: 'たべます', level: 'polite', note: 'Default with strangers and at work' },
      { jp: '食べる', reading: 'たべる', level: 'plain', note: 'Friends, family, diaries', isWord: true },
      { jp: '食う', reading: 'くう', level: 'rough', note: 'Blunt; mostly male speech among close friends' },
    ],
    register: 25,
    common: 5,
    sentences: [
      {
        segs: [
          { id: 'i', jp: '私', reading: 'わたし', en: 'I', role: 'topic', spoken: { drop: true, why: 'When it is obvious who is talking, "I" is left out.' } },
          { jp: 'は', role: 'particle', spoken: { drop: true, why: 'は goes away together with 私.' } },
          { id: 't', jp: '毎朝', reading: 'まいあさ', en: 'every morning', role: 'detail', slot: 'time' },
          { id: 'o', jp: 'パン', en: 'bread', role: 'object' },
          { jp: 'を', role: 'particle', spoken: { drop: true, why: 'In casual speech を is very often dropped.' } },
          { id: 'v', jp: '食べます', reading: 'たべます', en: 'eat', role: 'action', spoken: { to: '食べる', reading: 'たべる', why: 'ます → plain form when talking to friends.' } },
          { jp: '。', role: 'mark' },
        ],
        shuffle: true,
        en: [['I', 'i'], ' ', ['eat', 'v'], ' ', ['bread', 'o'], ' ', ['every morning', 't'], '.'],
        scenes: ['office', 'school'],
        spokenScenes: ['friends', 'family'],
      },
      {
        segs: [
          { id: 'w', jp: '一緒に', reading: 'いっしょに', en: 'together', role: 'detail', slot: 'with' },
          { id: 'o', jp: '昼ご飯', reading: 'ひるごはん', en: 'lunch', role: 'object' },
          { jp: 'を', role: 'particle', spoken: { drop: true, why: 'を is dropped in casual invitations.' } },
          { id: 'v', jp: '食べませんか', reading: 'たべませんか', en: 'shall we eat', role: 'action', spoken: { to: '食べない', reading: 'たべない', why: 'ませんか ("won\'t you?") → ない with a rising voice.' } },
          { jp: '。', role: 'mark', spoken: { to: '？', why: 'Casual questions are written with ？ instead of か。' } },
        ],
        shuffle: true,
        en: [['Shall we eat', 'v'], ' ', ['lunch', 'o'], ' ', ['together', 'w'], '?'],
        scenes: ['office'],
        spokenScenes: ['friends'],
      },
    ],
  },
  {
    key: 'ありがとう',
    kanji: '有難う',
    kanjiNote: 'Almost always written in hiragana: ありがとう',
    meaning: 'thank you',
    pos: 'expression',
    forms: [
      { jp: 'ありがとうございました', level: 'polite', note: 'Thanks for something already done: after a meal, a service, a class' },
      { jp: 'ありがとうございます', level: 'polite', note: 'The full polite form' },
      { jp: 'ありがとう', level: 'plain', note: 'Short form: friends and family', isWord: true },
      { jp: 'どうも', level: 'plain', note: 'Short for どうもありがとうございます; a quick, light thanks' },
      { jp: 'あざっす', level: 'rough', note: 'Slang squeezed from ありがとうございます; young people, joking' },
    ],
    register: 15,
    common: 5,
    sentences: [
      {
        segs: [
          { id: 'h', jp: '手伝ってくれて', reading: 'てつだってくれて', en: 'for helping me', role: 'detail', slot: 'reason' },
          { jp: '、', role: 'mark' },
          { id: 'r', jp: '本当に', reading: 'ほんとうに', en: 'so much / really', role: 'detail', slot: 'how', spoken: { to: 'ほんと', why: '本当に is shortened to ほんと in speech.' } },
          { id: 't', jp: 'ありがとうございます', en: 'thank you', role: 'action', spoken: { to: 'ありがとう', why: 'ございます is only the polite tail; friends just say ありがとう.' } },
          { jp: '。', role: 'mark' },
        ],
        en: [['Thank you', 't'], ' ', ['so much', 'r'], ' ', ['for helping me', 'h'], '.'],
        scenes: ['office', 'school'],
        spokenScenes: ['friends', 'family'],
      },
    ],
  },
  {
    key: 'せんせい',
    kanji: '先生',
    meaning: 'teacher; doctor; title of respect',
    pos: 'noun · title',
    forms: [
      { jp: '教師', reading: 'きょうし', level: 'formal', note: 'Job title in writing: CVs, news, forms. You never call someone this' },
      { jp: '先生', reading: 'せんせい', level: 'polite', note: 'Word and title after a name (田中先生); teachers, doctors, lawyers, authors', isWord: true },
    ],
    register: 35,
    common: 4,
    sentences: [
      {
        segs: [
          { id: 'n', jp: '田中先生', reading: 'たなかせんせい', en: 'Tanaka-sensei', role: 'topic' },
          { jp: 'は', role: 'particle', spoken: { to: '、', why: 'In speech は often becomes a short pause.' } },
          { id: 'k', jp: '優しい', reading: 'やさしい', en: 'is kind', role: 'action' },
          { id: 'k', jp: 'です', role: 'action', spoken: { drop: true, why: 'です after an い-adjective only adds politeness; friends drop it.' } },
          { jp: '。', role: 'mark' },
        ],
        en: [['Tanaka-sensei', 'n'], ' ', ['is kind', 'k'], '.'],
        scenes: ['school', 'office'],
        spokenScenes: ['friends'],
      },
      {
        segs: [
          { id: 's', jp: '先生', reading: 'せんせい', en: 'Teacher (calling them)', role: 'other' },
          { jp: '、', role: 'mark' },
          { id: 'q', jp: '質問しても', reading: 'しつもんしても', en: 'ask a question', role: 'action' },
          { id: 'm', jp: 'いいですか', en: 'may I', role: 'action' },
          { jp: '。', role: 'mark' },
        ],
        en: [['Teacher', 's'], ', ', ['may I', 'm'], ' ', ['ask a question', 'q'], '?'],
        scenes: ['school'],
        stays: 'You stay polite when speaking to a teacher, so nothing is dropped here.',
      },
    ],
  },
  {
    key: 'こーひー',
    kanji: null,
    kanjiNote: 'Loanword from English "coffee", so it is written in katakana. The kanji 珈琲 exists but you mostly see it on café signs.',
    meaning: 'coffee',
    pos: 'noun (loanword)',
    forms: [
      { jp: '珈琲', reading: 'こーひー', level: 'formal', note: 'Old-fashioned, stylish spelling: café signs and menus' },
      { jp: 'コーヒー', level: 'plain', note: 'Standard everywhere', isWord: true },
    ],
    register: 20,
    common: 4,
    sentences: [
      {
        segs: [
          { id: 'c', jp: 'コーヒー', en: 'coffee', role: 'object' },
          { jp: 'を', role: 'particle', spoken: { drop: true, why: 'When ordering out loud, を is usually dropped.' } },
          { id: 'n', jp: '一杯', reading: 'いっぱい', en: 'one cup of', role: 'detail', slot: 'how' },
          { id: 'p', jp: 'ください', en: 'please (give me)', role: 'action' },
          { jp: '。', role: 'mark' },
        ],
        en: [['One cup of', 'n'], ' ', ['coffee', 'c'], ', ', ['please', 'p'], '.'],
        scenes: ['shop'],
        spokenScenes: ['shop'],
      },
      {
        segs: [
          { id: 'c', jp: 'コーヒー', en: 'coffee', role: 'object' },
          { id: 'e', jp: 'でも', en: 'or something', role: 'particle', keep: 'でも softens the invitation ("coffee or something"); dropping it sounds pushy.' },
          { id: 'd', jp: '飲みに', reading: 'のみに', en: 'to drink', role: 'detail', slot: 'reason' },
          { id: 'g', jp: '行かない', reading: 'いかない', en: 'want to go', role: 'action' },
          { jp: '？', role: 'mark' },
        ],
        en: [['Want to go', 'g'], ' ', ['get', 'd'], ' ', ['coffee', 'c'], ' ', ['or something', 'e'], '?'],
        scenes: ['friends'],
        stays: 'This sentence is already casual speech.',
      },
    ],
  },
  {
    key: 'すみません',
    kanji: '済みません',
    kanjiNote: 'Usually written in hiragana: すみません',
    meaning: 'excuse me; sorry; thanks (for the trouble)',
    pos: 'expression',
    forms: [
      { jp: '申し訳ございません', reading: 'もうしわけございません', level: 'formal', note: 'Very formal apology: business, staff to customers' },
      { jp: 'すみません', level: 'polite', note: 'Strangers, shops, work; also to get attention', isWord: true },
      { jp: 'すいません', level: 'plain', note: 'Spoken shortening of すみません' },
      { jp: 'ごめん', level: 'plain', note: 'Casual "sorry" to friends and family' },
    ],
    register: 20,
    common: 5,
    sentences: [
      {
        segs: [
          { id: 'x', jp: 'すみません', en: 'Excuse me', role: 'other', spoken: { to: 'すいません', why: 'In fast speech すみません becomes すいません.' } },
          { jp: '、', role: 'mark' },
          { id: 's', jp: '駅', reading: 'えき', en: 'the station', role: 'topic' },
          { jp: 'は', role: 'particle', spoken: { drop: true, why: 'は is often dropped in short questions.' } },
          { id: 'w', jp: 'どこ', en: 'where', role: 'detail', slot: 'place' },
          { id: 'i', jp: 'ですか', en: 'is', role: 'action', spoken: { drop: true, why: 'A rising voice replaces ですか.' } },
          { jp: '。', role: 'mark', spoken: { to: '？', why: 'Casual questions are written with ？.' } },
        ],
        en: [['Excuse me', 'x'], ', ', ['where', 'w'], ' ', ['is', 'i'], ' ', ['the station', 's'], '?'],
        scenes: ['travel'],
        spokenScenes: ['friends'],
      },
    ],
  },
  {
    key: 'きって',
    kanji: '切手',
    meaning: 'postage stamp',
    pos: 'noun',
    forms: [
      { jp: '郵便切手', reading: 'ゆうびんきって', level: 'formal', note: 'Full official term on post-office forms; 切手 is short for it' },
      { jp: '切手', reading: 'きって', level: 'plain', note: 'What everyone says', isWord: true },
    ],
    register: 45,
    common: 3,
    sentences: [
      {
        segs: [
          { id: 'p', jp: '郵便局', reading: 'ゆうびんきょく', en: 'the post office', role: 'detail', slot: 'place' },
          { id: 'p', jp: 'で', en: 'at', role: 'particle', keep: 'で tells you where it happened. Without it the meaning is lost, so it stays.' },
          { id: 's', jp: '切手', reading: 'きって', en: 'stamps', role: 'object' },
          { jp: 'を', role: 'particle', spoken: { drop: true, why: 'を is often dropped in casual speech.' } },
          { id: 'b', jp: '買いました', reading: 'かいました', en: 'bought', role: 'action', spoken: { to: '買った', reading: 'かった', why: 'ました → た: the plain past form.' } },
          { jp: '。', role: 'mark' },
        ],
        shuffle: true,
        en: [['(I)', 'implied'], ' ', ['bought', 'b'], ' ', ['stamps', 's'], ' ', ['at', 'p'], ' ', ['the post office', 'p'], '.'],
        scenes: ['office', 'family'],
        spokenScenes: ['friends', 'family'],
      },
    ],
  },
]

export function findSample(hiragana: string): Entry | undefined {
  return SAMPLES.find((e) => e.key === hiragana)
}
