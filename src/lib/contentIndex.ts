// Search over the app's own content: lessons, grammar patterns, particles, travel phrases
// and tools. The dictionary search (suggest.ts, DictView) finds words; this finds pages.
// Loaded on demand (it pulls in the grammar and travel data).
import { GRAMMAR } from '../data/grammar'
import { PARTICLES } from '../data/particles'
import { PHRASES } from '../data/phrases'
import { TRAVEL } from '../data/travel'

export type ContentKind = 'lesson' | 'grammar' | 'particle' | 'travel' | 'tool'

export type ContentHit = {
  kind: ContentKind
  /** Short label for the kind, shown as a tag. */
  tag: string
  title: string
  /** Japanese shown beside the title. */
  jp: string
  /** One line saying what is there. */
  sub: string
  href: string
}

/** A phrase with a hand-written translation (travel phrasebook and everyday phrases). */
export type PhraseHit = { jp: string; romaji: string; en: string }

type Item = ContentHit & {
  /** Exact-match terms: romaji keys, aliases. Lowercase. */
  keys: string[]
  /** Japanese terms that can be typed to find it. */
  jpKeys: string[]
  /** Lowercase words of title, keys and extra search words. */
  words: string[]
  /** Lowercase words of the description. */
  subWords: string[]
}

const wordsOf = (s: string) => s.toLowerCase().split(/[^a-z0-9']+/).filter(Boolean)
const JP = /[ぁ-ヿ一-鿿々]/
/** Words too common to search on. */
const STOP = new Set(['a', 'an', 'the', 'to', 'of', 'in', 'on', 'at', 'is', 'are', 'am', 'do', 'does', 'i', 'it', 'and', 'or', 'for', 'me', 'my', 'you', 'please'])

function item(kind: ContentKind, tag: string, title: string, jp: string, sub: string, href: string, more = '', jpKeys: string[] = []): Item {
  const keys = more.split(',').map((k) => k.trim().toLowerCase()).filter(Boolean)
  return {
    kind, tag, title, jp, sub, href, keys,
    jpKeys: [jp, ...jpKeys].filter((k) => JP.test(k) && !/\s/.test(k)),
    words: [...wordsOf(title), ...keys.flatMap(wordsOf)],
    subWords: wordsOf(sub),
  }
}

const lesson = (key: string, title: string, jp: string, sub: string, more = '', jpKeys: string[] = []) =>
  item('lesson', 'Lesson', title, jp, sub, `#/learn/${key}`, more, jpKeys)
const tool = (href: string, title: string, jp: string, sub: string, more = '') => item('tool', 'Tool', title, jp, sub, href, more)

// Titles and descriptions match components/learn/Learn.tsx and the More menu in App.tsx.
const LESSONS: Item[] = [
  lesson('hiragana', 'Hiragana & katakana', 'ひらがな', 'Every sound, tap to hear it', 'kana, alphabet, syllabary, characters, letters, sounds, dakuten, chart', ['カタカナ', 'かな', '仮名']),
  lesson('order', 'です & basic sentences', '語順', 'X は Y です, and the verb goes last', 'desu, word order, sentence structure, basic sentence, sov', ['です']),
  lesson('particles', 'Particles', '助詞', 'は が を に で and other particles', 'particle, wa, ga, wo, ni, de, markers, postpositions'),
  lesson('masu', 'ます verbs', 'ます形', 'Polite verbs: します, 食べます, 行きました', 'masu, polite verbs, masu form, mashita, masen, verb endings', ['ます', 'ません', 'ました']),
  lesson('numbers', 'Numbers & counters', '数字', 'Any number, and how to count things', 'number, counting, counter, count, digits, hitotsu, ichi ni san, age, price, money, yen', ['数', '一', '個', '枚', '本']),
  lesson('adjectives', 'Adjectives', '形容詞', 'い and な adjectives: 高い, 静か', 'adjective, i-adjective, na-adjective, describing, kunai, katta', ['い形容詞', 'な形容詞']),
  lesson('conjugation', 'て-form & conjugation', '活用', 'て-form and every other form of a verb', 'te form, te-form, conjugate, conjugation, verb forms, past tense, negative, nai form, ta form, potential, passive, causative, volitional, godan, ichidan, ru verbs, u verbs, irregular verbs, tense', ['て形', 'ない形', 'た形', '辞書形']),
  lesson('questions', 'Questions', '質問', 'Question words and how to ask', 'question, question words, who, where, when, why, which, nani, dare, doko, itsu, naze, dou, asking', ['何', '誰', 'どこ', 'いつ', 'なぜ', 'どう']),
  lesson('chunks', 'Set phrases', '決まり文句', 'Set phrases for daily life', 'phrases, greetings, expressions, daily life, itadakimasu, tadaima, okaeri, yoroshiku, otsukaresama, hello, goodbye', ['挨拶', 'あいさつ']),
  lesson('aizuchi', 'Aizuchi', '相槌', 'Sounds that show you are listening', 'listening sounds, fillers, back-channel, backchannel, un, hai, sou desu ne, naruhodo, reactions', ['あいづち']),
  lesson('keigo', 'Keigo', '敬語', 'Polite, honorific and humble speech', 'polite, politeness, honorific, humble, formal, respect, sonkeigo, kenjougo, teineigo, business japanese', ['尊敬語', '謙譲語', '丁寧語']),
  lesson('speak', 'Speak', '話す', 'Listen, shadow, record yourself', 'speaking, pronunciation, shadowing, record, microphone, listen'),
  lesson('travel', 'Travel phrases', '旅行', 'Stations, hotels, ordering, shopping, emergencies', 'travel, trip, tourist, phrasebook, holiday, vacation, survival'),
  lesson('grammar', 'Grammar patterns', '文法', 'たい, てもいい, たら, あげる/くれる and more', 'grammar, patterns, grammar points, structures, bunpou'),
  lesson('time', 'Time & dates', '日付', 'Days, months, clock times, last week', 'time, date, dates, day, days, month, months, week, weekday, clock, hour, minute, calendar, today, tomorrow, yesterday, year, birthday, oclock', ['時間', '曜日', '月', '日', '今日', '明日', '昨日', '時', '分']),
  lesson('katakana-extra', 'Katakana for foreign sounds', '外来語', 'ティ, ファ, ヴ and made-in-Japan English', 'loanwords, foreign words, gairaigo, wasei eigo, foreign names, katakana words', ['カタカナ語', '和製英語']),
  lesson('pitch', 'Pitch accent', 'アクセント', 'High and low: 箸 vs 橋', 'pitch, accent, intonation, tone, hashi, heiban, atamadaka, nakadaka, odaka', ['高低']),
  lesson('culture', 'Social rules', '文化', 'In-group, saying no, names, Kansai-ben', 'culture, manners, etiquette, uchi soto, refusing, apologising, names, san, kun, chan, sama, pronouns, dialect, kansai, osaka, suffixes', ['さん', 'くん', 'ちゃん', '様', '関西弁']),
  lesson('typing', 'Typing Japanese', '入力', 'Set up a keyboard, romaji input', 'typing, keyboard, ime, input, type japanese, flick, install keyboard', ['キーボード']),
]

const TOOLS: Item[] = [
  tool('#/revise', 'Flashcards', '復習', 'Spaced-repetition cards for kana, kanji and your words', 'flashcard, review, revise, revision, srs, spaced repetition, cards, memorise, memorize, anki, deck'),
  tool('#/practice', 'Quizzes', '練習', 'Games for particles, word order, listening, conjugation and numbers', 'quiz, practice, practise, exercise, exercises, game, games, test, drill, drills'),
  tool('#/words', 'My words', '単語帳', 'Words you saved, with export to Anki and CSV', 'saved words, bookmarks, vocabulary list, word list, favourites, favorites, export, csv, notebook'),
  tool('#/kanji/', 'Kanji explorer', '漢字', 'N5 to N1 kanji: meanings, readings, parts and stroke order', 'kanji, characters, jlpt, n5, n4, n3, n2, n1, radicals, stroke order, kanji list, joyo'),
  tool('#/write/', 'Writing practice', '書く', 'Trace or write kana and kanji; each stroke is checked', 'write, writing, handwriting, trace, stroke, draw, penmanship'),
  tool('#/read', 'Reader', '読む', 'Paste or photograph Japanese text and read it with help', 'read, reading, text, paste, article, ocr, photo, camera, scan, furigana, book'),
  tool('#/stats', 'Your stats', '記録', 'Streak, cards learned and time spent', 'stats, statistics, progress, streak, history, record, achievements, badges'),
  tool('#/print', 'Print worksheets', '印刷', 'Kana and kanji sheets to print and write on', 'print, worksheet, worksheets, pdf, paper, printable, sheet'),
  tool('#/tutor', 'AI tutor', '先生', 'Chat with a model that runs on your own device', 'ai, tutor, chat, teacher, conversation, ask, chatbot, sensei'),
  tool('#/book', 'Textbook companion', '教科書', 'Follow Minna no Nihongo lesson by lesson: grammar, practice and your words', 'minna no nihongo, minna, mnn, textbook, text book, book, syllabus, course, lesson, lessons, chapter, class'),
  tool('#/play', "Navi's Quest", 'クエスト', 'A 2-minute game that shows how the app works', 'quest, tour, game, intro, introduction, tutorial, start, beginner'),
  tool('#/help', 'Help: user manual', 'ヘルプ', 'How every part of the app works', 'help, manual, guide, faq, how to, instructions, about, support, offline, install, backup'),
  tool('#/credits', 'Credits & licences', '出典', 'The open dictionaries and data this app is built on', 'credits, licence, license, licences, sources, attribution, data'),
]

const GRAMMAR_ITEMS: Item[] = GRAMMAR.map((p) =>
  item('grammar', 'Grammar', p.meaning, p.pattern, '', `#/learn/grammar/${p.key}`, `${p.key}, ${JP.test(p.pattern) ? '' : p.pattern}, ${p.meaning.replace(/[/()…]/g, ',')}`,
    p.pattern.split(/\s*(?:\/|vs|&)\s*/).map((s) => s.replace(/[〜~\s]/g, '')).filter(Boolean)))

const PARTICLE_ITEMS: Item[] = PARTICLES.map((p) =>
  item('particle', 'Particle', p.role.replace(/"/g, ''), p.mark, '', '#/learn/particles', p.romaji, [p.mark]))

const TRAVEL_ITEMS: Item[] = TRAVEL.map((g) =>
  item('travel', 'Phrases', g.title, g.jp, g.blurb, `#/learn/travel/${g.key}`, g.key))

const ITEMS: Item[] = [...LESSONS, ...GRAMMAR_ITEMS, ...PARTICLE_ITEMS, ...TRAVEL_ITEMS, ...TOOLS]

/** A typed word matches a word of the item: equal, or a prefix when 3+ letters were typed. */
const hits = (typed: string, words: string[]) => words.some((w) => w === typed || (typed.length >= 3 && w.startsWith(typed)))

function score(it: Item, q: string, typed: string[]): number {
  if (JP.test(q)) {
    if (it.jpKeys.includes(q)) return 100
    // 〜たい is found by たい, 食べたい is not a search for the pattern page.
    if (q.length >= 2 && it.jpKeys.some((k) => k.startsWith(q))) return 70
    return 0
  }
  if (q.length < 2) return 0
  if (it.keys.includes(q)) return 100
  if (q.length < 3) return 0
  const title = it.title.toLowerCase()
  if (title.startsWith(q)) return 95
  if (it.keys.some((k) => k.startsWith(q))) return 85
  const content = typed.filter((w) => !STOP.has(w))
  if (!content.length) return 0
  if (content.every((w) => hits(w, it.words))) return 75
  if (content.every((w) => hits(w, it.words) || hits(w, it.subWords))) return 50
  return 0
}

/** Lessons, grammar patterns, particles, phrase groups and tools that match what was typed. */
export function searchContent(input: string, max = 3): ContentHit[] {
  const q = input.trim().toLowerCase().replace(/[?!.。？！]+$/, '')
  if (!q || q.length > 40) return []
  const typed = wordsOf(q)
  // 'lesson 14', 'mnn 14', 'chapter 14': that lesson of the textbook companion.
  const les = q.match(/^(?:lesson|chapter|mnn|minna|l)\s*(\d{1,2})$/)
  if (les && +les[1] >= 1 && +les[1] <= 50) {
    return [{ kind: 'tool', tag: 'Textbook', title: `Lesson ${+les[1]}`, jp: '教科書', sub: 'Minna no Nihongo companion', href: `#/book/${+les[1]}` }]
  }
  return ITEMS
    .map((it, i) => ({ it, s: score(it, q, typed), i }))
    .filter((x) => x.s > 0)
    // Matches on the description alone are only shown when nothing matched by name.
    .filter((x, _, all) => x.s > 50 || !all.some((y) => y.s > 50))
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .slice(0, max)
    .map(({ it }) => ({ kind: it.kind, tag: it.tag, title: it.title, jp: it.jp, sub: it.sub, href: it.href }))
}

const ALL_PHRASES: (PhraseHit & { enWords: string[]; key: string })[] = (() => {
  const seen = new Set<string>()
  const out: (PhraseHit & { enWords: string[]; key: string })[] = []
  const add = (jp: string, romaji: string, en: string) => {
    if (seen.has(jp)) return
    seen.add(jp)
    out.push({ jp, romaji, en, enWords: wordsOf(en), key: romaji.toLowerCase().replace(/[^a-z]/g, '') })
  }
  for (const p of PHRASES) add(p.jp, p.romaji, p.en)
  for (const g of TRAVEL) for (const p of g.phrases) add(p.jp, p.romaji, p.en)
  return out
})()

/**
 * Phrases with a hand-written translation that match English words ("where toilet", "how much")
 * or the start of their romaji ("sumima"). Best match first.
 */
export function searchPhrases(input: string, max = 3): PhraseHit[] {
  const q = input.trim().toLowerCase()
  if (q.length < 3 || q.length > 60 || JP.test(q)) return []
  const typed = wordsOf(q)
  const content = typed.filter((w) => !STOP.has(w))
  const key = q.replace(/[^a-z]/g, '')
  const found: { p: PhraseHit; s: number }[] = []
  for (const p of ALL_PHRASES) {
    let s = 0
    if (key.length >= 5 && p.key.startsWith(key)) s = 100
    else if (content.length && content.every((w) => hits(w, p.enWords))) {
      // More of the phrase's own words covered = closer match.
      const own = p.enWords.filter((w) => !STOP.has(w)).length || 1
      s = 40 + Math.round(50 * Math.min(1, content.length / own))
    }
    if (s) found.push({ p: { jp: p.jp, romaji: p.romaji, en: p.en }, s })
  }
  return found.sort((a, b) => b.s - a.s || a.p.en.length - b.p.en.length).slice(0, max).map((x) => x.p)
}
