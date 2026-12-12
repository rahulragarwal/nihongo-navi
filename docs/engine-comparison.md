# Sentence engines: what each one gets wrong

Internal note, not part of the app and not deployed. Written 2026-12-12.

The app can split a typed sentence into words with three engines, chosen in Settings → Sentence engine:

1. **Built-in rules**: the app's own splitter and verb tables (`src/lib/segment.ts`, `deinflect.ts`).
2. **Dictionary analyser**: kuromoji with the IPADIC dictionary, running in the browser (`src/lib/kuro.ts`).
3. **On-device AI model**: the tutor's language model through WebLLM (`src/lib/modelEngine.ts`).

Whatever the engine, every word is then looked up in the app's dictionary and given its job in the sentence by the same code (`src/lib/sentence.ts`). So some mistakes belong to an engine and some to that shared step.

## How this was tested

- **Textbook set:** the 169 example sentences of the textbook companion (lessons 1–50).
- **Hard set:** 65 sentences written to probe known weak spots: words with two readings, all-kana text, N2–N1 grammar, casual contractions, names, numbers, passive and honorific forms, romaji.
- Rules and dictionary analyser ran on every sentence. The model ran on a sample of 48 (every sixth textbook sentence and every third hard one) because it takes 2–15 seconds a sentence.
- The model was tested in headless Chrome on this PC's Intel GPU; nothing was tested on a phone.
- **The judge was Claude reading each breakdown, not a Japanese speaker.** A sentence counts as wrong when a learner would be taught something false: a wrong split, a wrong word, a wrong reading or a wrong grammar label. Clumsy but true output is not counted.
- Raw outputs are in the session scratch folder (`cmp-book.txt`, `cmp-hard.txt`, `cmp-model-*.txt`); they are not kept in the repo.

## Result in one table

| | Built-in rules | Dictionary analyser | On-device model (Qwen 2.5 1.5B) |
|---|---|---|---|
| Textbook set, sentences with an error | 26 of 169 (15%) | 4 of 169 (2%) | see section 4 |
| Hard set, sentences with an error | 27 of 60 (45%) | 10 of 60 (17%) | see section 4 |
| Romaji and kana typed with spaces | reads them | hands them to the rules | hands them to the rules |
| Download | none | 18 MB once | about 1 GB once, needs WebGPU |
| Time per sentence | under 0.1 s | under 0.1 s after loading | 2–15 s |

The five romaji and spaced-kana sentences of the hard set are left out of the hard-set counts, because only the rules read them.

The dictionary analyser is now the default engine. Its numbers are after a second round of fixes on 12 December 2026 (before that round: 8 of 169 and 18 of 60); the sentences fixed in that round are marked "fixed" in sections 2 and 3.

Both engines were improved during this test (the numbers above are after those fixes). Before the fixes the rules were wrong on about 40 of the 169 textbook sentences.

## 1. Wrong because of the built-in rules

The rules pick the split with the fewest dictionary words and look at one word at a time. They have no idea which reading or which word is likely.

**Names are not in the dictionary, so they are cut into kanji**
- 田中さんは先生じゃありません。 → 田 "rice field" + 中 "inside". Same in every sentence with 田中 (5 in the textbook set).
- 温泉なら、箱根がいいですよ。 → 箱 "box" + 根 "root".
- 山田太郎は東京に住んでいる。 → not read at all.

**A wrong cut that happens to be made of real words**
- 荷物を持ちましょうか。 → 持ち "holding" + ましょうか.
- 急げば、間に合います。 → 間 + に + 合います "come together" (should be 間に合います "be in time").
- 用事があるので、お先に失礼します。 → 用 + 事がある.
- 私はコーヒーにします。 → にし "west" + ます "to increase".
- 田中さんは来週出張すると言いました。 → 出張 + すると "and then".
- この問題は難しすぎて、誰にも解けない。 → 難 "difficulty" + しすぎて.
- 全然わかんない。 → わ + かんない "inside a library".
- 急がば回れ。 → 急 "sudden" + が + ば "place" + 回れ.

**Verb forms the tables don't know, so the ending is looked up as a word**
- 休みの日は掃除したり、買い物したりします。 → り "advantage", ます "to increase".
- 先生が推薦状を書いてくださいました。 → ました "to increase".
- 社長は会議室にいらっしゃいます。 → ます "to increase".
- 明日は来なくてもいいです。 → 来 read らい "next (year)".
- 彼が来ようが来るまいが、会議は予定どおり行う。 → 来 "next", ようが "Western painting".
- どうして遅れたんですか。 → 遅れ "delay" + たん "single".
- (fixed) 今にも雨が降りそうです。 / 雨が降りそうだ。 / バスを降りそうになった。 → 降り read くだり "down-train".
- 天気予報によると、明日は雪だそうです。 → だそう read as 出そう "let's take out".
- そんな失礼なことを言われたら、怒らざるを得ない。 → 言 + われたら "if it breaks"; the ending is not read.
- あの映画を見て、泣かずにはいられなかった。 / 彼女は泣かんばかりに頼んだ。 / ここに入るべからず。 / 子供の時、嫌いな野菜を食べさせられた。 → part or all of the sentence is not read.

**One fixed meaning for a particle, whatever comes before it**
- ビールは飲みますが、ワインは飲みません。 → が shown as the subject marker; here it is "but".
- この店は安いし、おいしいし、よく来ます。 → し shown as "Mr; Mrs"; here it is "and" (listing reasons).
- このボタンを押すと、お釣りが出ます。 → と shown as "and"; here it is "when / if".
- このはさみは花を切るのに使います。 → のに shown as "although"; here it is "for (cutting)".
- 暇なとき、音楽を聞きます。 → な shown as "huh"; here it links the adjective to the noun.

**A kanji with two readings: the rules always take the same one**
- ここに車を止めないでください。 / 車を止めてください。 → やめ "give up"; here it is とめ "park, stop". (The analyser has the opposite fault: see section 3.)
- 会議を行った。 → いった "went"; here it is おこなった "held". (The analyser gets this right.)

## 2. Wrong because of the dictionary analyser

The analyser was trained on newspaper text. It is strong where there are kanji and weak in long runs of kana, and it decides each word from its neighbours only, not from the meaning of the sentence.

**Kana runs cut in the wrong place**
- (fixed) 日本にどのくらいいますか。 → どの + くらいいます "to receive a blow" (should be どのくらい + います).
- (fixed) 駅への道を教えていただけませんか。 → 教えていた + だけ "only" + ません (should be 教えて + いただけません).
- (fixed) 明日休ませていただけませんか。 → the same mistake.
- にわにはにわにわとりがいる → に + わに + は "tooth" + ….
- すもももももももものうち → す "nest" + もも + も + ….
- わたしはまいにちにほんごをべんきょうしています → nonsense (まい "dance", ち, ほん "dig"). The app now sends all-kana sentences to the rules when the rules understand every word, so this one is no longer shown to the user; the two tongue-twisters above still fail in both engines.

**The wrong verb or reading where only the meaning decides**
- 今にも雨が降りそうです。 / 雨が降りそうだ。 → read as おりそう "about to get off" (降りる); with rain it is ふりそう (降る).
- (fixed) 雨にもかかわらず、大勢の人が集まった。 → cut into に + も + かかわらず "to be involved"; the set phrase にもかかわらず "in spite of" is lost. (The rules get this one right.)
- (fixed) この魚は生で食べられる。 / 電車が遅れたせいで、… → で is taken as a form of だ "is … and"; here it is the particle.

**Set grammar it cuts into literal pieces**
- (fixed) 彼女は歌が上手なだけでなく、ダンスも上手だ。 → だけ + でなく; "not only" is lost. (The rules get this one right.)
- 急がば回れ。 → one lump with the meaning "to hurry".
- (fixed) 本日をもって閉店いたします。 → をもって is shown only as "particle".

**Compounds missing from the app's dictionary**
- 先生が推薦状を書いてくださいました。 → 推薦 + 状 "form; shape" (the word is "letter of recommendation").

## 3. Wrong in both: the engine is not the cause

These need the meaning of the whole sentence, or come from the shared lookup step. A different splitter does not fix them.

**Two readings, decided by context**
- 窓が開いています。 → ひらいています; with a window it is あいています.
- このカレーは辛いです。 → つらい "painful"; with curry it is からい "spicy".
- 止める: the rules always read やめる and the analyser always reads とめる. So 車を止めてください is wrong in the rules, and たばこを止めました is wrong in the analyser.
- 夜の公園は人気がない。 → にんき "popularity"; here it is ひとけ "sign of people" (that word is also missing from the app's dictionary).
- 四月一日に入学式があります。 → いちにち "one day"; as a date it is ついたち.
- 今日は、田中さん。 → the analyser reads "today"; it is the greeting こんにちは. (The rules get the greeting right but cut 田中 in two.)

**The same form with two meanings**
- このお寺は五百年前に建てられました。 → labelled "can"; it is the passive "was built".
- 部長はもう帰られました。 / 先生は明日来られます。 → labelled passive or "can"; it is the respectful form.

**One meaning chosen from several**
- 肉と魚とどちらが好きですか。 → the first と is shown as "with"; it is "and".
- (fixed) 約束したのだから、行かないわけにはいかない。 → わけにはいかない read word by word; "cannot very well not go" is lost.
- (fixed) これは京都ならではの料理だ。 → なら + では; ならでは "unique to" is lost.
- 失礼極まりない態度だ。 → 極まり read きまり "rule"; the word is きわまりない "extremely".

**Fixed during this test** (they were wrong in both engines before): あげました shown as "to raise", あまり as "remainder", どうして as "how", とおり as "street", あと as "behind", せい as "system", 駅の前 read ぜん, 何時 read いつ, the quote mark と before 書く and 申す, な after a plain verb ("don't").

**Both readings are valid; the engines just differ**
- きょうはいしゃにいく → rules: 今日 + 歯医者 "dentist"; analyser: 今日は + 医者 "doctor".
- ここではきものをぬいでください → rules: 履物 "footwear"; analyser: 着物 "kimono".

## 4. The on-device AI model

Two of the tutor's models were run on a sample of 49 sentences (29 textbook, 20 hard): Qwen 2.5 1.5B (the recommended one) and Gemma 2 2B Japanese. Each sentence took 3 to 11 seconds on this PC.

**Unchecked, the small models cannot do this job.** Qwen's raw answers on the 49 sentences:
- 17 changed the sentence (added, dropped or rewrote characters);
- 17 returned the whole sentence as one "word";
- 1 matched the rules' split and none matched the analyser's.

Typical raw output:
- 私は学生です。 → 私は "particle" + 学生です "copula".
- 東京は大阪より大きいです。 → the whole sentence as one particle.
- 富士山は高い山です。 → one piece, with the reading とやかに.
- 箱の中に手紙や写真があります。 → 箱の中に "particle" + 手紙や (reading てつじゆう) + 写真があります "copula".

**So the app checks every piece and throws the answer away when it fails.** A model answer is kept only if the pieces add up to the sentence exactly, each word is a dictionary word or a form the verb tables can prove, and at most one piece in five is unknown. Otherwise the built-in rules take over and the page says so.

With those checks:

| | Qwen 2.5 1.5B | Gemma 2 2B Japanese |
|---|---|---|
| Answers thrown away, rules used instead | 45 of 49 | 45 of 49 |
| Answers kept | 4 | 4 |
| Kept and right | 2 | 2 |
| Kept and wrong | 2 | 2 |

Kept and wrong:
- どうして遅れたんですか。 (Qwen) → どうして and んですか labelled as particles. The particle check was tightened to a fixed list after this run; that change has not been re-run.
- 四月一日に入学式があります。 (Qwen) → があります left as one unknown piece.
- 今日は早く帰ったほうがいいです。 (Gemma) → 今日は read as the greeting こんにちは.
- 今日は、田中さん。 (Gemma) → 田中 cut into 田 + 中.

In practice this engine is the built-in rules with a 3–11 second wait, and it adds a few errors of its own. A model that could do this well is far larger than a phone can run; it would have to be a hosted model, which the no-backend decision rules out.

## What this says about the three

- **Dictionary analyser** is the most accurate on normally written sentences (5% wrong on the textbook set against 15%), and it now hands romaji, spaced kana and all-kana text to the rules, which are better there.
- **Built-in rules** remain necessary for romaji and kana input, and are the fallback for everything.
- **On-device model** adds nothing at the sizes a browser can run.
- About a fifth of the hard set (12 of 60) is wrong in both real engines for reasons no splitter fixes: readings and meanings that depend on the whole sentence. Those are the cases the checked sentence bank is for: a sentence stored with a verified breakdown does not need to be analysed at all.


## Sentence bank audit (12 December 2026)

180 of 300 randomly sampled bank records were read by hand (no native reviewer). A record counts as wrong if any word in it has a wrong split, a wrong reading or a meaning that is plainly the wrong sense.

| Source | Records read | With a fault | Share |
|---|---|---|---|
| Aozora Bunko (no English) | about 90 | about 22 | about 1 in 4 |
| Tatoeba | about 75 | about 4 | about 1 in 20 |
| KFTT, Common Voice | about 15 | 1 | too few to say |
| All | 180 | 27 | 15% |

Typical faults: old or unusual spellings (可怪しい split as 可 + 怪しい, 讃めた read さんめ, 恥かしがり read はじかしがり, 二三度 read にじゅうさんど), runs of kana cut in the wrong place (本だなで as 本 + だ + な + で, おほほほどうぞ), particles labelled "is" (声で), and wrong senses (なぞ "riddle" in 俺なぞ, よれば "to approach" in によれば, お師匠さま marked as a name).

The Japanese text itself is the source's own and is not affected. Counted per word, about 98% of words are right; counted per sentence, the bank is at about 85%, below the 99% target.

## Sentence bank after the stricter gate (12 December 2026, second build)

The build now also requires a second analyser (Lindera + UniDic) to agree on word boundaries, readings and words, checks Aozora readings against the furigana printed in the book, and rejects instead of repairing. Result: 222,596 sentences stored (was 256,847), 142 MB.

130 records of a fresh random sample were read by hand.

| Source | Stored | Records read | With a fault | Fully correct |
|---|---|---|---|---|
| Aozora Bunko (no English) | 115,795 | 70 | 11 | about 84% (was about 75%) |
| Tatoeba | 98,087 | 60 | 2 | about 97% (was about 95%) |
| Whole bank (weighted) | 222,596 | | | about 90% (was about 85%) |

Wrong splits and wrong readings are now rare. What is left is almost all one kind of fault: a word shown with the wrong sense where there is no English translation to check against (こぶし "fist" for the magnolia, わき "armpit" for "beside", 番 "number" in 番をする "keep watch", どんどん "drumming" for "rapidly").

**Review pilot.** Two language models were given the same 137 records with instructions to flag only what would teach a learner something wrong. The smaller model flagged 13, all of them real faults. The mid-size model flagged 21: 11 of the 13 found by hand, plus real faults the hand audit had missed (二人入れる read いれる for はいれる, 機関 "engine" for "organs"), and two or three debatable ones. A review pass of this kind is what would remove the wrong-sense faults.

## Sentence bank after the model review (12 December 2026, third build)

All 116,418 stored sentences with no English translation were read by a language model (777 batches of 150); 14,424 (12.4%) were flagged and are no longer stored. Result: 208,638 sentences (Aozora 101,416, Tatoeba 98,552, KFTT 8,092, Common Voice 578), 132 MB. The build also writes the commonest usage patterns of each word (public/bank/u/).

130 records of a fresh random sample were read by hand, more strictly than in the earlier audits (any wrong sense of any word counts).

| Source | Records read | With a fault | Fully correct |
|---|---|---|---|
| Aozora (reviewed) | 70 | 5 | about 93% |
| Tatoeba (not reviewed) | 60 | 8 | about 87% |

With samples this small each figure is uncertain by about ±6 points. The Tatoeba faults are the same kind the review removed from Aozora: wrong senses (刻む "to mince" for "engrave", 三男 "three sons" for "third son", まるで "as if" for "completely"), one wrong reading (行って read おこなって), one glued pair (毎日ピアノ), and 少しも split into 少し + も. The earlier Tatoeba figure (about 97%) came from a more lenient reading.
