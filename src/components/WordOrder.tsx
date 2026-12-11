import type { ReactNode } from 'react'
import { ROLES, type Role } from '../data/roles'

type Block = { label: string; word: string; particle?: string; en: string; role: Role }

const TEMPLATE: Block[] = [
  { label: 'Topic', word: '私', particle: 'は', en: 'I', role: 'topic' },
  { label: 'When', word: '明日', en: 'tomorrow', role: 'detail' },
  { label: 'Where', word: '駅', particle: 'で', en: 'at the station', role: 'detail' },
  { label: 'With', word: '友達', particle: 'と', en: 'with a friend', role: 'detail' },
  { label: 'Object', word: 'コーヒー', particle: 'を', en: 'coffee', role: 'object' },
  { label: 'Verb', word: '飲みます', en: 'will drink', role: 'action' },
]

function Jp({ word, particle, role }: { word: string; particle?: string; role: Role }) {
  return (
    <span lang="ja" className="font-display font-extrabold">
      <span className={ROLES[role].text}>{word}</span>
      {particle && <span className={ROLES.particle.text}>{particle}</span>}
    </span>
  )
}

const RULES: { title: string; body: ReactNode }[] = [
  {
    title: 'The verb goes last.',
    body: <>This is the one fixed rule. Question and feeling endings come after it: <Jp word="食べます" particle="か" role="action" />？</>,
  },
  {
    title: 'Particles label each block, so the middle can move.',
    body: <>The part just before the verb gets the focus. Try "Order" on a sentence card.</>,
  },
  {
    title: 'Describing words come before what they describe.',
    body: <><Jp word="赤い車" role="object" /> red car · <Jp word="私が買った本" role="object" /> the book I bought</>,
  },
  {
    title: 'Particles come after the word.',
    body: <><Jp word="駅" particle="で" role="detail" /> = at the station · <Jp word="東京" particle="から" role="detail" /> = from Tokyo</>,
  },
  {
    title: 'Anything obvious is left out, usually "I".',
    body: <><Jp word="食べます。" role="action" /> alone means "(I) eat". See "What can go" on a sentence card.</>,
  },
]

export function WordOrder() {
  return (
    <section>
      <h3 className="text-xs font-bold tracking-widest text-muted uppercase">Sentence order</h3>
      <p className="mt-1 text-sm">
        English is <b>Subject → Verb → Object</b>. Japanese is <b>Subject → Object → Verb</b>: the verb comes last.
      </p>

      <div className="mt-3 grid grid-cols-[4.5rem_1fr] gap-y-1 rounded-xl bg-faint p-3 text-sm">
        <span className="text-muted">English</span>
        <span><b className={ROLES.topic.text}>I</b> · <b className={ROLES.action.text}>eat</b> · <b className={ROLES.object.text}>bread</b></span>
        <span className="text-muted">Japanese</span>
        <span className="text-base"><Jp word="私" particle="は" role="topic" /> · <Jp word="パン" particle="を" role="object" /> · <Jp word="食べます" role="action" /></span>
      </div>

      <p className="mt-4 text-sm font-bold">The usual full order</p>
      <ol className="mt-2 flex flex-wrap items-center gap-x-1 gap-y-2">
        {TEMPLATE.map((b, i) => (
          <li key={b.label} className="flex items-center gap-1">
            <div className={`rounded-lg border-2 border-current/25 px-2 py-1 ${ROLES[b.role].text}`}>
              <p className="text-[10px] font-bold tracking-wide uppercase">{b.label}</p>
              <p className="text-lg leading-tight"><Jp word={b.word} particle={b.particle} role={b.role} /></p>
              <p className="text-[11px] text-muted">{b.en}</p>
            </div>
            {i < TEMPLATE.length - 1 && <span aria-hidden className="text-muted">→</span>}
          </li>
        ))}
      </ol>
      <p className="mt-2 text-sm text-muted">"I'll drink coffee with a friend at the station tomorrow." Time often comes first of all: <span lang="ja" className="font-display font-bold text-ink">明日、私は…</span></p>

      <ol className="mt-4 space-y-2.5 text-sm">
        {RULES.map((r, i) => (
          <li key={i} className="flex gap-2">
            <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-ink text-[11px] font-bold text-card">{i + 1}</span>
            <p><b>{r.title}</b> <span className="text-muted">{r.body}</span></p>
          </li>
        ))}
      </ol>

      <p className="mt-4 rounded-xl border border-dashed border-line p-3 text-sm text-muted">
        <b className="text-ink">Casual speech:</b> with friends, people sometimes add a part after the verb as an afterthought:{' '}
        <span lang="ja" className="font-display font-bold text-ink">食べた？ ケーキ。</span> "Did you eat it? The cake."
      </p>

      <p className="mt-3 text-sm"><b>Practice template:</b>{' '}
        <span lang="ja" className="font-display font-bold">
          <span className={ROLES.topic.text}>[topic]</span><span className={ROLES.particle.text}>は</span>{' '}
          <span className={ROLES.detail.text}>[when] [place]</span><span className={ROLES.particle.text}>で</span>{' '}
          <span className={ROLES.object.text}>[object]</span><span className={ROLES.particle.text}>を</span>{' '}
          <span className={ROLES.action.text}>[verb]</span>。
        </span>
      </p>
    </section>
  )
}
