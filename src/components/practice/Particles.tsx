import { useMemo, useState } from 'react'
import { choiceState, PARTICLE_ITEMS, ROUND, shuffle, type ParticleItem } from '../../data/practice'
import { ROLES } from '../../data/roles'
import { Speak } from '../Speak'
import { Choice, Round, Verdict } from './ui'

function Question({ item, answer, answered }: { item: ParticleItem; answer: (ok: boolean) => void; answered: boolean }) {
  const [picked, setPicked] = useState<string | null>(null)
  const choices = useMemo(() => shuffle(item.choices), [item])
  const also = item.accept ?? []
  const ok = picked === item.answer || also.includes(picked ?? '')
  const pick = (c: string) => {
    if (answered) return
    setPicked(c)
    answer(c === item.answer || also.includes(c))
  }
  const fill = picked ? (ok ? picked : item.answer) : null
  return (
    <div>
      <p className="text-sm text-muted">{item.en}</p>
      <p lang="ja" className="mt-2 font-display text-2xl leading-relaxed font-extrabold sm:text-3xl">
        {item.before}
        <span className={`mx-1 inline-grid min-w-10 place-items-center rounded-md border-2 px-1.5 align-middle ${fill ? `border-transparent ${ROLES.particle.text}` : 'border-dashed border-line text-muted'}`}>{fill ?? '？'}</span>
        {item.after}
      </p>
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {choices.map((c) => (
          <Choice key={c} state={choiceState(c, item.answer, picked, also)} onClick={() => pick(c)} disabled={answered}>
            <span lang="ja" className="block text-center font-display text-2xl font-extrabold">{c}</span>
          </Choice>
        ))}
      </div>
      {picked && (
        <Verdict ok={ok}>
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <p lang="ja" className="font-display text-lg font-extrabold">{item.before}<span className={`px-0.5 ${ROLES.particle.text}`}>{item.answer}</span>{item.after}</p>
              <p lang="ja" className="text-muted">{item.reading}</p>
            </div>
            <Speak text={item.before + item.answer + item.after} size="sm" />
          </div>
          <p className="mt-2">{item.why}</p>
          {also.length > 0 && <p className="mt-1 text-muted"><b lang="ja" className="text-ink">{also.join(' / ')}</b> is also correct here.</p>}
          {item.trap && (
            <p className="mt-1 text-muted"><b className="text-ink">Why not <span lang="ja">{item.trap[0]}</span>?</b> {item.trap[1]}</p>
          )}
        </Verdict>
      )}
    </div>
  )
}

export function ParticleQuiz() {
  return (
    <Round<ParticleItem>
      make={() => shuffle(PARTICLE_ITEMS).slice(0, ROUND)}
      label={(it) => `${it.before}${it.answer}${it.after}  (${it.answer})`}
      render={(item, answer, answered) => <Question item={item} answer={answer} answered={answered} />}
    />
  )
}
