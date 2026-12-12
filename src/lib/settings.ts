import { useEffect, useState } from 'react'
import { setUiLanguage } from './domTranslate'
import { skyDark } from './sky'
import type { Engine } from './engine'

export type ModeSetting = 'light' | 'dark' | 'system'
export type Theme = 'neutral' | 'paper' | 'slate' | 'sakura' | 'contrast' | 'nature' | 'enoshima' | 'akihabara' | '8bit' | 'castle' | 'ninja' | 'drift' | 'india' | 'usa' | 'uk' | 'france' | 'korea' | 'dawn' | 'kana' | 'ocean' | 'fireflies' | 'snow'
export type Palette = 'standard' | 'cb'
export type Settings = { mode: ModeSetting; theme: Theme; palette: Palette; game: boolean; romaji: boolean; meanings: boolean; sounds: boolean; autoSpeak: boolean; motion: boolean; fade: boolean; size: TextSize; lang: 'en' | 'hi'
  /** Which engine splits a typed sentence into words (src/lib/engine.ts). */
  engine: Engine }
export type TextSize = 'normal' | 'large' | 'xl'

const KEY = 'nihongo-navi:settings'
const DEFAULTS: Settings = { mode: 'system', theme: 'neutral', palette: 'standard', game: true, romaji: false, sounds: true, autoSpeak: false, motion: true, fade: true, size: 'normal', lang: 'en', engine: 'dict',
  // Meanings under every word crowd a phone screen; one tap turns them on.
  meanings: typeof window === 'undefined' || window.matchMedia('(min-width: 640px)').matches }

export type ThemeInfo = {
  key: Theme
  label: string
  note?: string
  swatch: [string, string, string]
  /** Some themes only exist in one mode. */
  force?: 'light' | 'dark'
  /** Google Fonts families to load when the theme is picked. */
  fonts?: string
  /** Animated scenery behind the page (src/components/scene). */
  scene?: boolean
  /** Light or dark follows the local time of day instead of the Mode setting. */
  sky?: boolean
  /** Japanese name shown on the picker tile. */
  jp?: string
}

export const THEMES: ThemeInfo[] = [
  { key: 'neutral', label: 'Neutral', note: 'clean and quiet', swatch: ['#fafaf9', '#1c1917', '#2563eb'] },
  { key: 'paper', label: 'Washi paper', note: 'washi fibres, sumi ink, a red seal', swatch: ['#f6f1e7', '#2a241c', '#b0412b'] },
  { key: 'slate', label: 'Slate', note: 'cool grey, drafting-table grid', swatch: ['#f8fafc', '#0f172a', '#2563eb'] },
  { key: 'sakura', label: 'Sakura', note: 'falling cherry blossoms', swatch: ['#fdf7f8', '#2b1d21', '#f48fb1'], fonts: 'Zen+Old+Mincho:wght@600;900' },
  { key: 'castle', label: 'Castle', note: 'white walls, black tiles, gold corners', swatch: ['#f4f1ea', '#23272e', '#b08d3c'], fonts: 'Shippori+Antique+B1' },
  { key: 'nature', label: 'Nature', note: 'forest, moss & leaves', swatch: ['#f1f0e4', '#223022', '#4d7c0f'], fonts: 'Klee+One:wght@600' },
  { key: 'enoshima', label: 'Enoshima', note: 'sea, sand & seigaiha waves', swatch: ['#f5efe3', '#12304a', '#0e7490'], fonts: 'Zen+Maru+Gothic:wght@400;500;700;900' },
  { key: 'akihabara', label: 'Akihabara', note: 'neon signs at night', swatch: ['#0b0b14', '#f5f5ff', '#ff3ea5'], force: 'dark', fonts: 'Mochiy+Pop+One&family=M+PLUS+Rounded+1c:wght@400;500;700' },
  { key: 'ninja', label: 'Shinobi', note: 'Meiji woodblock blues, asanoha', swatch: ['#0d1726', '#efe6d2', '#d7263d'], force: 'dark', fonts: 'Yuji+Syuku' },
  { key: 'drift', label: 'Midnight Drift', note: 'Tokyo street racing at night', swatch: ['#07080f', '#eef1ff', '#ff3d7f'], force: 'dark', fonts: 'Reggae+One' },
  { key: '8bit', label: '8-bit', note: 'retro RPG screen', swatch: ['#12142a', '#f4f4f4', '#ffcd75'], force: 'dark', fonts: 'DotGothic16&family=Press+Start+2P' },
  { key: 'india', label: 'India', note: 'saffron & green, rangoli, paisley', swatch: ['#fbf5e9', '#2b1a0c', '#e8892b'], fonts: 'Kaisei+Decol:wght@500;700' },
  { key: 'usa', label: 'USA', note: 'stars & stripes, retro diner', swatch: ['#f7f5f0', '#14213d', '#b22234'], fonts: 'RocknRoll+One' },
  { key: 'uk', label: 'UK', note: 'London red & navy, Big Ben', swatch: ['#f5f1ea', '#12223f', '#c8102e'], fonts: 'Shippori+Mincho+B1:wght@600;800' },
  { key: 'france', label: 'France', note: 'bleu, blanc, rouge, Art Nouveau', swatch: ['#faf7f2', '#1b2541', '#0055a4'], fonts: 'Kaisei+Tokumin:wght@500;700' },
  { key: 'korea', label: 'Korea', note: 'taegeuk red & blue, dancheong', swatch: ['#fbfaf7', '#1a1a1a', '#cd2e3a'], fonts: 'Kiwi+Maru:wght@500' },
  { key: 'contrast', label: 'High contrast', note: 'strongest text, no decoration', swatch: ['#ffffff', '#000000', '#000000'] },
  // Animated scenery
  { key: 'dawn', label: 'Dawn sky', jp: '夜明け', note: 'the sky outside right now: stars, sunrise, clouds', swatch: ['#f6c9a8', '#18203a', '#6d5bd0'], scene: true, sky: true },
  { key: 'kana', label: 'Floating kana', jp: '漢字の空', note: 'your own words and kanji drift up the sky', swatch: ['#e9f3fc', '#1b2a3d', '#3b6fb6'], scene: true, fonts: 'Klee+One:wght@600' },
  { key: 'ocean', label: 'Ocean', jp: '海', note: 'sea-glass waves, light and bubbles', swatch: ['#dff2ee', '#0f2e33', '#0f7c74'], scene: true, fonts: 'Zen+Maru+Gothic:wght@400;500;700;900' },
  { key: 'fireflies', label: 'Fireflies', jp: '蛍', note: 'summer night over the rice fields', swatch: ['#0a1210', '#f0f3e6', '#dfe96a'], force: 'dark', scene: true, fonts: 'Zen+Old+Mincho:wght@600;900' },
  { key: 'snow', label: 'Snowfall', jp: '雪', note: 'quiet snow and a paper lantern', swatch: ['#e6ecf3', '#1c2433', '#c2452d'], scene: true, fonts: 'Zen+Old+Mincho:wght@600;900' },
]

function load(): Settings {
  try {
    const s: Settings = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }
    // A theme that was removed falls back to the default.
    if (!THEMES.some((t) => t.key === s.theme)) s.theme = DEFAULTS.theme
    return s
  } catch { return DEFAULTS }
}

function loadFonts(t: ThemeInfo) {
  if (!t.fonts) return
  const id = `font-${t.key}`
  if (document.getElementById(id)) return
  const l = document.createElement('link')
  l.id = id
  l.rel = 'stylesheet'
  l.href = `https://fonts.googleapis.com/css2?family=${t.fonts}&display=swap`
  document.head.appendChild(l)
}

/** Whether a theme shows in dark: forced, by the time of day (Dawn sky), or by the Mode setting. */
export function themeDark(t: ThemeInfo, mode: ModeSetting): boolean {
  return t.force ? t.force === 'dark' : t.sky ? skyDark() : mode === 'dark' || (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
}

function apply(s: Settings) {
  const t = THEMES.find((x) => x.key === s.theme) ?? THEMES[0]
  const dark = themeDark(t, s.mode)
  const el = document.documentElement
  el.dataset.mode = dark ? 'dark' : 'light'
  el.dataset.theme = t.key
  el.dataset.palette = s.palette
  el.dataset.game = s.game ? 'on' : 'off'
  el.dataset.sounds = s.sounds ? 'on' : 'off'
  el.dataset.autospeak = s.autoSpeak ? 'on' : 'off'
  el.dataset.motion = s.motion ? 'on' : 'off'
  if (t.scene) el.dataset.scene = t.key
  else delete el.dataset.scene
  el.dataset.fade = s.fade ? 'on' : 'off'
  el.dataset.size = s.size
  el.lang = s.lang === 'hi' ? 'hi' : 'en'
  setUiLanguage(s.lang)
  loadFonts(t)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', getComputedStyle(el).getPropertyValue('--color-paper').trim())
}

/** Re-apply the saved settings: the Dawn sky theme calls this when night turns to day. */
export function reapplySettings() { apply(load()) }

const listeners = new Set<(s: Settings) => void>()

export function useSettings() {
  const [s, setS] = useState<Settings>(load)
  useEffect(() => {
    const on = (n: Settings) => setS(n)
    listeners.add(on)
    return () => { listeners.delete(on) }
  }, [])
  useEffect(() => {
    apply(s)
    if (s.mode !== 'system') return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const on = () => apply(s)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [s])
  const update = (patch: Partial<Settings>) => {
    const next = { ...s, ...patch }
    localStorage.setItem(KEY, JSON.stringify(next))
    listeners.forEach((f) => f(next))
  }
  return [s, update] as const
}
