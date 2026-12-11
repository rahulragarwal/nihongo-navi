// Small interface sounds, synthesised with Web Audio (no audio files to download).
// On by default; Settings → Sounds turns them off. Each theme can have its own sound set.

import { lastSpokeAt } from './speech'

export type Sfx = 'tap' | 'correct' | 'wrong' | 'flip' | 'level' | 'open'

// [frequency Hz, start s, length s, wave, slide-to Hz?]
type Note = [number, number, number, OscillatorType, number?]
type Sound = { notes: Note[]; gain: number }
type Kit = Record<Sfx, Sound>

const s = (notes: Note[], gain = 0.06): Sound => ({ notes, gain })

/** Soft sine chimes for the plain themes. */
const SOFT: Kit = {
  tap: s([[880, 0, 0.05, 'sine']], 0.05),
  open: s([[660, 0, 0.05, 'sine'], [990, 0.04, 0.06, 'sine']], 0.04),
  flip: s([[520, 0, 0.04, 'triangle'], [780, 0.03, 0.05, 'triangle']], 0.05),
  correct: s([[784, 0, 0.09, 'sine'], [1175, 0.08, 0.16, 'sine']], 0.07),
  wrong: s([[220, 0, 0.12, 'triangle'], [196, 0.1, 0.16, 'triangle']], 0.07),
  level: s([[523, 0, 0.1, 'sine'], [659, 0.1, 0.1, 'sine'], [784, 0.2, 0.1, 'sine'], [1047, 0.3, 0.25, 'sine']], 0.07),
}

/** Koto-like plucks on a Japanese pentatonic scale (D, E♭, G, A, B♭). */
const KOTO: Kit = {
  tap: s([[587, 0, 0.12, 'triangle']], 0.06),
  open: s([[392, 0, 0.12, 'triangle'], [587, 0.05, 0.16, 'triangle']], 0.05),
  flip: s([[440, 0, 0.1, 'triangle'], [622, 0.04, 0.14, 'triangle']], 0.05),
  correct: s([[587, 0, 0.16, 'triangle'], [784, 0.09, 0.18, 'triangle'], [932, 0.18, 0.3, 'triangle']], 0.08),
  wrong: s([[311, 0, 0.18, 'triangle'], [294, 0.12, 0.3, 'triangle']], 0.08),
  level: s([[294, 0, 0.2, 'triangle'], [392, 0.12, 0.2, 'triangle'], [440, 0.24, 0.2, 'triangle'], [587, 0.36, 0.2, 'triangle'], [932, 0.48, 0.5, 'triangle']], 0.08),
}

/** Wood block and taiko for the ninja theme. */
const SHINOBI: Kit = {
  ...KOTO,
  tap: s([[1400, 0, 0.03, 'square']], 0.025),
  flip: s([[1800, 0, 0.03, 'triangle', 900]], 0.05),
  wrong: s([[90, 0, 0.25, 'sine', 50]], 0.2),
  level: s([[110, 0, 0.2, 'sine', 60], [110, 0.22, 0.2, 'sine', 60], [587, 0.45, 0.2, 'triangle'], [932, 0.6, 0.45, 'triangle']], 0.12),
}

/** Square-wave chiptune for the 8-bit theme. */
const CHIP: Kit = {
  tap: s([[1046, 0, 0.04, 'square']], 0.025),
  open: s([[784, 0, 0.04, 'square'], [1046, 0.04, 0.05, 'square']], 0.025),
  flip: s([[600, 0, 0.06, 'square', 1200]], 0.025),
  correct: s([[988, 0, 0.07, 'square'], [1319, 0.07, 0.16, 'square']], 0.035),
  wrong: s([[200, 0, 0.25, 'square', 100]], 0.035),
  level: s([[523, 0, 0.08, 'square'], [659, 0.08, 0.08, 'square'], [784, 0.16, 0.08, 'square'], [1047, 0.24, 0.08, 'square'], [784, 0.32, 0.08, 'square'], [1047, 0.4, 0.3, 'square']], 0.035),
}

/** Bright, bubbly arcade pops for Akihabara. */
const NEON: Kit = {
  ...CHIP,
  tap: s([[1200, 0, 0.05, 'sine', 1800]], 0.05),
  open: s([[900, 0, 0.08, 'sine', 1600]], 0.05),
  correct: s([[1046, 0, 0.06, 'square'], [1568, 0.06, 0.06, 'square'], [2093, 0.12, 0.14, 'sine']], 0.035),
}

/** Engine sweeps for Midnight Drift. */
const DRIFT: Kit = {
  tap: s([[160, 0, 0.05, 'sawtooth', 120]], 0.03),
  open: s([[120, 0, 0.12, 'sawtooth', 240]], 0.03),
  flip: s([[300, 0, 0.08, 'sawtooth', 600]], 0.025),
  correct: s([[220, 0, 0.25, 'sawtooth', 660], [880, 0.2, 0.12, 'square']], 0.03),
  wrong: s([[180, 0, 0.3, 'sawtooth', 70]], 0.04),
  level: s([[110, 0, 0.5, 'sawtooth', 880], [1046, 0.45, 0.12, 'square'], [1318, 0.57, 0.3, 'square']], 0.03),
}

/** Water drops and birdsong-like chirps for Nature and Enoshima. */
const WATER: Kit = {
  ...KOTO,
  tap: s([[700, 0, 0.06, 'sine', 1400]], 0.05),
  open: s([[500, 0, 0.08, 'sine', 1200]], 0.05),
  flip: s([[900, 0, 0.06, 'sine', 1500]], 0.05),
}

/** Sitar plucks with a little upward glide (meend) and tabla strokes, for the India theme. */
const SITAR: Kit = {
  tap: s([[880, 0, 0.06, 'sine', 520]], 0.07), // tabla "na"
  open: s([[523, 0, 0.18, 'sawtooth', 540]], 0.03),
  flip: s([[659, 0, 0.16, 'sawtooth', 680]], 0.03),
  correct: s([[523, 0, 0.16, 'sawtooth', 535], [659, 0.1, 0.16, 'sawtooth', 672], [784, 0.2, 0.35, 'sawtooth', 800]], 0.03),
  wrong: s([[140, 0, 0.32, 'sine', 85]], 0.2), // tabla "ge"
  level: s([[262, 0, 0.12, 'sine', 160], [523, 0.12, 0.14, 'sawtooth', 535], [587, 0.24, 0.14, 'sawtooth', 600], [740, 0.36, 0.14, 'sawtooth', 755], [784, 0.48, 0.5, 'sawtooth', 800]], 0.035),
}

/** Bright jukebox bells for the USA theme. */
const JUKEBOX: Kit = {
  tap: s([[1318, 0, 0.06, 'triangle']], 0.05),
  open: s([[988, 0, 0.06, 'triangle'], [1318, 0.05, 0.08, 'triangle']], 0.05),
  flip: s([[784, 0, 0.05, 'square', 1046]], 0.025),
  correct: s([[1046, 0, 0.1, 'triangle'], [1318, 0.08, 0.1, 'triangle'], [1568, 0.16, 0.25, 'triangle']], 0.07),
  wrong: s([[311, 0, 0.14, 'square'], [277, 0.12, 0.22, 'square']], 0.03),
  level: s([[523, 0, 0.1, 'triangle'], [659, 0.1, 0.1, 'triangle'], [784, 0.2, 0.1, 'triangle'], [1046, 0.3, 0.1, 'triangle'], [784, 0.4, 0.08, 'triangle'], [1046, 0.48, 0.4, 'triangle']], 0.07),
}

/** Westminster chimes (Big Ben) for the UK theme. */
const BIGBEN: Kit = {
  tap: s([[1244, 0, 0.08, 'sine']], 0.05),
  open: s([[831, 0, 0.12, 'sine'], [1244, 0.06, 0.14, 'sine']], 0.05),
  flip: s([[932, 0, 0.1, 'sine']], 0.06),
  correct: s([[831, 0, 0.25, 'sine'], [659, 0.18, 0.25, 'sine'], [740, 0.36, 0.25, 'sine'], [494, 0.54, 0.45, 'sine']], 0.08),
  wrong: s([[165, 0, 0.5, 'sine']], 0.16), // the big bell
  level: s([[494, 0, 0.25, 'sine'], [740, 0.25, 0.25, 'sine'], [659, 0.5, 0.25, 'sine'], [831, 0.75, 0.5, 'sine'], [165, 1.2, 0.7, 'sine']], 0.08),
}

/** Accordion (musette: two detuned reeds) for the France theme. */
const MUSETTE: Kit = {
  tap: s([[1046, 0, 0.05, 'triangle']], 0.05),
  open: s([[659, 0, 0.12, 'square'], [663, 0, 0.12, 'square']], 0.018),
  flip: s([[784, 0, 0.1, 'square'], [789, 0, 0.1, 'square']], 0.018),
  correct: s([[523, 0, 0.14, 'square'], [527, 0, 0.14, 'square'], [659, 0.14, 0.14, 'square'], [664, 0.14, 0.14, 'square'], [784, 0.28, 0.3, 'square'], [790, 0.28, 0.3, 'square']], 0.016),
  wrong: s([[294, 0, 0.3, 'square'], [277, 0, 0.3, 'square']], 0.018),
  level: s([[392, 0, 0.15, 'square'], [523, 0.15, 0.15, 'square'], [659, 0.3, 0.15, 'square'], [784, 0.45, 0.15, 'square'], [659, 0.6, 0.15, 'square'], [784, 0.75, 0.45, 'square'], [788, 0.75, 0.45, 'square']], 0.016),
}

/** Gayageum plucks and janggu drum for the Korea theme. */
const GAYAGEUM: Kit = {
  tap: s([[700, 0, 0.05, 'sine', 380]], 0.07), // janggu rim
  open: s([[440, 0, 0.16, 'triangle', 452]], 0.06),
  flip: s([[587, 0, 0.14, 'triangle', 600]], 0.06),
  correct: s([[440, 0, 0.18, 'triangle'], [523, 0.1, 0.18, 'triangle'], [659, 0.2, 0.35, 'triangle', 672]], 0.08),
  wrong: s([[120, 0, 0.3, 'sine', 75]], 0.18), // janggu low head
  level: s([[294, 0, 0.2, 'triangle'], [349, 0.14, 0.2, 'triangle'], [440, 0.28, 0.2, 'triangle'], [523, 0.42, 0.2, 'triangle'], [587, 0.56, 0.5, 'triangle', 600]], 0.08),
}

const KITS: Record<string, Kit> = {
  india: SITAR, usa: JUKEBOX, uk: BIGBEN, france: MUSETTE, korea: GAYAGEUM,
  sakura: KOTO, castle: KOTO, ninja: SHINOBI, nature: WATER, enoshima: WATER, '8bit': CHIP, akihabara: NEON, drift: DRIFT,
  dawn: KOTO, kana: SOFT, ocean: WATER, fireflies: SHINOBI, snow: SOFT,
}

let ctx: AudioContext | null = null
let out: AudioNode | null = null
let last = 0

/** Master chain: gentle compressor plus a short echo "room" so sounds feel less like bare beeps. */
function chain(c: AudioContext): AudioNode {
  const comp = c.createDynamicsCompressor()
  comp.threshold.value = -18
  comp.connect(c.destination)
  const input = c.createGain()
  input.connect(comp)
  // Room: two quiet, damped echoes.
  const wet = c.createGain()
  wet.gain.value = 0.18
  const lp = c.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = 2400
  for (const t of [0.07, 0.13]) {
    const d = c.createDelay(0.5)
    d.delayTime.value = t
    input.connect(d).connect(lp)
  }
  lp.connect(wet).connect(comp)
  return input
}

/** A tiny burst of filtered noise: the "click" at the start of a tap or pluck. */
function click(c: AudioContext, dest: AudioNode, at: number, freq: number, gain: number) {
  const len = Math.floor(c.sampleRate * 0.03)
  const buf = c.createBuffer(1, len, c.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3
  const src = c.createBufferSource()
  src.buffer = buf
  const bp = c.createBiquadFilter()
  bp.type = 'bandpass'
  bp.frequency.value = freq
  bp.Q.value = 1.2
  const g = c.createGain()
  g.gain.value = gain
  src.connect(bp).connect(g).connect(dest)
  src.start(at)
}

/** Sounds follow the settings, applied to <html data-sounds> by settings.ts. */
export function sfxOn(): boolean {
  return typeof document !== 'undefined' && document.documentElement.dataset.sounds !== 'off'
}

/** Play an interface sound. Safe to call anywhere: does nothing if sounds are off or audio is unavailable. */
export function play(name: Sfx, force = false) {
  if (!force && !sfxOn()) return
  last = performance.now()
  try {
    ctx ??= new AudioContext()
    out ??= chain(ctx)
    if (ctx.state === 'suspended') void ctx.resume()
    const c = ctx
    const t0 = c.currentTime + 0.005
    const { notes, gain } = (KITS[document.documentElement.dataset.theme ?? ''] ?? SOFT)[name]
    for (const [f, start, len, type, to] of notes) {
      const at = t0 + start
      const g = c.createGain()
      // Pluck-like envelope: fast attack, exponential decay, short tail.
      g.gain.setValueAtTime(0, at)
      g.gain.linearRampToValueAtTime(gain, at + 0.006)
      g.gain.exponentialRampToValueAtTime(gain * 0.35, at + len * 0.4)
      g.gain.exponentialRampToValueAtTime(0.0001, at + len + 0.08)
      // Soften harsh waves.
      const lp = c.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = type === 'sine' ? 8000 : type === 'triangle' ? 5000 : 3200
      g.connect(lp).connect(out)
      // Two slightly detuned voices plus a quiet octave for body.
      for (const [mult, detune, level] of [[1, -4, 1], [1, 4, 0.7], [2, 0, 0.18]] as const) {
        const o = c.createOscillator()
        const v = c.createGain()
        v.gain.value = level
        o.type = type
        o.detune.value = detune
        o.frequency.setValueAtTime(f * mult, at)
        if (to) o.frequency.exponentialRampToValueAtTime(to * mult, at + len)
        o.connect(v).connect(g)
        o.start(at)
        o.stop(at + len + 0.12)
      }
    }
    // Taps, flips and plucks get a little attack click.
    if (name === 'tap' || name === 'flip' || KITS[document.documentElement.dataset.theme ?? ''] === KOTO) click(c, out, t0, name === 'tap' ? 3000 : 1800, gain * 1.2)
  } catch {
    // Audio blocked or unsupported: stay silent.
  }
}

/**
 * A soft tap for every button, link, checkbox and tab in the app. Components that play
 * their own sound (correct, wrong, flip…) win: the tap is skipped if a sound just played.
 */
export function installClickSounds() {
  // Phones only let audio start inside a tap: create and wake the audio context on the first
  // touch/click (and again after a call or the app was in the background), playing one silent
  // sample, which is what unlocks Web Audio on iPhone.
  const unlock = () => {
    try {
      // Already awake: nothing to do (starting audio on every touch could cut into the phone's speech).
      if (ctx && ctx.state === 'running') return
      ctx ??= new AudioContext()
      out ??= chain(ctx)
      if (ctx.state !== 'running') void ctx.resume()
      const b = ctx.createBufferSource()
      b.buffer = ctx.createBuffer(1, 1, 22050)
      b.connect(ctx.destination)
      b.start(0)
    } catch { /* no audio on this device */ }
  }
  for (const ev of ['touchend', 'pointerdown', 'keydown'] as const) document.addEventListener(ev, unlock, { capture: true, passive: true })
  document.addEventListener('visibilitychange', () => { if (!document.hidden && ctx && ctx.state !== 'running') void ctx.resume() })
  document.addEventListener('click', (e) => {
    const el = (e.target as Element | null)?.closest('button, a[href], input[type=checkbox], input[type=radio], summary, [role=tab]')
    if (!el || el.closest('[data-sfx=off]') || (el as HTMLButtonElement).disabled) return
    // Let a component's own sound, played in the same click, take priority.
    // …and a tap that starts the Japanese voice stays quiet, so the two never overlap.
    setTimeout(() => { if (performance.now() - last > 60 && performance.now() - lastSpokeAt() > 250) play(el.tagName === 'A' ? 'open' : 'tap') }, 0)
  })
}
