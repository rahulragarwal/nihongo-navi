const COLORS = ['--color-r-topic', '--color-r-particle', '--color-r-object', '--color-r-action', '--color-r-detail', '--color-r-other']

/** Text whose letters hop one after another, each lighting up in a highlight colour. */
export function Wave({ text, play = true, className = '' }: { text: string; play?: boolean; className?: string }) {
  if (!play) return <span lang="ja" className={className}>{text}</span>
  return (
    <span lang="ja" className={`nn-wave ${className}`} aria-label={text}>
      {[...text].map((ch, i) => (
        <span key={i} aria-hidden style={{ animationDelay: `${i * 0.14}s`, ['--nn-c' as string]: `var(${COLORS[i % COLORS.length]})` }}>{ch}</span>
      ))}
    </span>
  )
}
