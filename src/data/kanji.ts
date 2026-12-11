/**
 * Beginner kanji with memory aids: the parts each one is built from,
 * a short story that ties the parts to the meaning, readings, and real words.
 * on = Chinese-derived reading (used in compounds), kun = native Japanese reading.
 */
export type Kanji = {
  k: string
  meaning: string
  on: string
  kun: string
  strokes: number
  /** Building blocks, e.g. 休 = 亻 person + 木 tree. */
  parts?: { k: string; m: string }[]
  /** 'picture' = it looks like the thing; 'combo' = meaning built from parts. */
  kind?: 'picture' | 'combo'
  story?: string
  words: { w: string; r: string; en: string }[]
  /** KanjiVG stroke paths, in stroke order. */
  paths?: string[]
  jlpt?: number
}

/** Hand-written memory aids, looked up by character so JLPT lists can reuse them. */
export function storyFor(k: string): Kanji | undefined {
  return KANJI.find((x) => x.k === k)
}

export const KANJI: Kanji[] = [
  { k: '日', meaning: 'sun, day', on: 'にち・じつ', kun: 'ひ・か', strokes: 4, parts: [], kind: 'picture', story: 'A drawing of the sun, squared off, with a line through the middle.', words: [{ w: '日本', r: 'にほん', en: 'Japan' }, { w: '毎日', r: 'まいにち', en: 'every day' }] },
  { k: '月', meaning: 'moon, month', on: 'げつ・がつ', kun: 'つき', strokes: 4, parts: [], kind: 'picture', story: 'A crescent moon standing upright, with two lines of its shadow.', words: [{ w: '月曜日', r: 'げつようび', en: 'Monday' }, { w: '一月', r: 'いちがつ', en: 'January' }] },
  { k: '明', meaning: 'bright', on: 'めい', kun: 'あか(るい)', strokes: 8, parts: [{ k: '日', m: 'sun' }, { k: '月', m: 'moon' }], kind: 'combo', story: 'Sun and moon together: the brightest things in the sky.', words: [{ w: '明るい', r: 'あかるい', en: 'bright' }, { w: '説明', r: 'せつめい', en: 'explanation' }] },
  { k: '木', meaning: 'tree, wood', on: 'もく', kun: 'き', strokes: 4, parts: [], kind: 'picture', story: 'A tree: trunk down the middle, branches across, roots spreading below.', words: [{ w: '木曜日', r: 'もくようび', en: 'Thursday' }, { w: '木', r: 'き', en: 'tree' }] },
  { k: '林', meaning: 'grove, woods', on: 'りん', kun: 'はやし', strokes: 8, parts: [{ k: '木', m: 'tree' }, { k: '木', m: 'tree' }], kind: 'combo', story: 'Two trees side by side make a small wood.', words: [{ w: '林', r: 'はやし', en: 'woods' }] },
  { k: '森', meaning: 'forest', on: 'しん', kun: 'もり', strokes: 12, parts: [{ k: '木', m: 'tree' }, { k: '木', m: 'tree' }, { k: '木', m: 'tree' }], kind: 'combo', story: 'Three trees: more trees than a grove, so a forest.', words: [{ w: '森', r: 'もり', en: 'forest' }] },
  { k: '本', meaning: 'book, origin', on: 'ほん', kun: 'もと', strokes: 5, parts: [{ k: '木', m: 'tree' }, { k: '一', m: 'line at the root' }], kind: 'combo', story: 'A tree with a line marking its root: the origin of things. Books were once made from wood.', words: [{ w: '本', r: 'ほん', en: 'book' }, { w: '日本', r: 'にほん', en: 'Japan ("origin of the sun")' }] },
  { k: '休', meaning: 'rest', on: 'きゅう', kun: 'やす(む)', strokes: 6, parts: [{ k: '亻', m: 'person' }, { k: '木', m: 'tree' }], kind: 'combo', story: 'A person leaning against a tree: taking a rest.', words: [{ w: '休み', r: 'やすみ', en: 'holiday, break' }, { w: '休む', r: 'やすむ', en: 'to rest' }] },
  { k: '人', meaning: 'person', on: 'じん・にん', kun: 'ひと', strokes: 2, parts: [], kind: 'picture', story: 'A person walking: two legs striding forward.', words: [{ w: '日本人', r: 'にほんじん', en: 'Japanese person' }, { w: '三人', r: 'さんにん', en: 'three people' }] },
  { k: '山', meaning: 'mountain', on: 'さん', kun: 'やま', strokes: 3, parts: [], kind: 'picture', story: 'Three peaks, the middle one tallest.', words: [{ w: '富士山', r: 'ふじさん', en: 'Mt. Fuji' }, { w: '山', r: 'やま', en: 'mountain' }] },
  { k: '川', meaning: 'river', on: 'せん', kun: 'かわ', strokes: 3, parts: [], kind: 'picture', story: 'Three lines of water flowing downward.', words: [{ w: '川', r: 'かわ', en: 'river' }] },
  { k: '田', meaning: 'rice field', on: 'でん', kun: 'た', strokes: 5, parts: [], kind: 'picture', story: 'A field seen from above, split into four paddies.', words: [{ w: '田中', r: 'たなか', en: 'Tanaka (name: "in the field")' }] },
  { k: '力', meaning: 'power', on: 'りょく', kun: 'ちから', strokes: 2, parts: [], kind: 'picture', story: 'A flexed arm, or a plough being pushed with effort.', words: [{ w: '力', r: 'ちから', en: 'strength' }] },
  { k: '男', meaning: 'man', on: 'だん', kun: 'おとこ', strokes: 7, parts: [{ k: '田', m: 'rice field' }, { k: '力', m: 'power' }], kind: 'combo', story: 'Power in the rice field: the one doing heavy farm work.', words: [{ w: '男の人', r: 'おとこのひと', en: 'man' }] },
  { k: '女', meaning: 'woman', on: 'じょ', kun: 'おんな', strokes: 3, parts: [], kind: 'picture', story: 'A figure kneeling with arms crossed.', words: [{ w: '女の人', r: 'おんなのひと', en: 'woman' }] },
  { k: '子', meaning: 'child', on: 'し', kun: 'こ', strokes: 3, parts: [], kind: 'picture', story: 'A baby wrapped up, with its arms stretched out.', words: [{ w: '子ども', r: 'こども', en: 'child' }] },
  { k: '好', meaning: 'like, love', on: 'こう', kun: 'す(き)', strokes: 6, parts: [{ k: '女', m: 'woman' }, { k: '子', m: 'child' }], kind: 'combo', story: 'A mother holding her child: love.', words: [{ w: '好き', r: 'すき', en: 'to like' }] },
  { k: '学', meaning: 'study', on: 'がく', kun: 'まな(ぶ)', strokes: 8, parts: [{ k: '⺍', m: 'light shining down' }, { k: '冖', m: 'roof' }, { k: '子', m: 'child' }], kind: 'combo', story: 'A child under a schoolhouse roof with knowledge shining down.', words: [{ w: '学生', r: 'がくせい', en: 'student' }, { w: '大学', r: 'だいがく', en: 'university' }] },
  { k: '生', meaning: 'life, birth', on: 'せい', kun: 'い(きる)・う(まれる)', strokes: 5, parts: [], kind: 'picture', story: 'A plant sprouting up from the ground: new life.', words: [{ w: '先生', r: 'せんせい', en: 'teacher ("born before")' }, { w: '学生', r: 'がくせい', en: 'student' }] },
  { k: '先', meaning: 'ahead, previous', on: 'せん', kun: 'さき', strokes: 6, parts: [{ k: '⺧', m: 'foot stepping forward' }, { k: '儿', m: 'legs' }], kind: 'combo', story: 'A foot out in front of the legs: going ahead. 先生 = someone born ahead of you, so a teacher.', words: [{ w: '先生', r: 'せんせい', en: 'teacher' }, { w: '先週', r: 'せんしゅう', en: 'last week' }] },
  { k: '口', meaning: 'mouth', on: 'こう', kun: 'くち', strokes: 3, parts: [], kind: 'picture', story: 'An open mouth.', words: [{ w: '口', r: 'くち', en: 'mouth' }, { w: '出口', r: 'でぐち', en: 'exit' }] },
  { k: '目', meaning: 'eye', on: 'もく', kun: 'め', strokes: 5, parts: [], kind: 'picture', story: 'An eye turned on its side, with the pupil lines inside.', words: [{ w: '目', r: 'め', en: 'eye' }] },
  { k: '見', meaning: 'see', on: 'けん', kun: 'み(る)', strokes: 7, parts: [{ k: '目', m: 'eye' }, { k: '儿', m: 'legs' }], kind: 'combo', story: 'A big eye on walking legs: going around looking.', words: [{ w: '見る', r: 'みる', en: 'to see' }, { w: '見学', r: 'けんがく', en: 'field trip' }] },
  { k: '耳', meaning: 'ear', on: 'じ', kun: 'みみ', strokes: 6, parts: [], kind: 'picture', story: 'An ear, with the folds drawn inside.', words: [{ w: '耳', r: 'みみ', en: 'ear' }] },
  { k: '門', meaning: 'gate', on: 'もん', kun: 'かど', strokes: 8, parts: [], kind: 'picture', story: 'Two swinging doors of a gate.', words: [{ w: '門', r: 'もん', en: 'gate' }] },
  { k: '聞', meaning: 'hear, ask', on: 'ぶん', kun: 'き(く)', strokes: 14, parts: [{ k: '門', m: 'gate' }, { k: '耳', m: 'ear' }], kind: 'combo', story: 'An ear pressed to the gate: listening in.', words: [{ w: '聞く', r: 'きく', en: 'to listen, ask' }, { w: '新聞', r: 'しんぶん', en: 'newspaper' }] },
  { k: '間', meaning: 'between, time', on: 'かん', kun: 'あいだ・ま', strokes: 12, parts: [{ k: '門', m: 'gate' }, { k: '日', m: 'sun' }], kind: 'combo', story: 'Sunlight coming through the gap between the gate doors.', words: [{ w: '時間', r: 'じかん', en: 'time' }, { w: '間', r: 'あいだ', en: 'between' }] },
  { k: '火', meaning: 'fire', on: 'か', kun: 'ひ', strokes: 4, parts: [], kind: 'picture', story: 'A flame with sparks flying off both sides.', words: [{ w: '火曜日', r: 'かようび', en: 'Tuesday' }, { w: '火', r: 'ひ', en: 'fire' }] },
  { k: '水', meaning: 'water', on: 'すい', kun: 'みず', strokes: 4, parts: [], kind: 'picture', story: 'A stream in the middle with water splashing out to the sides.', words: [{ w: '水', r: 'みず', en: 'water' }, { w: '水曜日', r: 'すいようび', en: 'Wednesday' }] },
  { k: '手', meaning: 'hand', on: 'しゅ', kun: 'て', strokes: 4, parts: [], kind: 'picture', story: 'A hand with fingers spread, and the arm below.', words: [{ w: '手', r: 'て', en: 'hand' }, { w: '切手', r: 'きって', en: 'stamp' }] },
  { k: '切', meaning: 'cut', on: 'せつ', kun: 'き(る)', strokes: 4, parts: [{ k: '七', m: 'seven' }, { k: '刀', m: 'sword' }], kind: 'combo', story: 'A sword slicing something into seven pieces.', words: [{ w: '切る', r: 'きる', en: 'to cut' }, { w: '大切', r: 'たいせつ', en: 'important' }] },
  { k: '食', meaning: 'eat, food', on: 'しょく', kun: 'た(べる)', strokes: 9, parts: [{ k: '人', m: 'roof / lid' }, { k: '良', m: 'good (food in a bowl)' }], kind: 'combo', story: 'A lid over a bowl of good food: time to eat.', words: [{ w: '食べる', r: 'たべる', en: 'to eat' }, { w: '食事', r: 'しょくじ', en: 'meal' }] },
  { k: '言', meaning: 'say, words', on: 'げん', kun: 'い(う)', strokes: 7, parts: [], kind: 'picture', story: 'Lines of speech coming out above a mouth 口.', words: [{ w: '言う', r: 'いう', en: 'to say' }] },
  { k: '話', meaning: 'talk', on: 'わ', kun: 'はな(す)', strokes: 13, parts: [{ k: '言', m: 'words' }, { k: '舌', m: 'tongue' }], kind: 'combo', story: 'Words plus a tongue: talking.', words: [{ w: '話す', r: 'はなす', en: 'to speak' }, { w: '電話', r: 'でんわ', en: 'telephone' }] },
  { k: '語', meaning: 'language', on: 'ご', kun: 'かた(る)', strokes: 14, parts: [{ k: '言', m: 'words' }, { k: '五', m: 'five' }, { k: '口', m: 'mouth' }], kind: 'combo', story: 'Words from five mouths: a whole language.', words: [{ w: '日本語', r: 'にほんご', en: 'Japanese language' }, { w: '英語', r: 'えいご', en: 'English' }] },
  { k: '雨', meaning: 'rain', on: 'う', kun: 'あめ', strokes: 8, parts: [], kind: 'picture', story: 'Raindrops falling under a cloud or sky.', words: [{ w: '雨', r: 'あめ', en: 'rain' }] },
  { k: '電', meaning: 'electricity', on: 'でん', kun: '', strokes: 13, parts: [{ k: '雨', m: 'rain' }, { k: '申', m: 'lightning bolt' }], kind: 'combo', story: 'Lightning striking out of a rain cloud: electricity.', words: [{ w: '電車', r: 'でんしゃ', en: 'train' }, { w: '電話', r: 'でんわ', en: 'telephone' }] },
  { k: '車', meaning: 'car, vehicle', on: 'しゃ', kun: 'くるま', strokes: 7, parts: [], kind: 'picture', story: 'A cart seen from above: the box in the middle, the axle and wheels.', words: [{ w: '車', r: 'くるま', en: 'car' }, { w: '電車', r: 'でんしゃ', en: 'train ("electric vehicle")' }] },
]

export const KANJI_TIPS: { title: string; body: string }[] = [
  { title: 'Start with pictures', body: 'Many basic kanji are drawings: 山 mountain, 川 river, 木 tree. Look for the picture first.' },
  { title: 'Break big kanji into parts', body: 'Most kanji are built from smaller ones. 休 = 亻 person + 木 tree. Learn the parts once and they come back again and again.' },
  { title: 'Make a short story', body: 'Link the parts to the meaning with a silly scene: "a person leaning on a tree to rest". Odd stories stick better.' },
  { title: 'Learn words, not just characters', body: 'Readings change between words: 生 is せい in 学生 but う in 生まれる. Learn kanji inside real words like 先生 and 日本語.' },
  { title: 'Revise a little, often', body: 'Five minutes a day beats an hour once a week. The Revise quiz shows the kanji you miss more often.' },
]
