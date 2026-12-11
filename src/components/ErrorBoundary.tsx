import { Component, useEffect, useState, type ErrorInfo, type ReactNode } from 'react'
import { onStorageProblem, storageProblems, type StorageProblem } from '../lib/storage'

/**
 * Catches any render error below it and shows a friendly page instead of a blank screen.
 * Progress lives in localStorage, so reloading never loses it.
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null; info: string; copied: boolean }> {
  state = { error: null as Error | null, info: '', copied: false }

  static getDerivedStateFromError(error: Error) { return { error } }

  // Going to another page clears the error, so one broken page doesn't block the whole app.
  private onHash = () => { if (this.state.error) this.setState({ error: null, info: '', copied: false }) }
  componentDidMount() { window.addEventListener('hashchange', this.onHash) }
  componentWillUnmount() { window.removeEventListener('hashchange', this.onHash) }

  componentDidCatch(error: Error, info: ErrorInfo) {
    this.setState({ info: info.componentStack ?? '' })
    console.error(error)
  }

  details() {
    const e = this.state.error
    return [
      `${e?.name ?? 'Error'}: ${e?.message ?? ''}`,
      `Page: ${location.hash || '#/'}`,
      `Browser: ${navigator.userAgent}`,
      `Time: ${new Date().toISOString()}`,
      '',
      e?.stack ?? '',
      this.state.info,
    ].join('\n')
  }

  copy = async () => {
    try { await navigator.clipboard.writeText(this.details()); this.setState({ copied: true }) } catch { /* the details are visible below */ }
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <main className="mx-auto max-w-xl px-4 py-10">
        <div className="rounded-2xl border border-line bg-card p-5">
          <p className="text-3xl" aria-hidden>🙇</p>
          <h1 className="mt-2 text-xl font-bold">Sorry, something went wrong on this page</h1>
          <p className="mt-2 text-sm text-muted">Your progress is safe: cards, streak and saved words are stored in this browser and were not touched. Reloading usually fixes it.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button onClick={() => location.reload()} className="min-h-11 rounded-full bg-ink px-5 py-2 text-card">Reload</button>
            <button onClick={() => { location.hash = '#/'; location.reload() }} className="min-h-11 rounded-full border border-line bg-card px-4 py-2 hover:border-ink">Go to the home page</button>
            <button onClick={this.copy} className="min-h-11 rounded-full border border-line bg-card px-4 py-2 hover:border-ink">{this.state.copied ? 'Copied ✓' : 'Copy error details'}</button>
          </div>
          <details className="mt-4 text-xs text-muted">
            <summary className="cursor-pointer">Technical details</summary>
            <pre className="mt-2 max-h-60 overflow-auto rounded-xl bg-faint p-2 whitespace-pre-wrap">{this.details()}</pre>
          </details>
        </div>
      </main>
    )
  }
}

/** A small banner when progress could not be saved (storage full / private mode) or saved data was unreadable. */
export function StorageNotice() {
  const [list, setList] = useState<StorageProblem[]>(() => [...storageProblems()])
  const [hidden, setHidden] = useState(false)
  useEffect(() => onStorageProblem(() => { setList([...storageProblems()]); setHidden(false) }), [])
  if (hidden || !list.length) return null
  const write = list.some((p) => p.kind === 'write')
  return (
    <div role="status" className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-lg rounded-2xl border border-line bg-card p-3 text-sm shadow-lg print:hidden">
      {write
        ? <p><b>Progress couldn't be saved.</b> This browser's storage is full or blocked (private browsing?). Export a backup from Settings to keep your progress.</p>
        : <p><b>Some saved data couldn't be read.</b> A copy was kept, so nothing is lost. You can go back to an automatic backup on the <a href="#/stats" className="underline">Stats page</a>.</p>}
      <button onClick={() => setHidden(true)} className="mt-2 min-h-11 rounded-full border border-line px-4 py-1 hover:border-ink sm:min-h-0">OK</button>
    </div>
  )
}
