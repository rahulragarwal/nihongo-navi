// Tatoeba is unvetted user content. Example sentences shown to beginners skip:
//   - anything sexual, slurs, death wishes, drugs, violence words (HARD lists), always;
//   - insults and crude words (SOFT lists), unless the word being illustrated is itself one;
//   - sentences tagged on Tatoeba as needing correction, unnatural, dialect, archaic, vulgar…
const HARD_JA = /セックス|性交|強姦|レイプ|売春|買春|ポルノ|エロ|おっぱい|ちんこ|ちんぽ|まんこ|陰茎|膣|射精|勃起|オナニー|自慰|死ね|死んじま|殺す|殺し|殺さ|殺せ|殺され|殺人|自殺|麻薬|覚醒剤|ヤク中|犯さ|犯され|淫|娼|ちくしょう|畜生|くそ|クソ|糞|てめえ|てめぇ|ぶっ殺|ぶち殺|ファック|キチガイ|気違い|きちがい|片輪|めくら|つんぼ|ニガー|土人|ホモ|レズ|変態|痴漢/
const SOFT_JA = /馬鹿|バカ|ばか|阿呆|アホ|あほう|間抜け|まぬけ|ブス|デブ|ハゲ|黙れ|うざ|ウザ|キモい|きもい|貴様|野郎|クズ|ろくでなし|ばばあ|ババア|じじい|ジジイ|うるせ|失せろ|消えろ|裸/
const HARD_EN = /\b(fuck\w*|shit\w*|bitch\w*|bastards?|cunts?|dicks?|cocks?|puss(y|ies)|whores?|sluts?|rap(e|ed|es|ing|ist)|sex\w*|porn\w*|naked|nude|kill(s|ed|ing|er)?|murder\w*|suicide|drugs?|cocaine|heroin|nigg\w*|fag\w*|retard\w*|pervert\w*|tits|boobs?)\b/i
const SOFT_EN = /\b(stupid|idiot\w*|moron\w*|fools?|foolish|dumb|ugly|shut up|damn\w*|hell|crap\w*|piss\w*|ass|asses|asshole\w*|jerks?|losers?|bloody|bugger\w*|wanker\w*)\b/i

/** Tatoeba tags that mean "don't show this to a learner as a model sentence". */
const BAD_TAG = /^@(?!please adopt)|^(old-fashioned|Classical Japanese \(Bungo\)|old kana|dialectal|dialect|Japanese dialects|Kansai dialect|Nagoya dialect|archaic|slang|Internet slang|vulgar|sexual|sexual content|possibly unnatural|unnatural|intentionally incorrect|not a sentence|possible copyright violation|offensive|insult|racist|violence|extra-long sentence)$/i

export const isBadTag = (tag) => BAD_TAG.test(tag)

/**
 * @param jp Japanese sentence
 * @param en English translation
 * @param word the word the sentence illustrates (its writings), so 馬鹿 can still get an example
 */
export function isUnsuitable(jp, en, word = []) {
  if (HARD_JA.test(jp) || HARD_EN.test(en)) return true
  if (SOFT_JA.test(jp) || SOFT_EN.test(en)) return !word.some((w) => SOFT_JA.test(w))
  return false
}
