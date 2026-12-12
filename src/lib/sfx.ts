// Small interface sounds, synthesised with Web Audio (no audio files to download).
// On by default; Settings → Sounds turns them off. Every theme has its own sound set with several
// variants of each sound (sfx-themes.ts), so repeated taps and answers do not sound identical.

import { lastSpokeAt } from './speech'
import { isPlucked, pickSound, type Sfx } from './sfx-themes'

export type { Sfx }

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
    const theme = document.documentElement.dataset.theme
    const sound = pickSound(theme, name)
    const notes = sound.notes
    // A touch of variation in loudness, like a hand would give.
    const gain = sound.gain * (0.85 + Math.random() * 0.15)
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
    if (name === 'tap' || name === 'flip' || name === 'save' || isPlucked(theme)) click(c, out, t0, name === 'tap' ? 3000 : 1800, gain * 1.2)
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
