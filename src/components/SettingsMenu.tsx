import { translate, useT } from '../lib/i18n'
import { ENGINES } from '../lib/engine'
import { TransferPanel } from './share/TransferPanel'
import { Sheet } from './Sheet'
import { play } from '../lib/sfx'
import { useEffect, useRef, useState } from 'react'
import { ROLES, ROLE_ORDER } from '../data/roles'
import { clearOfflineData, exportProgress, formatBytes, importProgress, offlinePacks, offlineStatus, resetProgress, saveAllForOffline, type OfflinePack } from '../lib/offline'
import { skyDark } from '../lib/sky'
import { THEMES, useSettings, type ModeSetting, type Theme, type ThemeInfo } from '../lib/settings'

const MODES: { key: ModeSetting; label: string }[] = [
  { key: 'light', label: '☀ Light' }, { key: 'dark', label: '☾ Dark' }, { key: 'system', label: 'Auto' },
]

function H({ children }: { children: string }) {
  const t = useT()
  return <p className="mt-4 text-xs font-bold tracking-widest text-muted uppercase">{t(children)}</p>
}

/* ---------- Theme picker ---------- */

const THEME_GROUPS: { name: string; hint?: string; cols: string; keys: Theme[] }[] = [
  { name: 'Animated', hint: 'moving scenery', cols: 'grid-cols-5', keys: ['dawn', 'kana', 'ocean', 'fireflies', 'snow'] },
  { name: 'Calm & clear', cols: 'grid-cols-4', keys: ['neutral', 'paper', 'slate', 'contrast'] },
  { name: 'Japan', cols: 'grid-cols-4', keys: ['sakura', 'castle', 'nature', 'enoshima'] },
  { name: 'Night', hint: 'dark only', cols: 'grid-cols-4', keys: ['akihabara', 'ninja', 'drift', '8bit'] },
  { name: 'World', cols: 'grid-cols-5', keys: ['india', 'usa', 'uk', 'france', 'korea'] },
]

/** A mini page in the theme's real colours: each tile carries data-theme / data-mode, so the theme CSS styles it. */
function ThemeTile({ t, on, dark, onPick, tr, compact }: { t: ThemeInfo; on: boolean; dark: boolean; onPick: () => void; tr: (s: string) => string; compact?: boolean }) {
  const mode = t.force ?? ((t.sky ? skyDark() : dark) ? 'dark' : 'light')
  return (
    <button onClick={onPick} aria-pressed={on} title={t.note ? `${tr(t.label)}: ${tr(t.note)}` : tr(t.label)}
      className={`relative min-h-11 min-w-0 rounded-xl p-1 text-center transition ${on ? 'bg-faint ring-2 ring-ink' : 'hover:bg-faint'}`}>
      <span aria-hidden data-theme={t.key} data-mode={mode} className={`block overflow-hidden ${t.scene ? 'nn-tile-scene' : ''}`}
        style={{ background: 'var(--color-paper)', border: '1px solid var(--color-line)', borderRadius: 8 }}>
        {t.scene ? (
          // Animated themes: a still preview of the scene with its Japanese name on it.
          <span className="flex h-[33px] items-end justify-center pb-1">
            <span className="whitespace-nowrap rounded px-1 leading-tight" style={{ fontFamily: 'var(--font-display)', color: 'var(--color-ink)', background: 'var(--color-card)', fontSize: t.jp && t.jp.length > 2 ? 10 : 13 }}>{t.jp}</span>
          </span>
        ) : <>
        <span className="block h-[3px]" style={{ background: 'var(--nn-band)' }} />
        <span className={`m-1 flex items-center gap-0.5 px-1 py-1 ${compact ? 'justify-center' : 'justify-between'}`}
          style={{ background: 'var(--color-card)', border: '1px solid var(--color-line)', borderRadius: 5 }}>
          <span className={`whitespace-nowrap leading-none ${compact ? 'text-[13px]' : 'text-[15px]'}`} style={{ fontFamily: 'var(--font-display)', color: 'var(--color-ink)' }}>日本</span>
          {!compact && <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: 'var(--nn-accent)' }} />}
        </span>
        </>}
      </span>
      <span className={`mt-1 block text-[11px] leading-tight break-words ${on ? 'font-bold text-ink' : 'text-muted'}`}>{tr(t.label)}</span>
      {on && <span aria-hidden className="absolute -top-1 -right-1 grid h-4 w-4 place-items-center rounded-full bg-ink text-[9px] text-card">✓</span>}
    </button>
  )
}

function ThemePicker({ current, mode, onPick }: { current: Theme; mode: ModeSetting; onPick: (k: Theme) => void }) {
  const t = useT()
  const dark = mode === 'dark' || (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
  // Any theme not placed in a group still shows up, under "More".
  const rest = THEMES.filter((x) => !THEME_GROUPS.some((g) => g.keys.includes(x.key))).map((x) => x.key)
  const groups = rest.length ? [...THEME_GROUPS, { name: 'More', cols: 'grid-cols-4', keys: rest }] : THEME_GROUPS
  const sel = THEMES.find((x) => x.key === current)
  return (
    <div className="mt-1">
      {groups.map((g) => (
        <div key={g.name} className="mt-2">
          <p className="mb-1 text-[11px] font-bold text-muted">{t(g.name)}{'hint' in g && g.hint && <span className="font-normal"> · {t(g.hint)}</span>}</p>
          <div className={`grid ${g.cols} gap-1`}>
            {g.keys.map((k) => {
              const info = THEMES.find((x) => x.key === k)
              return info && <ThemeTile key={k} t={info} on={current === k} dark={dark} tr={t} compact={g.keys.length > 4} onPick={() => onPick(k)} />
            })}
          </div>
        </div>
      ))}
      {sel && (
        <p className="mt-2 rounded-xl bg-faint px-3 py-2 text-xs text-muted" aria-live="polite">
          <b className="text-ink">{t(sel.label)}</b>{sel.note && <> · {t(sel.note)}</>}
        </p>
      )}
    </div>
  )
}

/** Window event that opens the settings dialog (sent by the More menu). */
const OPEN_EVENT = 'nn-open-settings'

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
  const file = useRef<HTMLInputElement>(null)
  const theme = THEMES.find((t) => t.key === s.theme)
  const tr = useT()
  // Reset is two steps: open the danger zone, then type "reset".
  const [resetText, setResetText] = useState<string | null>(null)

  // Other parts of the app (the More menu) can open settings.
  useEffect(() => {
    const onOpen = () => setOpen(true)
    window.addEventListener(OPEN_EVENT, onOpen)
    return () => window.removeEventListener(OPEN_EVENT, onOpen)
  }, [])
  const close = () => { setOpen(false); setResetText(null) }

  const seg = (on: boolean) => `min-h-11 flex-1 rounded-full px-3 py-1 text-sm transition sm:min-h-0 ${on ? 'bg-ink text-card' : 'text-muted hover:text-ink'}`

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
    <>
      <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-expanded={open} aria-label={tr('Settings')} title={tr('Settings')}
        className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line bg-card text-ink hover:border-ink sm:h-9 sm:w-9">
        <svg aria-hidden viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      </button>
      <Sheet open={open} onClose={close} title={tr('Settings')} closeLabel={tr('Close')}>
        <div>
          {/* Language and text size first: they decide whether the rest is readable. */}
          <p className="mt-2 text-xs font-bold tracking-widest text-muted uppercase">{translate(s.lang, 'Language')}</p>
          <div className="mt-2 flex rounded-full border border-line p-0.5">
            {([['en', 'English'], ['hi', 'हिन्दी']] as const).map(([k, label]) => <button key={k} onClick={() => set({ lang: k })} aria-pressed={s.lang === k} className={seg(s.lang === k)}>{label}</button>)}
          </div>

          <H>Text size</H>
          <div className="mt-2 mb-4 grid grid-cols-3 gap-1 rounded-2xl border border-line p-0.5 text-sm">
            {([['normal', 'A', 'Normal'], ['large', 'A', 'Large'], ['xl', 'A', 'Extra large']] as const).map(([k, a, label], i) => (
              <button key={k} onClick={() => set({ size: k })} aria-pressed={s.size === k}
                className={`min-h-11 rounded-xl px-2 py-1 sm:min-h-10 ${s.size === k ? 'bg-ink text-card' : 'text-muted hover:text-ink'}`}>
                <span className="font-bold" style={{ fontSize: `${0.85 + i * 0.2}rem` }}>{a}</span> <span className="text-xs">{tr(label)}</span>
              </button>
            ))}
          </div>

          <p className="text-xs font-bold tracking-widest text-muted uppercase">{translate(s.lang, 'Mode')}</p>
          <div className={`mt-2 flex rounded-full border border-line p-0.5 ${theme?.force || theme?.sky ? 'opacity-50' : ''}`}>
            {MODES.map((m) => <button key={m.key} disabled={!!theme?.force || !!theme?.sky} onClick={() => set({ mode: m.key })} className={seg(s.mode === m.key)}>{m.label}</button>)}
          </div>
          {theme?.force && <p className="mt-1 text-xs text-muted">{theme.label} is a {theme.force}-only theme.</p>}
          {theme?.sky && <p className="mt-1 text-xs text-muted">Dawn sky follows your clock: light by day, dark at night.</p>}

          <H>Theme</H>
          <ThemePicker current={s.theme} mode={s.mode} onPick={(k) => { set({ theme: k }); setTimeout(() => play('correct'), 0) }} />

          <H>Sentence colours</H>
          <div className="mt-2 flex rounded-full border border-line p-0.5">
            <button onClick={() => set({ palette: 'standard' })} className={seg(s.palette === 'standard')}>Standard</button>
            <button onClick={() => set({ palette: 'cb' })} className={seg(s.palette === 'cb')}>Colour-blind safe</button>
          </div>
          <p className="mt-2 flex flex-wrap gap-x-2 gap-y-1 text-xs">
            {ROLE_ORDER.map((k) => <span key={k} className={`px-0.5 font-bold ${ROLES[k].text}`}>{ROLES[k].label}</span>)}
          </p>

          <H>Reading help</H>
          <label className="mt-2 flex min-h-11 cursor-pointer items-center justify-between gap-3 text-sm sm:min-h-0">
            <span>Show romaji (English letters) under Japanese</span>
            <input type="checkbox" checked={s.romaji} onChange={(e) => set({ romaji: e.target.checked })} className="h-4 w-4 accent-ink" />
          </label>

          <label className="mt-2 flex min-h-11 cursor-pointer items-center justify-between gap-3 text-sm sm:min-h-0">
            <span>Hide readings (furigana) for words and kanji you already know</span>
            <input type="checkbox" checked={s.fade} onChange={(e) => set({ fade: e.target.checked })} className="h-4 w-4 accent-ink" />
          </label>

          <H>Sentence engine</H>
          <p className="mt-1 text-xs text-muted">How a sentence you type is split into words. Sentences found in the app's checked bank are shown from the bank whichever you pick.</p>
          <div role="radiogroup" aria-label="Sentence engine" className="mt-2 space-y-1.5">
            {ENGINES.map((e) => (
              <label key={e.key} className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border px-3 py-2 text-sm ${s.engine === e.key ? 'border-ink' : 'border-line'}`}>
                <input type="radio" name="nn-engine" checked={s.engine === e.key} onChange={() => set({ engine: e.key })} className="mt-1 h-4 w-4 accent-ink" />
                <span><span className="font-medium">{e.label}</span><span className="block text-xs text-muted">{e.note}</span></span>
              </label>
            ))}
          </div>

          <H>Sounds</H>
          <label className="mt-2 flex min-h-11 cursor-pointer items-center justify-between gap-3 text-sm sm:min-h-0">
            <span>Interface sounds (each theme has its own)</span>
            <input type="checkbox" checked={s.sounds} onChange={(e) => { set({ sounds: e.target.checked }); if (e.target.checked) play('correct', true) }} className="h-4 w-4 accent-ink" />
          </label>

          <label className="mt-2 flex min-h-11 cursor-pointer items-center justify-between gap-3 text-sm sm:min-h-0">
            <span>Read results aloud when a word or sentence is found</span>
            <input type="checkbox" checked={s.autoSpeak} onChange={(e) => set({ autoSpeak: e.target.checked })} className="h-4 w-4 accent-ink" />
          </label>

          <button type="button" onClick={() => { setOpen(false); window.dispatchEvent(new Event('nn:speech-help')) }}
            className="mt-2 min-h-11 rounded-full border border-line px-4 py-1 text-sm hover:border-ink">🔊 No Japanese sound? Test and fix the voice</button>

          <H>Animation</H>
          <label className="mt-2 flex cursor-pointer items-center justify-between gap-3 text-sm">
            <span>Background animation<span className="block text-xs text-muted">Moving scenery in the Animated themes. Off keeps the picture still.</span></span>
            <input type="checkbox" checked={s.motion} onChange={(e) => set({ motion: e.target.checked })} className="h-4 w-4 accent-ink" />
          </label>

          <H>Game mode</H>
          <label className="mt-2 flex min-h-11 cursor-pointer items-center justify-between gap-3 text-sm sm:min-h-0">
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
          {msg && <p className="mt-1 text-xs text-muted">{msg}</p>}

          <p className="mt-4 border-t border-line pt-3 text-xs text-muted"><a href="#/credits" onClick={close} className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-ink sm:min-h-0">Credits &amp; data licences</a></p>

          {/* Danger zone: set apart, and needs "reset" typed before it does anything. */}
          <section aria-labelledby="nn-danger" className="mt-6 rounded-2xl border-2 border-dashed border-r-particle/50 p-3">
            <h3 id="nn-danger" className="text-xs font-bold tracking-widest text-r-particle uppercase">{tr('Danger zone')}</h3>
            {resetText === null ? (
              <button type="button" onClick={() => setResetText('')}
                className="mt-2 min-h-11 w-full rounded-full border border-r-particle/60 px-3 text-sm text-r-particle hover:bg-r-particle/10 sm:min-h-9">{tr('Reset all progress…')}</button>
            ) : (
              <form className="mt-2" onSubmit={(e) => { e.preventDefault(); if (resetText.trim().toLowerCase() === 'reset') { resetProgress(); location.reload() } }}>
                <label htmlFor="nn-reset" className="block text-sm">{tr('This erases all progress, streaks, badges and saved words on this device. Type "reset" to confirm.')}</label>
                <input id="nn-reset" value={resetText} onChange={(e) => setResetText(e.target.value)} autoComplete="off" autoCapitalize="off" spellCheck={false}
                  className="mt-2 min-h-11 w-full rounded-xl border border-line bg-paper px-3 text-base outline-none focus:border-ink sm:min-h-9" />
                <div className="mt-2 grid grid-cols-2 gap-1.5 text-sm">
                  <button type="button" onClick={() => setResetText(null)} className="min-h-11 rounded-full border border-line hover:border-ink sm:min-h-9">{tr('Cancel')}</button>
                  <button type="submit" disabled={resetText.trim().toLowerCase() !== 'reset'}
                    className="min-h-11 rounded-full bg-r-particle font-bold text-card disabled:opacity-40 sm:min-h-9">{tr('Erase everything')}</button>
                </div>
              </form>
            )}
          </section>
        </div>
      </Sheet>
    </>
  )
}

