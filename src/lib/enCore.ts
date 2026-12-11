// Everyday English → Japanese for beginners: the word a textbook would teach first.
// Used to rank English search results (dog → 犬, not 戌) and to build simple sentences.
import type { WordType } from './conjugate'

export type CoreNoun = { jp: string; kana: string }
export type CoreVerb = CoreNoun & { type: WordType; past: string[]; third?: string; place?: 'に' | 'で'; obj?: 'を' | 'に' }

const N = (s: string): Record<string, CoreNoun> =>
  Object.fromEntries(s.trim().split(/\s*;\s*/).map((x) => {
    const [en, jp, kana] = x.split(/\s*[=,]\s*/)
    return [en, { jp, kana: kana ?? jp }]
  }))

/** Nouns and pronouns. */
export const NOUNS: Record<string, CoreNoun> = N(`
dog=犬,いぬ; cat=猫,ねこ; teacher=先生,せんせい; student=学生,がくせい; station=駅,えき; school=学校,がっこう; book=本,ほん;
water=水,みず; tea=お茶,おちゃ; green tea=お茶,おちゃ; coffee=コーヒー; milk=牛乳,ぎゅうにゅう; beer=ビール; sake=お酒,おさけ; alcohol=お酒,おさけ;
sushi=寿司,すし; rice=ご飯,ごはん; meal=ご飯,ごはん; bread=パン; meat=肉,にく; fish=魚,さかな; egg=卵,たまご; fruit=果物,くだもの; apple=りんご;
vegetable=野菜,やさい; vegetables=野菜,やさい; food=食べ物,たべもの; drink=飲み物,のみもの; breakfast=朝ご飯,あさごはん; lunch=昼ご飯,ひるごはん; dinner=晩ご飯,ばんごはん;
friend=友達,ともだち; friends=友達,ともだち; family=家族,かぞく; mother=母,はは; father=父,ちち; mom=お母さん,おかあさん; dad=お父さん,おとうさん;
child=子供,こども; children=子供,こども; person=人,ひと; people=人,ひと; man=男の人,おとこのひと; woman=女の人,おんなのひと; doctor=医者,いしゃ;
house=家,いえ; home=家,うち; room=部屋,へや; toilet=トイレ; bathroom=トイレ; restroom=トイレ; hospital=病院,びょういん; bank=銀行,ぎんこう;
shop=店,みせ; store=店,みせ; restaurant=レストラン; hotel=ホテル; airport=空港,くうこう; library=図書館,としょかん; park=公園,こうえん; post office=郵便局,ゆうびんきょく;
company=会社,かいしゃ; office=会社,かいしゃ; work=仕事,しごと; job=仕事,しごと; university=大学,だいがく; class=クラス; japan=日本,にほん; japanese=日本語,にほんご;
english=英語,えいご; tokyo=東京,とうきょう; train=電車,でんしゃ; bus=バス; car=車,くるま; taxi=タクシー; bicycle=自転車,じてんしゃ; bike=自転車,じてんしゃ; plane=飛行機,ひこうき;
ticket=切符,きっぷ; money=お金,おかね; phone=電話,でんわ; smartphone=スマホ; computer=パソコン; television=テレビ; tv=テレビ; movie=映画,えいが; film=映画,えいが;
music=音楽,おんがく; song=歌,うた; letter=手紙,てがみ; newspaper=新聞,しんぶん; magazine=雑誌,ざっし; picture=写真,しゃしん; photo=写真,しゃしん; homework=宿題,しゅくだい;
pen=ペン; pencil=鉛筆,えんぴつ; bag=かばん; umbrella=傘,かさ; shoes=靴,くつ; clothes=服,ふく; key=鍵,かぎ; watch=時計,とけい; clock=時計,とけい; desk=机,つくえ; chair=椅子,いす;
door=ドア; window=窓,まど; name=名前,なまえ; time=時間,じかん; day=日,ひ; today=今日,きょう; tomorrow=明日,あした; yesterday=昨日,きのう; morning=朝,あさ; night=夜,よる;
weather=天気,てんき; rain=雨,あめ; snow=雪,ゆき; sea=海,うみ; mountain=山,やま; river=川,かわ; flower=花,はな; tree=木,き; bird=鳥,とり; horse=馬,うま;
hand=手,て; eye=目,め; head=頭,あたま; mouth=口,くち; stomach=お腹,おなか; country=国,くに; city=町,まち; town=町,まち; road=道,みち; map=地図,ちず; menu=メニュー;
i=私,わたし; me=私,わたし; you=あなた; he=彼,かれ; she=彼女,かのじょ; we=私たち,わたしたち; they=彼ら,かれら; this=これ; that=それ; it=それ; everyone=みんな;
game=ゲーム; sport=スポーツ; sports=スポーツ; soccer=サッカー; tennis=テニス; piano=ピアノ; guitar=ギター; english class=英語の授業,えいごのじゅぎょう; test=テスト; exam=試験,しけん;
`)

const V = (s: string): Record<string, CoreVerb> =>
  Object.fromEntries(s.trim().split(/\s*;\s*/).map((x) => {
    const [en, jp, kana, type, past, extra] = x.split(/\s*,\s*/)
    const v: CoreVerb = { jp, kana, type: type as WordType, past: past.split('/') }
    if (extra === 'に' || extra === 'で') v.place = extra
    if (extra === 'obj-に') v.obj = 'に'
    return [en, v]
  }))

/** Verbs: dictionary form, type, English past forms, and the particle for "to X" (行く → に). */
export const VERBS: Record<string, CoreVerb> = V(`
eat, 食べる, たべる, ichidan, ate; drink, 飲む, のむ, godan, drank; go, 行く, いく, godan, went, に; come, 来る, くる, kuru, came, に;
return, 帰る, かえる, godan, returned, に; go home, 帰る, かえる, godan, went home, に; see, 見る, みる, ichidan, saw; watch, 見る, みる, ichidan, watched;
look, 見る, みる, ichidan, looked; buy, 買う, かう, godan, bought; read, 読む, よむ, godan, read; write, 書く, かく, godan, wrote; listen, 聞く, きく, godan, listened;
hear, 聞く, きく, godan, heard; study, 勉強する, べんきょうする, suru, studied; sleep, 寝る, ねる, ichidan, slept; play, 遊ぶ, あそぶ, godan, played;
meet, 会う, あう, godan, met, obj-に; speak, 話す, はなす, godan, spoke; talk, 話す, はなす, godan, talked; learn, 習う, ならう, godan, learned/learnt;
make, 作る, つくる, godan, made; cook, 作る, つくる, godan, cooked; use, 使う, つかう, godan, used; wait, 待つ, まつ, godan, waited; swim, 泳ぐ, およぐ, godan, swam;
work, 働く, はたらく, godan, worked; rest, 休む, やすむ, godan, rested; live, 住む, すむ, godan, lived, に; walk, 歩く, あるく, godan, walked;
run, 走る, はしる, godan, ran; understand, わかる, わかる, godan, understood; know, 知る, しる, godan, knew; take, 取る, とる, godan, took;
call, 電話する, でんわする, suru, called, obj-に; wake up, 起きる, おきる, ichidan, woke up; get up, 起きる, おきる, ichidan, got up; open, 開ける, あける, ichidan, opened;
close, 閉める, しめる, ichidan, closed; teach, 教える, おしえる, ichidan, taught; forget, 忘れる, わすれる, ichidan, forgot; travel, 旅行する, りょこうする, suru, travelled/traveled;
do, する, する, suru, did; clean, 掃除する, そうじする, suru, cleaned; shop, 買い物する, かいものする, suru, shopped; sing, 歌う, うたう, godan, sang; wash, 洗う, あらう, godan, washed
`)

/** "Third person" -s forms and -ing are found by stripping endings. */
export function verbFor(word: string): { verb: CoreVerb; past: boolean } | null {
  const w = word.toLowerCase()
  if (VERBS[w]) return { verb: VERBS[w], past: false }
  for (const v of Object.values(VERBS)) if (v.past.includes(w)) return { verb: v, past: true }
  for (const stem of [w.replace(/ies$/, 'y'), w.replace(/es$/, ''), w.replace(/s$/, '')]) if (VERBS[stem]) return { verb: VERBS[stem], past: false }
  return null
}

/** Time words: Japanese, and whether they point to the past. */
export const TIMES: Record<string, { jp: string; kana: string; past?: boolean }> = {
  yesterday: { jp: '昨日', kana: 'きのう', past: true }, today: { jp: '今日', kana: 'きょう' }, tomorrow: { jp: '明日', kana: 'あした' },
  'every day': { jp: '毎日', kana: 'まいにち' }, 'everyday': { jp: '毎日', kana: 'まいにち' }, now: { jp: '今', kana: 'いま' },
  'last week': { jp: '先週', kana: 'せんしゅう', past: true }, 'next week': { jp: '来週', kana: 'らいしゅう' }, 'this morning': { jp: '今朝', kana: 'けさ' },
  tonight: { jp: '今晩', kana: 'こんばん' }, 'last year': { jp: '去年', kana: 'きょねん', past: true }, 'next year': { jp: '来年', kana: 'らいねん' },
  'every morning': { jp: '毎朝', kana: 'まいあさ' }, 'last night': { jp: '昨日の夜', kana: 'きのうのよる', past: true }, often: { jp: 'よく', kana: 'よく' },
  sometimes: { jp: '時々', kana: 'ときどき' }, always: { jp: 'いつも', kana: 'いつも' },
}

/** States people say about themselves; several are idioms, not word-for-word. */
export const STATES: Record<string, { jp: string; kana: string; note?: string }> = {
  hungry: { jp: 'お腹がすきました', kana: 'おなかがすきました', note: 'Closest natural phrase: literally "my stomach has become empty".' },
  thirsty: { jp: '喉が渇きました', kana: 'のどがかわきました', note: 'Closest natural phrase: literally "my throat has become dry".' },
  tired: { jp: '疲れました', kana: 'つかれました', note: 'Said in the past form: "I have got tired".' },
  sleepy: { jp: '眠いです', kana: 'ねむいです' },
  busy: { jp: '忙しいです', kana: 'いそがしいです' },
  fine: { jp: '元気です', kana: 'げんきです', note: 'For "I\'m fine (healthy)". For "it\'s OK / no problem" say 大丈夫です.' },
  well: { jp: '元気です', kana: 'げんきです' },
  ok: { jp: '大丈夫です', kana: 'だいじょうぶです' }, okay: { jp: '大丈夫です', kana: 'だいじょうぶです' },
  sick: { jp: '具合が悪いです', kana: 'ぐあいがわるいです', note: 'Closest natural phrase: literally "my condition is bad".' },
  ill: { jp: '具合が悪いです', kana: 'ぐあいがわるいです', note: 'Closest natural phrase: literally "my condition is bad".' },
  cold: { jp: '寒いです', kana: 'さむいです' }, hot: { jp: '暑いです', kana: 'あついです' },
  happy: { jp: '嬉しいです', kana: 'うれしいです' }, sad: { jp: '悲しいです', kana: 'かなしいです' },
  bored: { jp: '退屈です', kana: 'たいくつです' }, full: { jp: 'お腹がいっぱいです', kana: 'おなかがいっぱいです', note: 'Literally "my stomach is full".' },
  lost: { jp: '道に迷いました', kana: 'みちにまよいました', note: 'Literally "I lost my way".' },
}
