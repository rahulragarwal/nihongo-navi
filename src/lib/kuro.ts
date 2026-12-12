// The "dictionary analyser" sentence engine: kuromoji (IPADIC) running in the browser.
// The script and its 18 MB dictionary live in public/kuromoji (scripts/copy-kuromoji.mjs) and are
// fetched only when this engine is chosen in Settings.
import type { Piece } from './engine'

export type KToken = {
  surface_form: string
  pos: string
  pos_detail_1: string
  pos_detail_2: string
  conjugated_type: string
  conjugated_form: string
  basic_form: string
  reading?: string
}
type Tokenizer = { tokenize(text: string): KToken[] }
type Kuromoji = { builder(o: { dicPath: string }): { build(cb: (err: unknown, t: Tokenizer) => void): void } }

let ready: Promise<Tokenizer> | null = null

/** Load the analyser once. Rejects when the files can't be fetched (offline on first use). */
export function loadKuro(): Promise<Tokenizer> {
  ready ??= new Promise<Tokenizer>((resolve, reject) => {
    const base = `${import.meta.env.BASE_URL}kuromoji/`
    const build = () => (window as unknown as { kuromoji: Kuromoji }).kuromoji.builder({ dicPath: `${base}dict/` })
      .build((err, t) => (err ? reject(err instanceof Error ? err : new Error(String(err))) : resolve(t)))
    if ((window as unknown as { kuromoji?: Kuromoji }).kuromoji) return build()
    const s = document.createElement('script')
    s.src = `${base}kuromoji.js`
    s.onload = build
    s.onerror = () => reject(new Error('The dictionary analyser could not be downloaded'))
    document.head.appendChild(s)
  })
  ready.catch(() => { ready = null })
  return ready
}

const toHira = (s: string) => s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
const KANJI = /[㐀-鿿々]/

type Kind = 'mark' | 'particle' | 'copula' | 'verb' | 'adj' | 'noun' | 'naadj' | 'adv' | 'prenoun' | 'conj' | 'interj' | 'prefix' | 'other'
type Chunk = { kind: Kind; tokens: KToken[] }

const ATTACH_TE = new Set(['て', 'で', 'ば', 'ちゃ', 'じゃ', 'たり', 'だり', 'ながら', 'つつ'])
const PREDICATE = new Set<Kind>(['verb', 'adj'])
const isCopula = (t: KToken) => t.pos === '助動詞' && (t.conjugated_type === '特殊・デス' || t.conjugated_type === '特殊・ダ')
const NO_MERGE = new Set(['代名詞', '副詞可能', '非自立', '数', '接尾'])

/**
 * Group tokens into the words a learner sees: a verb or adjective with everything that conjugates
 * it (食べ + まし + た), a noun with its suffix (田中 + さん), numbers with their counter.
 * Particles stay one token each, and です / だ after a noun or adjective is its own word.
 * (The build uses the same idea in scripts/lib/segment.mjs.)
 */
function chunk(tokens: KToken[]): Chunk[] {
  const chunks: Chunk[] = []
  const push = (kind: Kind, t: KToken) => { chunks.push({ kind, tokens: [t] }) }
  for (const t of tokens) {
    const c = chunks.at(-1)
    const ck = c?.kind
    const lt = c?.tokens.at(-1)
    const add = (kind?: Kind) => { c!.tokens.push(t); if (kind) c!.kind = kind }
    switch (t.pos) {
      case '記号': push(t.pos_detail_1 === 'アルファベット' ? 'noun' : 'mark', t); break
      case '助詞':
        if (c && t.pos_detail_1 === '接続助詞' && ATTACH_TE.has(t.surface_form) && PREDICATE.has(ck!)) add()
        else if (c && t.pos_detail_1 === '副詞化' && ck === 'noun') add('adv') // 静か + に
        else push('particle', t)
        break
      case '助動詞':
        if (c && isCopula(t) && (ck === 'noun' || ck === 'adj' || ck === 'naadj')) {
          if (ck === 'noun' && t.conjugated_form === '体言接続' && lt!.pos_detail_1 === '形容動詞語幹') add('naadj') // 静か + な
          else if (ck === 'adj' && t.surface_form !== 'です') add() // 高い + だろ(う)
          else push('copula', t)
        } else if (c && ck === 'copula' && lt!.pos === '助動詞') add() // でし + た, だっ + た, だろ + う
        else if (c && t.surface_form === 'です' && PREDICATE.has(ck!) && (lt!.pos === '形容詞' || /^(たい|ない|らしい)$/.test(lt!.basic_form))) push('copula', t) // 見たい + です, 書きやすい + です
        else if (c && (PREDICATE.has(ck!) || ck === 'interj')) add()
        else push('copula', t)
        break
      case '動詞':
        if (c && (t.pos_detail_1 === '非自立' || t.pos_detail_1 === '接尾') && PREDICATE.has(ck!)) add()
        else if (c && t.basic_form === 'する' && ck === 'noun' && lt!.pos_detail_1 === 'サ変接続') add('verb')
        else if (ck === 'prefix') add('verb')
        else push('verb', t)
        break
      case '形容詞':
        if (c && (t.pos_detail_1 === '非自立' || t.pos_detail_1 === '接尾' || t.basic_form === 'ない') && PREDICATE.has(ck!)) add()
        else if (ck === 'prefix') add('adj')
        else push('adj', t)
        break
      case '名詞': {
        const d = t.pos_detail_1
        if (c && d === '接尾' && (ck === 'noun' || ck === 'verb')) add(ck === 'verb' && t.pos_detail_2 === '助動詞語幹' ? undefined : 'noun') // 田中+さん, 降り+そう
        else if (c && d === '非自立' && t.surface_form === 'ん' && PREDICATE.has(ck!)) add()
        else if (c && d === '数' && ck === 'noun' && lt!.pos_detail_1 === '数') add()
        else if (ck === 'prefix') add('noun')
        else if (c && ck === 'noun' && !NO_MERGE.has(d) && !NO_MERGE.has(lt!.pos_detail_1) && lt!.pos === '名詞') add()
        else push('noun', t)
        break
      }
      case '接頭詞': push('prefix', t); break
      case '副詞': push('adv', t); break
      case '連体詞': push('prenoun', t); break
      case '接続詞': push('conj', t); break
      case '感動詞':
      case 'フィラー': push('interj', t); break
      default: push('other', t)
    }
  }
  return chunks
}

/** What the endings stacked on a verb or adjective add, for words the rule tables can't name. */
const AUX: Record<string, string> = {
  ます: 'polite', た: 'past', だ: 'past', ない: 'not', ぬ: 'not', ん: 'not', れる: 'passive or "can"', られる: 'passive or "can"',
  せる: 'make / let', させる: 'make / let', たい: 'want to', う: "let's / probably", よう: "let's", て: 'て-form', で: 'て-form',
  いる: 'doing / state', ある: 'has been done', しまう: 'end up', おく: 'in advance', みる: 'try', くる: 'come to', いく: 'go on',
  くださる: 'please (for me)', 下さる: 'please (for me)', あげる: 'do for someone', くれる: 'do for me', もらう: 'have someone do', いただく: 'have someone do (humble)',
  たり: 'things like …', だり: 'things like …', ば: 'if', ながら: 'while', そう: 'looks like', すぎる: 'too much', やすい: 'easy to', にくい: 'hard to',
  らしい: 'seems', です: 'polite', ちゃう: 'end up (casual)', じゃう: 'end up (casual)', なさる: 'do (respectful)', がる: 'shows signs of', はじめる: 'begin to', 始める: 'begin to',
  つづける: 'keep on', 続ける: 'keep on', おわる: 'finish', 終わる: 'finish', だす: 'start to', 出す: 'start to', なる: 'become', できる: 'can',
}

/** Readings the analyser's dictionary gets wrong for everyday use (it reads 大勢 as たいせい). */
const READ_FIX: Record<string, string> = { 大勢: 'おおぜい', 私: 'わたし', 明日: 'あした', 昨日: 'きのう', 今日: 'きょう', 大人: 'おとな', 上手: 'じょうず', 下手: 'へた', 一人: 'ひとり', 二人: 'ふたり', 日本: 'にほん' }

function reading(tokens: KToken[]): string | undefined {
  let r = ''
  for (const t of tokens) {
    if (READ_FIX[t.surface_form]) r += READ_FIX[t.surface_form]
    else if (!KANJI.test(t.surface_form)) r += toHira(t.surface_form)
    else if (t.reading && t.reading !== '*') r += toHira(t.reading)
    else return undefined
  }
  return r
}

const NAME: Record<string, string> = { 人名: 'a name (person)', 地域: 'a place name', 組織: 'an organisation name' }

function piece(c: Chunk): Piece[] {
  const surface = c.tokens.map((t) => t.surface_form).join('')
  if (c.kind === 'mark') return [{ kind: 'mark', surface }]
  // の / ん standing in for a noun (私のです, 行くんです) are grammar words, not 野 "field"
  if (c.tokens.length === 1 && c.tokens[0].pos === '名詞' && c.tokens[0].pos_detail_1 === '非自立' && /^[のん]$/.test(surface))
    return [{ kind: 'particle', surface, joins: true, gloss: surface === 'の' ? '"the one" / turns what comes before into a noun' : "explaining: \"it's that…\"" }]
  if (c.kind === 'particle') {
    const t = c.tokens[0]
    return [{ kind: 'particle', surface, joins: t.pos_detail_1 === '接続助詞', ends: t.pos_detail_1 === '終助詞' }]
  }
  if (c.kind === 'copula') return [{ kind: 'copula', surface }]
  // 静か + な, 静か + に: the adjective, then its link
  if ((c.kind === 'naadj' || c.kind === 'adv') && c.tokens.length > 1 && /^[なに]$/.test(c.tokens.at(-1)!.surface_form)) {
    const stem = c.tokens.slice(0, -1)
    const link = c.tokens.at(-1)!.surface_form
    return [
      { kind: 'word', surface: stem.map((t) => t.surface_form).join(''), reading: reading(stem) },
      { kind: 'particle', surface: link, gloss: link === 'な' ? 'links a な-adjective to its noun: きれいな花 = "a pretty flower"' : 'turns a な-adjective into an adverb: 静かに = "quietly"' },
    ]
  }
  // The head is the first token that is not an お / ご prefix
  const head = c.tokens.find((t) => t.pos !== '接頭詞') ?? c.tokens[0]
  const hi = c.tokens.indexOf(head)
  const conj = c.kind === 'verb' || c.kind === 'adj'
  const suru = conj && head.pos === '名詞' && c.tokens[hi + 1]?.basic_form === 'する'
  const lemma = conj && !suru ? head.basic_form : conj ? head.surface_form : undefined
  const tail = c.tokens.slice(hi + (suru ? 2 : 1))
  const endings = conj ? [...new Set(tail.map((t) => AUX[t.basic_form] ?? AUX[t.surface_form]).filter(Boolean))].join(' + ') : ''
  const name = c.tokens.map((t) => NAME[t.pos_detail_2]).find(Boolean)
  const p: Piece = { kind: 'word', surface, lemma, reading: reading(c.tokens), endings: endings || undefined, name, conjugates: conj }
  // A compound the dictionary may not have (推薦 + 状): keep its parts so it can be shown piece by piece
  if (!conj && c.tokens.length > 1) p.parts = c.tokens.map((t) => ({ kind: 'word' as const, surface: t.surface_form, reading: reading([t]), name: NAME[t.pos_detail_2] }))
  return [p]
}

/** Split a Japanese sentence into learner-sized pieces with kuromoji. */
const CUTS = /(?<=[てで])(?=いただけ(?:ません|ます|ない|る|れば|たら))|(?<=[てで])(?=いただ[きくいこ])|(?<=[くぐ]らい)(?=い(?:ます|ません|ました|る|た|て|ない))/

export async function kuroPieces(text: string): Promise<Piece[]> {
  const t = await loadKuro()
  // The analyser cuts these kana runs in the wrong place (教えていた + だけ, どの + くらいいます), so the text is cut there first.
  const cs = chunk(text.split(CUTS).flatMap((part) => (part ? t.tokenize(part) : [])))
  const out: Piece[] = []
  for (let i = 0; i < cs.length; i++) {
    const s = cs[i].tokens.map((x) => x.surface_form).join('')
    const next = cs[i + 1]?.tokens.map((x) => x.surface_form).join('') ?? ''
    // じゃ + ありません, では + ない: one "is not"
    if (/^(じゃ|では)$/.test(s) && /^(ありません(でした)?|ない(です)?|なかった(です)?)$/.test(next)) { out.push({ kind: 'copula', surface: s + next }); i++; continue }
    const head = cs[i].tokens[0]
    // 雨が降りそう: with rain or snow, 降り is 降る (ふる), not 降りる (おりる)
    if (head.surface_form === '降り' && head.basic_form === '降りる' && cs.slice(0, i).some((c) => /^(雨|雪|小雨|大雨|大雪|雹|霰)$/.test(c.tokens.map((x) => x.surface_form).join('')))) {
      head.basic_form = '降る'
      head.reading = 'フリ'
    }
    const ps = piece(cs[i])
    // 生で食べる, せいで: で straight before a verb, or after せい / おかげ / ため, is the particle, not "is … and"
    if (ps.length === 1 && ps[0].kind === 'copula' && ps[0].surface === 'で') {
      const prev = cs[i - 1]?.tokens.map((x) => x.surface_form).join('') ?? ''
      const nh = cs[i + 1]?.tokens[0]
      if (/^(せい|おかげ|ため|お陰|為)$/.test(prev) || (nh?.pos === '動詞' && !/^(ある|ござる|いる|おる)$/.test(nh.basic_form))) ps[0] = { kind: 'particle', surface: 'で' }
    }
    // 京都ならでは: the analyser glues ならでは onto the noun before it
    const last = ps.at(-1)
    if (last && last.kind === 'word' && last.surface.length > 4 && last.surface.endsWith('ならでは')) {
      ps.splice(ps.length - 1, 1, { kind: 'word', surface: last.surface.slice(0, -4) }, { kind: 'particle', surface: 'ならでは' })
    }
    out.push(...ps)
  }
  return out
}
