// Grammar patterns for the "Grammar patterns" Learn topic.
// Every example has a hiragana reading (spaces between blocks, like ways.ts) and an English meaning.

export type Ex = { jp: string; reading: string; en: string; note?: string }

export type GrammarLevel = 'beginner' | 'next'

export const GRAMMAR_LEVELS: Record<GrammarLevel, string> = { beginner: 'Beginner', next: 'Next step' }

/** Extra widgets shown under some patterns. */
export type Extra = 'conditionals' | 'giving' | 'transitive' | 'copula' | 'wa-ga'

export type Pattern = {
  key: string
  pattern: string
  meaning: string
  level: GrammarLevel
  /** How to build it, in English with Japanese examples. */
  form: string
  /** Dictionary form to open in the Conjugation topic, and the form to look for there. */
  conj?: { verb: string; form: string }
  politeness: string
  examples: Ex[]
  mistake: string
  extra?: Extra
}

export const GRAMMAR: Pattern[] = [
  {
    key: 'tai', pattern: '〜たい', meaning: 'want to (do)', level: 'beginner',
    form: 'ます-stem + たい: 食べます → 食べたい, 行きます → 行きたい. It then works like an い-adjective: 食べたくない (don\'t want to eat), 食べたかった (wanted to eat).',
    conj: { verb: 'たべる', form: 'Want to' },
    politeness: 'Add です to be polite: 食べたいです. Asking a boss or customer "do you want to…?" with 〜たいですか sounds too direct; use いかがですか ("how about…?") instead.',
    examples: [
      { jp: '日本に行きたいです。', reading: 'にほんに いきたいです。', en: 'I want to go to Japan.' },
      { jp: '水が飲みたい。', reading: 'みずが のみたい。', en: 'I want to drink some water.', note: 'With たい the object can take が or を: 水を飲みたい is also fine.' },
    ],
    mistake: 'たい is only for your own wishes (or asking the listener). For a third person, say 田中さんは行きたがっています ("is showing signs of wanting to go") or 行きたいと言っていました ("said they want to go"). 田中さんは行きたいです sounds wrong, because you can\'t see inside someone else\'s head.',
  },
  {
    key: 'tekudasai', pattern: '〜てください', meaning: 'please (do)', level: 'beginner',
    form: 'て-form + ください: 待つ → 待って → 待ってください.',
    conj: { verb: 'まつ', form: 'て-form' },
    politeness: 'Polite, but it is still an instruction. With friends just use the て-form: 待って. To a boss or customer, ask instead: 待っていただけますか ("could you wait?").',
    examples: [
      { jp: 'ちょっと待ってください。', reading: 'ちょっと まってください。', en: 'Please wait a moment.' },
      { jp: 'ゆっくり話してください。', reading: 'ゆっくり はなしてください。', en: 'Please speak slowly.' },
    ],
    mistake: 'てください tells someone what to do. Shop staff and teachers use it naturally, but saying it to your boss can sound bossy. 〜ていただけませんか is the safe polite request.',
  },
  {
    key: 'temoii', pattern: '〜てもいい', meaning: 'it\'s OK to / may I…?', level: 'beginner',
    form: 'て-form + もいい(です). As a question: 〜てもいいですか = "May I…?"',
    conj: { verb: 'とる', form: 'て-form' },
    politeness: '〜てもいいですか is polite. 〜てもよろしいですか is more polite (staff, bosses). Friends say 〜てもいい？ or just 〜ていい？',
    examples: [
      { jp: '写真を撮ってもいいですか。', reading: 'しゃしんを とっても いいですか。', en: 'May I take a photo?' },
      { jp: 'ここに座ってもいいですよ。', reading: 'ここに すわっても いいですよ。', en: 'You can sit here.' },
    ],
    mistake: 'To say yes, use はい、どうぞ ("yes, go ahead"). Careful with いいです on its own: in many situations it means "no thank you" (like "I\'m good").',
  },
  {
    key: 'tehaikenai', pattern: '〜てはいけない', meaning: 'must not', level: 'beginner',
    form: 'て-form + はいけない / はいけません. In speech ては shrinks to ちゃ (では → じゃ): 吸っちゃだめ, 飲んじゃだめ.',
    conj: { verb: 'すう', form: 'て-form' },
    politeness: 'Strong: rules, signs, parents to children, teachers to students. Never say it to a superior; it sounds like scolding. Signs for customers often use ご遠慮ください ("please refrain").',
    examples: [
      { jp: 'ここでたばこを吸ってはいけません。', reading: 'ここで たばこを すっては いけません。', en: 'You must not smoke here.' },
      { jp: '授業中に寝ちゃだめだよ。', reading: 'じゅぎょうちゅうに ねちゃ だめだよ。', en: 'You mustn\'t sleep in class.', note: 'Casual: ちゃ = ては, だめ = いけない.' },
    ],
    mistake: '"Don\'t have to" is a different pattern: 〜なくてもいい (行かなくてもいいです = you don\'t have to go). 〜てはいけない means it is forbidden.',
  },
  {
    key: 'nakereba', pattern: '〜なければならない / 〜なきゃ', meaning: 'must / have to', level: 'next',
    form: 'ない-form, drop the final い, add ければならない: 起きない → 起きなければならない. Spoken forms: 起きなきゃ, 起きなくちゃ, 起きないと (all mean "I\'ve got to get up").',
    conj: { verb: 'おきる', form: 'Negative' },
    politeness: '〜なければなりません is polite but stiff; in conversation people say 〜なければいけません or 〜ないといけません. With friends: 〜なきゃ / 〜なくちゃ / 〜ないと.',
    examples: [
      { jp: '明日は早く起きなければなりません。', reading: 'あしたは はやく おきなければ なりません。', en: 'I have to get up early tomorrow.' },
      { jp: 'もう帰らなきゃ。', reading: 'もう かえらなきゃ。', en: 'I have to go home now.' },
    ],
    mistake: 'The literal shape is "if I don\'t…, it won\'t do". Learners often stop half way (起きなければ…) when writing; in speech that half is fine, in writing finish it. And "don\'t have to" is 〜なくてもいい, not a negative of this.',
  },
  {
    key: 'naidekudasai', pattern: '〜ないでください', meaning: 'please don\'t', level: 'beginner',
    form: 'ない-form + でください: 置かない → 置かないでください.',
    conj: { verb: 'おく', form: 'Negative' },
    politeness: 'Polite request. Friends: just 〜ないで (心配しないで). Softer: 〜ないでいただけますか.',
    examples: [
      { jp: 'ここに荷物を置かないでください。', reading: 'ここに にもつを おかないでください。', en: 'Please don\'t leave your bags here.' },
      { jp: '心配しないでください。', reading: 'しんぱい しないでください。', en: 'Please don\'t worry.' },
    ],
    mistake: 'It is ないで, not なくて: 置かなくてください ✗. (なくて is used for "not…, and" or reasons.)',
  },
  {
    key: 'takotogaaru', pattern: '〜たことがある', meaning: 'have (ever) done', level: 'next',
    form: 'た-form + ことがある: 食べた → 食べたことがある. Never done: 〜たことがない.',
    conj: { verb: 'たべる', form: 'Past' },
    politeness: 'Polite: 〜たことがあります / ありますか. Casual: 〜たことある？ (が is often dropped).',
    examples: [
      { jp: '富士山に登ったことがあります。', reading: 'ふじさんに のぼったことが あります。', en: 'I have climbed Mt Fuji.' },
      { jp: '納豆を食べたことがありますか。', reading: 'なっとうを たべたことが ありますか。', en: 'Have you ever eaten natto?' },
    ],
    mistake: 'It is about life experience, not things you did recently. "I have eaten breakfast" is 朝ご飯を食べました (or もう食べました), not 食べたことがあります. Also, dictionary form + ことがある means "sometimes happens": 遅れることがある = "I am sometimes late".',
  },
  {
    key: 'teiru', pattern: '〜ている', meaning: 'is …ing / has … (state) / regularly does', level: 'beginner',
    form: 'て-form + いる / います. In speech ている → てる: 食べてる.',
    conj: { verb: 'たべる', form: 'Doing now' },
    politeness: 'Polite: 〜ています. Casual: 〜てる. The shortening to てる is normal even at work in relaxed speech.',
    examples: [
      { jp: '今、雨が降っています。', reading: 'いま、あめが ふっています。', en: 'It is raining now.', note: 'Ongoing action.' },
      { jp: '姉は結婚しています。', reading: 'あねは けっこんしています。', en: 'My older sister is married.', note: 'State: the result of something that happened (she got married, and still is).' },
      { jp: '毎朝ジョギングしています。', reading: 'まいあさ ジョギングしています。', en: 'I go jogging every morning.', note: 'Habit: something you regularly do.' },
    ],
    mistake: 'With "change" verbs ている is a state, not an action in progress: 行っています = "has gone (and is there)", 来ています = "is here", 知っています = "know". Note the negative: "I don\'t know" is 知りません, not 知っていません.',
  },
  {
    key: 'tsumori', pattern: '〜つもり', meaning: 'intend to / plan to', level: 'next',
    form: 'Dictionary form + つもりです (行くつもりです). Not intending: ない-form + つもりです (行かないつもりです).',
    conj: { verb: 'いく', form: 'Negative' },
    politeness: 'Fine for talking about yourself. Asking a superior 〜つもりですか can sound like you are questioning their plans; ask ご予定ですか ("is that your plan?") instead.',
    examples: [
      { jp: '来年、日本に留学するつもりです。', reading: 'らいねん、にほんに りゅうがくする つもりです。', en: 'I plan to study in Japan next year.' },
      { jp: '今日はお酒を飲まないつもりです。', reading: 'きょうは おさけを のまない つもりです。', en: 'I don\'t intend to drink today.' },
    ],
    mistake: 'つもり is a personal intention. For something fixed on a schedule (a meeting, a flight), use 予定 (よてい): 三時に会議の予定です.',
  },
  {
    key: 'toomou', pattern: '〜と思う', meaning: 'I think (that)…', level: 'next',
    form: 'Plain form + と思います. Nouns and な-adjectives need だ: 学生だと思います, 静かだと思います.',
    conj: { verb: 'ふる', form: 'Present' },
    politeness: 'The politeness goes on 思う only: 降ると思います (polite), 降ると思う (casual). The part before と stays plain.',
    examples: [
      { jp: '明日は雨が降ると思います。', reading: 'あしたは あめが ふると おもいます。', en: 'I think it will rain tomorrow.' },
      { jp: 'あの映画は面白かったと思う。', reading: 'あの えいがは おもしろかったと おもう。', en: 'I think that movie was interesting.' },
    ],
    mistake: 'Don\'t put a polite form before と: 降りますと思います ✗. And don\'t drop だ after nouns: 学生と思います ✗ → 学生だと思います. For what someone else thinks, use 〜と思っています.',
  },
  {
    key: 'toiu', pattern: '〜と言う', meaning: 'say (that) / quoting', level: 'next',
    form: 'Exact words: 「…」と言う. Reported speech: plain form + と言う. 〜と言っていました = "(they) said that…". Casual speech replaces と with って: 明日来るって ("they say they\'re coming tomorrow").',
    conj: { verb: 'いう', form: 'Past' },
    politeness: 'Polite: 言いました / 言っていました. Honorific for a superior: おっしゃいました.',
    examples: [
      { jp: '田中さんは「おはよう」と言いました。', reading: 'たなかさんは「おはよう」と いいました。', en: 'Tanaka-san said "Good morning".' },
      { jp: '先生は明日テストがあると言っていました。', reading: 'せんせいは あした テストが あると いっていました。', en: 'The teacher said there is a test tomorrow.' },
    ],
    mistake: '言う is written いう but pronounced ゆう. 〜という also means "called": 「さくら」という店 = a shop called "Sakura".',
  },
  {
    key: 'conditionals', pattern: '〜たら / 〜ば / 〜と / 〜なら', meaning: 'if / when', level: 'next',
    form: 'たら: た-form + ら (降ったら). ば: ば-form (行けば, 安ければ). と: dictionary form + と (押すと). なら: plain form or noun + なら (行くなら, 学生なら). See the table below for when to use which.',
    conj: { verb: 'いく', form: 'If' },
    politeness: 'All four work in polite and casual speech; the politeness is shown at the end of the sentence. たら can also attach to polite forms (行きましたら) in very polite speech.',
    examples: [
      { jp: '雨が降ったら、行きません。', reading: 'あめが ふったら、いきません。', en: 'If it rains, I won\'t go.' },
      { jp: '春になると、桜が咲きます。', reading: 'はるに なると、さくらが さきます。', en: 'When spring comes, the cherry blossoms bloom.' },
    ],
    mistake: 'と cannot be followed by a request, wish or "let\'s": 駅に着くと、電話してください ✗ → 駅に着いたら、電話してください. When in doubt, たら is the safest choice.',
    extra: 'conditionals',
  },
  {
    key: 'giving', pattern: 'あげる / くれる / もらう', meaning: 'give / give (to me) / receive', level: 'next',
    form: 'Things: AはBに〜をあげる (A gives to B), AがわたしにOをくれる (A gives to me), わたしはAに/から〜をもらう (I get from A). Favours: て-form + あげる / くれる / もらう.',
    conj: { verb: 'てつだう', form: 'て-form' },
    politeness: 'Humble/honorific versions: あげる → さしあげる (to a superior), くれる → くださる (a superior gives me), もらう → いただく (I receive from a superior).',
    examples: [
      { jp: '友達が私にお菓子をくれました。', reading: 'ともだちが わたしに おかしを くれました。', en: 'My friend gave me some sweets.' },
      { jp: '友達に宿題を手伝ってもらいました。', reading: 'ともだちに しゅくだいを てつだって もらいました。', en: 'I had my friend help me with my homework.' },
    ],
    mistake: 'When something comes toward you (or your family, your team), use くれる, never あげる: 友達が私に本をあげました ✗. And 〜てあげる to a superior sounds condescending ("I\'ll do you a favour"); offer with 〜ましょうか instead: お持ちしましょうか ("shall I carry it?").',
    extra: 'giving',
  },
  {
    key: 'wa-ga', pattern: 'は vs が', meaning: 'topic vs subject', level: 'next',
    form: 'は marks the topic ("as for X…"), usually something already known. が marks the subject, often new or important information. Four rules of thumb are below.',
    politeness: 'No difference in politeness. In casual speech both are often dropped: 私、学生 / 雨、降ってきた.',
    examples: [
      { jp: '私は学生です。', reading: 'わたしは がくせいです。', en: 'I am a student. (As for me, student.)' },
      { jp: '誰が来ましたか。田中さんが来ました。', reading: 'だれが きましたか。たなかさんが きました。', en: 'Who came? Tanaka-san came.' },
    ],
    mistake: 'Question words never take は: 誰は ✗, 何は ✗. Use が, and answer with が too. Also, things you like, can do or understand take が: 猫が好きです, 日本語が分かります.',
    extra: 'wa-ga',
  },
  {
    key: 'transitive', pattern: 'Transitive & intransitive pairs', meaning: 'open (something) vs (it) opens', level: 'next',
    form: 'Transitive (someone does it): Xを + verb. Intransitive (it happens by itself): Xが + verb. Many verbs come in pairs that look alike.',
    politeness: 'Intransitive verbs can sound softer: 電気が消えました ("the light went off") avoids saying who did it. Japanese often prefers this when talking about mistakes: お皿が割れました ("the plate broke").',
    examples: [
      { jp: 'ドアを開けました。', reading: 'ドアを あけました。', en: 'I opened the door.' },
      { jp: 'ドアが開きました。', reading: 'ドアが あきました。', en: 'The door opened.' },
    ],
    mistake: 'Don\'t mix them: 電気をつきました ✗ → 電気をつけました (I turned on the light) or 電気がつきました (the light came on). With ている: 窓が開いています = "the window is open (state)".',
    extra: 'transitive',
  },
  {
    key: 'relative', pattern: 'Relative clauses', meaning: 'the book (that) I bought', level: 'next',
    form: 'Put a plain-form verb or adjective directly before the noun. No word for "that / which / who". 私が買った本 = the book I bought; 駅の前にある店 = the shop in front of the station.',
    conj: { verb: 'かう', form: 'Past' },
    politeness: 'Inside the clause the verb is always plain (買った, not 買いました). Politeness only goes at the very end of the sentence.',
    examples: [
      { jp: '私が買った本はこれです。', reading: 'わたしが かった ほんは これです。', en: 'This is the book I bought.' },
      { jp: '駅の前にある店でコーヒーを飲みました。', reading: 'えきの まえに ある みせで コーヒーを のみました。', en: 'I had coffee at the shop in front of the station.' },
    ],
    mistake: 'The subject inside the clause takes が (or の), not は: 私は買った本 ✗ → 私が買った本 (or 私の買った本). And no polite form inside: 買いました本 ✗.',
  },
  {
    key: 'copula', pattern: 'な-adjectives & だ / です', meaning: 'is / was (for nouns and な-adjectives)', level: 'beginner',
    form: 'Nouns and な-adjectives (静か, 好き, きれい, 元気) use だ/です to say "is". They change with the copula, not by themselves. い-adjectives (高い, おいしい) change their own ending. Full table below.',
    politeness: 'です is polite. Plain だ on its own can sound blunt; in casual speech people often drop it or soften it: 静かだね, 静かだよ, or just 静か！',
    examples: [
      { jp: 'この公園は静かです。', reading: 'この こうえんは しずかです。', en: 'This park is quiet.' },
      { jp: '昨日は暇じゃなかった。', reading: 'きのうは ひまじゃなかった。', en: 'I wasn\'t free yesterday.' },
    ],
    mistake: 'い-adjectives never take でした: 高いでした ✗ → 高かったです. And きれい, きらい, 有名 (ゆうめい) end in い but are な-adjectives: きれいな花, きれいじゃない (not きれくない).',
    extra: 'copula',
  },
  {
    key: 'kara-node', pattern: '〜から / 〜ので', meaning: 'because / so', level: 'beginner',
    form: 'Reason + から / ので + result. から: plain or polite form + から (降っているから). ので: plain form + ので; nouns and な-adjectives use なので (学生なので, 静かなので).',
    politeness: 'ので sounds softer and more objective, so it is better for excuses and polite requests (体調が悪いので休みます). から is more direct and personal, and is common between friends.',
    examples: [
      { jp: '雨が降っているから、タクシーで行こう。', reading: 'あめが ふっているから、タクシーで いこう。', en: 'It\'s raining, so let\'s go by taxi.' },
      { jp: '体調が悪いので、今日は休みます。', reading: 'たいちょうが わるいので、きょうは やすみます。', en: 'I\'m not feeling well, so I\'ll take today off.' },
    ],
    mistake: 'Nouns need だ before から: 学生から ✗ → 学生だから ("because I\'m a student"); 学生から means "from the student". Also the order is reason first: Japanese says "rain, so taxi", not "taxi because rain".',
  },
  {
    key: 'kedo', pattern: '〜けど / 〜が', meaning: 'but / although', level: 'beginner',
    form: 'Clause + けど / が + clause. けど is casual, けれども more formal, が after です/ます is polite and common in writing.',
    politeness: 'Casual: 高いけど. Polite: 高いですが / 高いですけど. Both also work as a soft opener that leaves the rest unsaid: すみません、ちょっと聞きたいんですが… ("Excuse me, I\'d like to ask…").',
    examples: [
      { jp: '高いけど、おいしい。', reading: 'たかいけど、おいしい。', en: 'It\'s expensive, but it\'s tasty.' },
      { jp: 'すみません、道に迷ったんですが…。', reading: 'すみません、みちに まよったんですが…。', en: 'Excuse me, I\'m lost… (could you help?)', note: 'The request is left unsaid; this sounds polite, not unfinished.' },
    ],
    mistake: 'This が comes after a whole clause; it is not the subject particle が. To start a new sentence with "but", use でも: 高いです。でも、おいしいです。',
  },
  {
    key: 'nagara', pattern: '〜ながら', meaning: 'while (doing)', level: 'next',
    form: 'ます-stem + ながら: 聞きます → 聞きながら. The main action is the last verb.',
    conj: { verb: 'きく', form: 'Present' },
    politeness: 'The politeness goes at the end of the sentence: 聞きながら勉強します / 勉強する.',
    examples: [
      { jp: '音楽を聞きながら勉強します。', reading: 'おんがくを ききながら べんきょうします。', en: 'I study while listening to music.' },
      { jp: '歩きながらスマホを見ないでください。', reading: 'あるきながら スマホを みないでください。', en: 'Please don\'t look at your phone while walking.' },
    ],
    mistake: 'Both actions must be done by the same person. For "while my mother was cooking, I…" use 間 (あいだ): 母が料理している間に…',
  },
  {
    key: 'maeni-atode', pattern: '〜前に / 〜後で', meaning: 'before / after', level: 'beginner',
    form: 'Before: dictionary form + 前に (寝る前に), noun + の前に (食事の前に). After: た-form + 後で (食べた後で), noun + の後で (仕事の後で).',
    conj: { verb: 'ねる', form: 'Present' },
    politeness: 'No change; politeness goes at the end of the sentence. 〜てから ("after doing, then") is a common alternative: 食べてから行きます.',
    examples: [
      { jp: '寝る前に歯を磨きます。', reading: 'ねる まえに はを みがきます。', en: 'I brush my teeth before I go to bed.' },
      { jp: '仕事の後で、飲みに行きませんか。', reading: 'しごとの あとで、のみに いきませんか。', en: 'Shall we go for a drink after work?' },
    ],
    mistake: '前に always takes the dictionary form, even about the past: 寝る前に歯を磨きました ✓, 寝た前に ✗. 後で always takes the た-form: 食べた後で ✓, 食べる後で ✗.',
  },
]

// ---------- Conditionals table ----------
export type CondRow = { form: string; how: string; use: string; not: string; ex: Ex }

export const CONDITIONALS: CondRow[] = [
  {
    form: '〜たら', how: 'た-form + ら', use: 'The all-rounder. "If" or "when / after X happens". One-off situations; can be followed by requests, plans and "let\'s".',
    not: 'Rarely wrong in speech. Slightly casual in formal writing.',
    ex: { jp: '駅に着いたら、電話してください。', reading: 'えきに ついたら、でんわしてください。', en: 'When you get to the station, please call me.' },
  },
  {
    form: '〜ば', how: 'ば-form: 行けば, 食べれば, 安ければ', use: 'Focus on the condition itself: "if (and only if)". General truths and advice (どうすればいいですか = what should I do?).',
    not: 'When the "if" part is an action, the result is not usually a request or "let\'s".',
    ex: { jp: '安ければ、買います。', reading: 'やすければ、かいます。', en: 'If it\'s cheap, I\'ll buy it.' },
  },
  {
    form: '〜と', how: 'dictionary form + と', use: 'Automatic or always-true results: machines, nature, directions ("turn right and you\'ll see…").',
    not: 'Never followed by a request, wish, plan or "let\'s".',
    ex: { jp: 'このボタンを押すと、ドアが開きます。', reading: 'この ボタンを おすと、ドアが あきます。', en: 'When you press this button, the door opens.' },
  },
  {
    form: '〜なら', how: 'plain form or noun + なら', use: '"If that\'s the case…" Responding to what someone just said, often to give advice. Also "as for X".',
    not: 'Not for time order (when X happens, then Y).',
    ex: { jp: '京都に行くなら、新幹線が便利ですよ。', reading: 'きょうとに いくなら、しんかんせんが べんりですよ。', en: 'If you\'re going to Kyoto, the shinkansen is convenient.' },
  },
]

// ---------- Giving & receiving ----------
export const GIVING: { verb: string; reading: string; dir: string; who: string; humble: string; ex: Ex; te: Ex }[] = [
  {
    verb: 'あげる', reading: 'あげる', dir: 'me (or anyone) → someone else', who: 'Giving away from you, or between other people.', humble: 'さしあげる when the receiver is a superior',
    ex: { jp: '私は友達に本をあげました。', reading: 'わたしは ともだちに ほんを あげました。', en: 'I gave my friend a book.' },
    te: { jp: '弟に料理を作ってあげました。', reading: 'おとうとに りょうりを つくって あげました。', en: 'I cooked for my little brother.' },
  },
  {
    verb: 'くれる', reading: 'くれる', dir: 'someone → me (or my side)', who: 'Someone gives to you, your family or your group.', humble: 'くださる when the giver is a superior',
    ex: { jp: '友達が私にお菓子をくれました。', reading: 'ともだちが わたしに おかしを くれました。', en: 'My friend gave me some sweets.' },
    te: { jp: '母が駅まで送ってくれました。', reading: 'ははが えきまで おくって くれました。', en: 'My mother took me to the station.' },
  },
  {
    verb: 'もらう', reading: 'もらう', dir: 'me ← someone (I receive)', who: 'Told from the receiver\'s side. The giver takes に or から.', humble: 'いただく when the giver is a superior',
    ex: { jp: '私は姉に時計をもらいました。', reading: 'わたしは あねに とけいを もらいました。', en: 'I got a watch from my older sister.' },
    te: { jp: '友達に宿題を手伝ってもらいました。', reading: 'ともだちに しゅくだいを てつだって もらいました。', en: 'I had my friend help me with my homework.' },
  },
]

// ---------- Transitive / intransitive ----------
export const TRANSITIVE: { en: string; t: Ex; i: Ex }[] = [
  { en: 'open', t: { jp: '窓を開ける', reading: 'まどを あける', en: 'open the window' }, i: { jp: '窓が開く', reading: 'まどが あく', en: 'the window opens' } },
  { en: 'close', t: { jp: 'ドアを閉める', reading: 'ドアを しめる', en: 'close the door' }, i: { jp: 'ドアが閉まる', reading: 'ドアが しまる', en: 'the door closes' } },
  { en: 'start', t: { jp: '会議を始める', reading: 'かいぎを はじめる', en: 'start the meeting' }, i: { jp: '会議が始まる', reading: 'かいぎが はじまる', en: 'the meeting starts' } },
  { en: 'turn on', t: { jp: '電気をつける', reading: 'でんきを つける', en: 'turn on the light' }, i: { jp: '電気がつく', reading: 'でんきが つく', en: 'the light comes on' } },
  { en: 'turn off', t: { jp: '電気を消す', reading: 'でんきを けす', en: 'turn off the light' }, i: { jp: '電気が消える', reading: 'でんきが きえる', en: 'the light goes off' } },
  { en: 'put out / come out', t: { jp: 'ごみを出す', reading: 'ごみを だす', en: 'take out the rubbish' }, i: { jp: '熱が出る', reading: 'ねつが でる', en: 'a fever comes on (get a fever)' } },
  { en: 'put in / go in', t: { jp: 'かばんに本を入れる', reading: 'かばんに ほんを いれる', en: 'put a book in the bag' }, i: { jp: '部屋に入る', reading: 'へやに はいる', en: 'go into the room' } },
]

// ---------- は vs が points ----------
export const WA_GA: { title: string; note: string; ex: Ex }[] = [
  { title: 'Contrast: は', note: 'は sets two things against each other: "this one, but not that one".', ex: { jp: '肉は食べますが、魚は食べません。', reading: 'にくは たべますが、さかなは たべません。', en: 'I eat meat, but I don\'t eat fish.' } },
  { title: 'New information: が', note: 'Something you just noticed or are introducing uses が.', ex: { jp: 'あ、雨が降ってきた。', reading: 'あ、あめが ふってきた。', en: 'Oh, it\'s started raining.' } },
  { title: 'Question words take が', note: '誰, 何, どれ as the subject always take が, and so does the answer.', ex: { jp: '誰が窓を開けましたか。', reading: 'だれが まどを あけましたか。', en: 'Who opened the window?' } },
  { title: 'Inside a sub-clause: が', note: 'In "when…", "the X that…" and similar inner clauses the subject takes が, even when the main sentence has a は topic.', ex: { jp: '母が作った料理はおいしいです。', reading: 'ははが つくった りょうりは おいしいです。', en: 'The food my mother makes is delicious.' } },
]

// ---------- Copula / adjective table ----------
export const COPULA: { label: string; na: [string, string]; i: [string, string]; noun: [string, string] }[] = [
  // [polite, plain]
  { label: 'Present', na: ['静かです', '静かだ'], i: ['高いです', '高い'], noun: ['学生です', '学生だ'] },
  { label: 'Negative', na: ['静かじゃありません', '静かじゃない'], i: ['高くないです', '高くない'], noun: ['学生じゃありません', '学生じゃない'] },
  { label: 'Past', na: ['静かでした', '静かだった'], i: ['高かったです', '高かった'], noun: ['学生でした', '学生だった'] },
  { label: 'Past negative', na: ['静かじゃありませんでした', '静かじゃなかった'], i: ['高くなかったです', '高くなかった'], noun: ['学生じゃありませんでした', '学生じゃなかった'] },
  { label: 'Before a noun', na: ['静かな町', '静かな町'], i: ['高い山', '高い山'], noun: ['学生の時', '学生の時'] },
]
export const COPULA_HEAD = {
  na: { jp: '静か', reading: 'しずか', en: 'quiet (な-adjective)' },
  i: { jp: '高い', reading: 'たかい', en: 'expensive (い-adjective)' },
  noun: { jp: '学生', reading: 'がくせい', en: 'student (noun)' },
}
