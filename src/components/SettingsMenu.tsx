import { translate, useT } from '../lib/i18n'
import { TransferPanel } from './share/TransferPanel'
import { play } from '../lib/sfx'
import { useEffect, useRef, useState } from 'react'
import { ROLES, ROLE_ORDER } from '../data/roles'
import { clearOfflineData, exportProgress, formatBytes, importProgress, offlinePacks, offlineStatus, resetProgress, saveAllForOffline, type OfflinePack } from '../lib/offline'
import { THEMES, useSettings, type ModeSetting } from '../lib/settings'

const MODES: { key: ModeSetting; label: string }[] = [
  { key: 'light', label: '☀ Light' }, { key: 'dark', label: '☾ Dark' }, { key: 'system', label: 'Auto' },
]

function H({ children }: { children: string }) {
  const t = useT()
  return <p className="mt-4 text-xs font-bold tracking-widest text-muted uppercase">{t(children)}</p>
}

export function SettingsMenu() {
  const [s, set] = useSettings()
  const [open, setOpen] = useState(false)
  const [offline, setOffline] = useState('')
  // Offline download packs (data/offline.json, made at build time) and which ones to save.
  const [packs, setPacks] = useState<OfflinePack[]>([])
  const [pick, setPick] = useState<string[]>([])
  const [saved, setSaved] = useState<Record<string, { saved: number; total: number }>>({})
  useEffect(() => {
    if (!open || packs.length) return
    offlinePacks().then((p) => { setPacks(p); setPick(p.filter((x) => !x.optional).map((x) => x.id)); offlineStatus(p).then(setSaved, () => {}) }, () => {})
  }, [open, packs.length])
  const pickedBytes = packs.filter((p) => pick.includes(p.id)).reduce((n, p) => n + p.bytes, 0)
  const [msg, setMsg] = useState('')
  const ref = useRef<HTMLDivElement>(null)
  const file = useRef<HTMLInputElement>(null)
  const theme = THEMES.find((t) => t.key === s.theme)

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc) }
  }, [open])

  const seg = (on: boolean) => `flex-1 rounded-full px-3 py-1 text-sm transition ${on ? 'bg-ink text-card' : 'text-muted hover:text-ink'}`

  const download = () => {
    const blob = new Blob([exportProgress()], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `nihongo-navi-progress-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }
  const restore = async (f: File) => {
    try { const n = importProgress(await f.text()); setMsg(`Restored ${n} items. Reloading…`); setTimeout(() => location.reload(), 800) }
    catch (e) { setMsg((e as Error).message) }
  }
  const saveOffline = async () => {
    setOffline('Starting…')
    try {
      const n = await saveAllForOffline((d, t) => setOffline(`Saving ${d}/${t}…`), pick)
      setOffline(`Saved ${n} files. Look-ups now work offline.`)
      offlineStatus(packs).then(setSaved, () => {})
    } catch { setOffline('Offline download is available on the published site.') }
  }

  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Settings" title="Theme & settings"
        className="grid h-9 w-9 place-items-center rounded-full border border-line bg-card hover:border-ink">◐</button>
      {open && (
        <div className="absolute right-0 z-40 mt-2 max-h-[80dvh] w-[min(22rem,calc(100vw-1.5rem))] overflow-y-auto rounded-2xl border border-line bg-card p-4 shadow-xl">
          <p className="text-xs font-bold tracking-widest text-muted uppercase">{translate(s.lang, 'Language')}</p>
          <div className="mt-2 mb-4 flex rounded-full border border-line p-0.5">
            {([['en', 'English'], ['hi', 'हिन्दी']] as const).map(([k, label]) => <button key={k} onClick={() => set({ lang: k })} className={seg(s.lang === k)}>{label}</button>)}
          </div>
          <p className="text-xs font-bold tracking-widest text-muted uppercase">{translate(s.lang, 'Mode')}</p>
          <div className={`mt-2 flex rounded-full border border-line p-0.5 ${theme?.force ? 'opacity-50' : ''}`}>
            {MODES.map((m) => <button key={m.key} disabled={!!theme?.force} onClick={() => set({ mode: m.key })} className={seg(s.mode === m.key)}>{m.label}</button>)}
          </div>
          {theme?.force && <p className="mt-1 text-xs text-muted">{theme.label} is a {theme.force}-only theme.</p>}

          <H>Theme</H>
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            {THEMES.map((t) => (
              <button key={t.key} onClick={() => { set({ theme: t.key }); setTimeout(() => play('correct'), 0) }}
                className={`flex items-center gap-2 rounded-xl border px-2 py-1.5 text-left text-sm ${s.theme === t.key ? 'border-ink' : 'border-line hover:border-muted'}`}>
                <span className="flex h-7 w-7 shrink-0 overflow-hidden rounded-md border border-line">
                  {t.swatch.map((c, i) => <span key={i} className="flex-1" style={{ background: c }} />)}
                </span>
                <span className="min-w-0"><span className="block leading-tight">{t.label}</span>{t.note && <span className="block truncate text-[10px] text-muted">{t.note}</span>}</span>
              </button>
            ))}
          </div>

          <H>Sentence colours</H>
          <div className="mt-2 flex rounded-full border border-line p-0.5">
            <button onClick={() => set({ palette: 'standard' })} className={seg(s.palette === 'standard')}>Standard</button>
            <button onClick={() => set({ palette: 'cb' })} className={seg(s.palette === 'cb')}>Colour-blind safe</button>
          </div>
          <p className="mt-2 flex flex-wrap gap-x-2 gap-y-1 text-xs">
            {ROLE_ORDER.map((k) => <span key={k} className={`px-0.5 font-bold ${ROLES[k].text}`}>{ROLES[k].label}</span>)}
          </p>

          <H>Reading help</H>
          <label className="mt-2 flex cursor-pointer items-center justify-between gap-3 text-sm">
            <span>Show romaji (English letters) under Japanese</span>
            <input type="checkbox" checked={s.romaji} onChange={(e) => set({ romaji: e.target.checked })} className="h-4 w-4 accent-ink" />
          </label>

          <label className="mt-2 flex cursor-pointer items-center justify-between gap-3 text-sm">
            <span>Hide readings (furigana) for words and kanji you already know</span>
            <input type="checkbox" checked={s.fade} onChange={(e) => set({ fade: e.target.checked })} className="h-4 w-4 accent-ink" />
          </label>

          <H>Text size</H>
          <div className="mt-2 grid grid-cols-3 gap-1 rounded-2xl border border-line p-0.5 text-sm">
            {([['normal', 'A', 'Normal'], ['large', 'A', 'Large'], ['xl', 'A', 'Extra large']] as const).map(([k, a, label], i) => (
              <button key={k} onClick={() => set({ size: k })} aria-pressed={s.size === k}
                className={`min-h-10 rounded-xl px-2 py-1 ${s.size === k ? 'bg-ink text-card' : 'text-muted hover:text-ink'}`}>
                <span className="font-bold" style={{ fontSize: `${0.85 + i * 0.2}rem` }}>{a}</span> <span className="text-xs">{label}</span>
              </button>
            ))}
          </div>

          <H>Sounds</H>
          <label className="mt-2 flex cursor-pointer items-center justify-between gap-3 text-sm">
            <span>Interface sounds (each theme has its own)</span>
            <input type="checkbox" checked={s.sounds} onChange={(e) => { set({ sounds: e.target.checked }); if (e.target.checked) play('correct', true) }} className="h-4 w-4 accent-ink" />
          </label>

          <label className="mt-2 flex cursor-pointer items-center justify-between gap-3 text-sm">
            <span>Read results aloud when a word or sentence is found</span>
            <input type="checkbox" checked={s.autoSpeak} onChange={(e) => set({ autoSpeak: e.target.checked })} className="h-4 w-4 accent-ink" />
          </label>

          <H>Game mode</H>
          <label className="mt-2 flex cursor-pointer items-center justify-between gap-3 text-sm">
            <span>XP, levels, badges and celebrations</span>
            <input type="checkbox" checked={s.game} onChange={(e) => set({ game: e.target.checked })} className="h-4 w-4 accent-ink" />
          </label>

          <H>Offline</H>
          <p className="mt-1 text-xs text-muted">Pages you open are saved automatically. Download the whole dictionary to look up any word without a connection.</p>
          {packs.length > 0 && (
            <div className="mt-2 space-y-1.5">
              {packs.map((p) => {
                const st = saved[p.id]
                const done = st && st.total > 0 && st.saved >= st.total
                return (
                  <label key={p.id} className="flex cursor-pointer items-start gap-2 text-sm">
                    <input type="checkbox" className="mt-1 h-4 w-4 accent-ink" checked={pick.includes(p.id)}
                      onChange={(e) => setPick((x) => (e.target.checked ? [...x, p.id] : x.filter((y) => y !== p.id)))} />
                    <span>
                      {p.label} <span className="text-muted">· {formatBytes(p.bytes)}{done ? ' · saved ✓' : ''}</span>
                      <span className="block text-xs text-muted">{p.note}</span>
                    </span>
                  </label>
                )
              })}
            </div>
          )}
          <button onClick={saveOffline} disabled={packs.length > 0 && !pick.length} className="mt-2 w-full rounded-full border border-line py-1.5 text-sm hover:border-ink disabled:opacity-50">
            {packs.length ? `Save for offline (${formatBytes(pickedBytes)})` : 'Save everything for offline'}
          </button>
          {Object.values(saved).some((x) => x.saved > 0) && (
            <button onClick={() => clearOfflineData().then(() => { setSaved({}); setOffline('Offline data removed.') })}
              className="mt-1 w-full rounded-full py-1 text-xs text-muted hover:text-ink">Remove offline data</button>
          )}
          {offline && <p className="mt-1 text-xs text-muted">{offline}</p>}

          <H>Your progress</H>
          <p className="mt-1 text-xs text-muted">Stored only in this browser. Back it up, or move it to another device.</p>
          <div className="mt-2 grid grid-cols-2 gap-1.5 text-sm">
            <button onClick={download} className="rounded-full border border-line py-1.5 hover:border-ink">Download backup</button>
            <button onClick={() => file.current?.click()} className="rounded-full border border-line py-1.5 hover:border-ink">Restore…</button>
          </div>
          <TransferPanel />
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && restore(e.target.files[0])} />
          <button onClick={() => { if (confirm('Erase all progress, streaks and badges on this device?')) { resetProgress(); location.reload() } }}
            className="mt-1.5 w-full rounded-full py-1 text-xs text-muted hover:text-r-particle">Reset all progress…</button>
          {msg && <p className="mt-1 text-xs text-muted">{msg}</p>}

          <p className="mt-4 border-t border-line pt-3 text-xs text-muted"><a href="#/credits" onClick={() => setOpen(false)} className="underline underline-offset-4 hover:text-ink">Credits &amp; data licences</a></p>
        </div>
      )}
    </div>
  )
}
