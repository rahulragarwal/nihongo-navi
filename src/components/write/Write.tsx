// Placeholder: replaced by the full page.
export function Write({ arg }: { arg: string }) {
  return (
    <div className="space-y-3">
      <h2 className="font-display text-2xl font-extrabold text-ink">Writing practice</h2>
      <p className="text-sm text-muted">Coming soon.{arg ? ` (${arg})` : ''}</p>
    </div>
  )
}
