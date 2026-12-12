// The sound sets ("kits") for sfx.ts: every theme has its own kit, and every event in a kit has
// several variants so the same sound is never heard twice in a row. Everything is note data for
// the Web Audio synthesiser in sfx.ts: no audio files.

import type { Theme } from './settings'

export type Sfx = 'tap' | 'correct' | 'wrong' | 'flip' | 'level' | 'open' | 'save'

// [frequency Hz, start s, length s, wave, slide-to Hz?]
export type Note = [number, number, number, OscillatorType, number?]
export type Sound = { notes: Note[]; gain: number }
export type Kit = Record<Sfx, Sound[]>

const s = (notes: Note[], gain = 0.06): Sound => ({ notes, gain })

/** Notes played one after another, `step` seconds apart; the last one rings longer. */
const seq = (wave: OscillatorType, step: number, len: number, ...freqs: number[]): Note[] =>
  freqs.map((f, i): Note => [f, i * step, i === freqs.length - 1 ? len * 1.7 : len, wave])

/** Like seq, but every note slides to `ratio` times its pitch (string bends, drops, chirps). */
const bend = (wave: OscillatorType, step: number, len: number, ratio: number, ...freqs: number[]): Note[] =>
  freqs.map((f, i): Note => [f, i * step, i === freqs.length - 1 ? len * 1.7 : len, wave, Math.round(f * ratio)])

/** Accordion: each note is two slightly detuned square reeds. */
const reeds = (step: number, len: number, ...freqs: number[]): Note[] =>
  freqs.flatMap((f, i): Note[] => {
    const l = i === freqs.length - 1 ? len * 1.7 : len
    return [[f, i * step, l, 'square'], [Math.round(f * 1.007), i * step, l, 'square']]
  })

/** One single-note sound per frequency. */
const each = (wave: OscillatorType, len: number, gain: number, ...freqs: number[]): Sound[] =>
  freqs.map((f) => s([[f, 0, len, wave]], gain))

/** One sliding-note sound per [from, to] pair. */
const glides = (wave: OscillatorType, len: number, gain: number, ...pairs: [number, number][]): Sound[] =>
  pairs.map(([a, b]) => s([[a, 0, len, wave, b]], gain))

/** "Saved": the theme's own tap, twice, the second a fourth higher. */
const twice = ({ notes, gain }: Sound): Sound => ({
  gain,
  notes: [...notes, ...notes.map(([f, at, len, wave, to]): Note => [Math.round(f * 1.335), at + 0.09, len * 1.4, wave, to && Math.round(to * 1.335)])],
})

const kit = (k: Omit<Kit, 'save'>): Kit => ({ ...k, save: k.tap.slice(0, 3).map(twice) })

/** Soft sine chimes for the plain themes. */
const SOFT = kit({
  tap: each('sine', 0.05, 0.05, 880, 784, 988, 1047, 1175),
  open: [
    s([[660, 0, 0.05, 'sine'], [990, 0.04, 0.06, 'sine']], 0.04),
    s([[587, 0, 0.05, 'sine'], [880, 0.04, 0.06, 'sine']], 0.04),
    s([[784, 0, 0.05, 'sine'], [1175, 0.04, 0.06, 'sine']], 0.04),
    s([[523, 0, 0.05, 'sine'], [784, 0.04, 0.06, 'sine']], 0.04),
  ],
  flip: [
    s([[520, 0, 0.04, 'triangle'], [780, 0.03, 0.05, 'triangle']], 0.05),
    s([[587, 0, 0.04, 'triangle'], [880, 0.03, 0.05, 'triangle']], 0.05),
    s([[440, 0, 0.04, 'triangle'], [660, 0.03, 0.05, 'triangle']], 0.05),
  ],
  correct: [
    s([[784, 0, 0.09, 'sine'], [1175, 0.08, 0.16, 'sine']], 0.07),
    s([[659, 0, 0.09, 'sine'], [988, 0.08, 0.16, 'sine']], 0.07),
    s([[880, 0, 0.09, 'sine'], [1319, 0.08, 0.16, 'sine']], 0.07),
    s(seq('sine', 0.07, 0.09, 784, 988, 1175), 0.07),
  ],
  wrong: [
    s([[220, 0, 0.12, 'triangle'], [196, 0.1, 0.16, 'triangle']], 0.07),
    s([[247, 0, 0.12, 'triangle'], [208, 0.1, 0.16, 'triangle']], 0.07),
    s([[233, 0, 0.12, 'triangle'], [175, 0.1, 0.16, 'triangle']], 0.07),
  ],
  level: [
    s([[523, 0, 0.1, 'sine'], [659, 0.1, 0.1, 'sine'], [784, 0.2, 0.1, 'sine'], [1047, 0.3, 0.25, 'sine']], 0.07),
    s(seq('sine', 0.1, 0.1, 659, 784, 1047, 1319), 0.07),
    s(seq('sine', 0.09, 0.1, 523, 784, 659, 1047, 1319), 0.07),
  ],
})

/** Koto-like plucks on a Japanese pentatonic scale (D, E♭, G, A, B♭). */
const KOTO = kit({
  tap: each('triangle', 0.12, 0.06, 587, 784, 440, 622, 880),
  open: [
    s([[392, 0, 0.12, 'triangle'], [587, 0.05, 0.16, 'triangle']], 0.05),
    s([[440, 0, 0.12, 'triangle'], [622, 0.05, 0.16, 'triangle']], 0.05),
    s([[294, 0, 0.12, 'triangle'], [440, 0.05, 0.16, 'triangle']], 0.05),
    s([[587, 0, 0.12, 'triangle'], [784, 0.05, 0.16, 'triangle']], 0.05),
  ],
  flip: [
    s([[440, 0, 0.1, 'triangle'], [622, 0.04, 0.14, 'triangle']], 0.05),
    s([[587, 0, 0.1, 'triangle'], [784, 0.04, 0.14, 'triangle']], 0.05),
    s([[392, 0, 0.1, 'triangle'], [466, 0.04, 0.14, 'triangle']], 0.05),
  ],
  correct: [
    s([[587, 0, 0.16, 'triangle'], [784, 0.09, 0.18, 'triangle'], [932, 0.18, 0.3, 'triangle']], 0.08),
    s(seq('triangle', 0.09, 0.17, 440, 587, 784), 0.08),
    s(seq('triangle', 0.09, 0.17, 784, 932, 1175), 0.07),
    s(seq('triangle', 0.08, 0.16, 392, 466, 587, 784), 0.08),
  ],
  wrong: [
    s([[311, 0, 0.18, 'triangle'], [294, 0.12, 0.3, 'triangle']], 0.08),
    s([[233, 0, 0.18, 'triangle'], [220, 0.12, 0.3, 'triangle']], 0.08),
    s([[311, 0, 0.14, 'triangle'], [294, 0.1, 0.14, 'triangle'], [220, 0.2, 0.3, 'triangle']], 0.08),
  ],
  level: [
    s([[294, 0, 0.2, 'triangle'], [392, 0.12, 0.2, 'triangle'], [440, 0.24, 0.2, 'triangle'], [587, 0.36, 0.2, 'triangle'], [932, 0.48, 0.5, 'triangle']], 0.08),
    s(seq('triangle', 0.12, 0.2, 294, 440, 587, 784, 1175), 0.08),
    s(seq('triangle', 0.11, 0.2, 392, 466, 587, 784, 932, 1175), 0.08),
  ],
})

/** Washi paper: muted low plucks, a brush swish, and the thud of a seal being stamped. */
const PAPER = kit({
  ...KOTO,
  tap: each('triangle', 0.07, 0.06, 294, 392, 330, 440),
  flip: glides('triangle', 0.09, 0.04, [1200, 700], [1000, 600], [1400, 800]),
  wrong: [
    s([[150, 0, 0.22, 'sine', 90]], 0.14),
    s([[170, 0, 0.22, 'sine', 100]], 0.14),
    s([[130, 0, 0.26, 'sine', 80]], 0.14),
  ],
})

/** Castle: stately low koto, with the castle drum for misses and fanfares. */
const CASTLE = kit({
  ...KOTO,
  tap: each('triangle', 0.14, 0.06, 294, 392, 440, 311, 466),
  wrong: [
    s([[110, 0, 0.28, 'sine', 60]], 0.18),
    s([[98, 0, 0.3, 'sine', 55]], 0.18),
    s([[110, 0, 0.14, 'sine', 70], [100, 0.18, 0.28, 'sine', 55]], 0.16),
  ],
  level: [
    s([[110, 0, 0.2, 'sine', 60], [294, 0.22, 0.2, 'triangle'], [392, 0.34, 0.2, 'triangle'], [587, 0.46, 0.2, 'triangle'], [784, 0.58, 0.5, 'triangle']], 0.11),
    s([[110, 0, 0.16, 'sine', 60], [110, 0.18, 0.16, 'sine', 60], [110, 0.36, 0.2, 'sine', 60], [440, 0.56, 0.2, 'triangle'], [587, 0.68, 0.2, 'triangle'], [880, 0.8, 0.5, 'triangle']], 0.11),
    s([[98, 0, 0.25, 'sine', 55], [392, 0.25, 0.2, 'triangle'], [466, 0.37, 0.2, 'triangle'], [587, 0.49, 0.2, 'triangle'], [932, 0.61, 0.5, 'triangle']], 0.11),
  ],
})

/** Wood block, shuriken and taiko for the ninja theme. */
const SHINOBI = kit({
  ...KOTO,
  tap: each('square', 0.03, 0.025, 1400, 1250, 1600, 1100),
  flip: glides('triangle', 0.03, 0.05, [1800, 900], [2000, 1000], [1500, 800], [900, 1700]),
  wrong: [
    s([[90, 0, 0.25, 'sine', 50]], 0.2),
    s([[100, 0, 0.25, 'sine', 55]], 0.2),
    s([[90, 0, 0.12, 'sine', 55], [80, 0.16, 0.25, 'sine', 45]], 0.18),
  ],
  level: [
    s([[110, 0, 0.2, 'sine', 60], [110, 0.22, 0.2, 'sine', 60], [587, 0.45, 0.2, 'triangle'], [932, 0.6, 0.45, 'triangle']], 0.12),
    s([[100, 0, 0.14, 'sine', 55], [100, 0.15, 0.14, 'sine', 55], [120, 0.3, 0.2, 'sine', 60], [440, 0.5, 0.18, 'triangle'], [587, 0.62, 0.18, 'triangle'], [784, 0.74, 0.45, 'triangle']], 0.12),
    s([[1400, 0, 0.03, 'square'], [1400, 0.1, 0.03, 'square'], [110, 0.2, 0.22, 'sine', 60], [784, 0.42, 0.2, 'triangle'], [1175, 0.56, 0.45, 'triangle']], 0.1),
  ],
})

/** Square-wave chiptune for the 8-bit theme. */
const CHIP = kit({
  tap: each('square', 0.04, 0.025, 1046, 1175, 880, 1319, 784),
  open: [
    s([[784, 0, 0.04, 'square'], [1046, 0.04, 0.05, 'square']], 0.025),
    s([[659, 0, 0.04, 'square'], [880, 0.04, 0.05, 'square']], 0.025),
    s([[880, 0, 0.04, 'square'], [1175, 0.04, 0.05, 'square']], 0.025),
  ],
  flip: glides('square', 0.06, 0.025, [600, 1200], [500, 1000], [700, 1400]),
  correct: [
    s([[988, 0, 0.07, 'square'], [1319, 0.07, 0.16, 'square']], 0.035), // coin
    s(seq('square', 0.06, 0.07, 784, 1046, 1319), 0.035),
    s([[1046, 0, 0.07, 'square'], [1568, 0.07, 0.16, 'square']], 0.035),
    s(seq('square', 0.05, 0.06, 659, 784, 988, 1319), 0.035),
  ],
  wrong: [
    s([[200, 0, 0.25, 'square', 100]], 0.035),
    s([[233, 0, 0.1, 'square'], [175, 0.1, 0.2, 'square']], 0.035),
    s([[150, 0, 0.28, 'square', 75]], 0.035),
  ],
  level: [
    s([[523, 0, 0.08, 'square'], [659, 0.08, 0.08, 'square'], [784, 0.16, 0.08, 'square'], [1047, 0.24, 0.08, 'square'], [784, 0.32, 0.08, 'square'], [1047, 0.4, 0.3, 'square']], 0.035),
    s(seq('square', 0.07, 0.07, 523, 659, 784, 1047, 1319, 1568), 0.035),
    s([[784, 0, 0.06, 'square'], [784, 0.08, 0.06, 'square'], [784, 0.16, 0.06, 'square'], [1047, 0.24, 0.16, 'square'], [932, 0.42, 0.08, 'square'], [1047, 0.5, 0.3, 'square']], 0.035),
  ],
})

/** Bright, bubbly arcade pops for Akihabara. */
const NEON = kit({
  ...CHIP,
  tap: glides('sine', 0.05, 0.05, [1200, 1800], [1000, 1600], [1400, 2000], [900, 1500], [1100, 1900]),
  open: glides('sine', 0.08, 0.05, [900, 1600], [800, 1400], [1000, 1800]),
  flip: glides('square', 0.06, 0.025, [600, 1200], [800, 1600], [1200, 600]),
  correct: [
    s([[1046, 0, 0.06, 'square'], [1568, 0.06, 0.06, 'square'], [2093, 0.12, 0.14, 'sine']], 0.035),
    s([[1175, 0, 0.06, 'square'], [1568, 0.06, 0.06, 'square'], [2349, 0.12, 0.14, 'sine']], 0.035),
    s([[880, 0, 0.06, 'square'], [1319, 0.06, 0.06, 'square'], [1760, 0.12, 0.14, 'sine']], 0.035),
    s([[1046, 0, 0.05, 'square'], [1319, 0.05, 0.05, 'square'], [1568, 0.1, 0.05, 'square'], [2093, 0.15, 0.14, 'sine']], 0.035),
  ],
  wrong: [
    s([[200, 0, 0.25, 'square', 100]], 0.035),
    s([[400, 0, 0.3, 'sawtooth', 90]], 0.03), // power-down
    s([[233, 0, 0.1, 'square'], [175, 0.1, 0.2, 'square']], 0.035),
  ],
})

/** Engine sweeps for Midnight Drift. */
const DRIFT = kit({
  tap: glides('sawtooth', 0.05, 0.03, [160, 120], [180, 130], [140, 110], [200, 150]),
  open: glides('sawtooth', 0.12, 0.03, [120, 240], [140, 280], [100, 220]),
  flip: glides('sawtooth', 0.08, 0.025, [300, 600], [350, 700], [260, 520]),
  correct: [
    s([[220, 0, 0.25, 'sawtooth', 660], [880, 0.2, 0.12, 'square']], 0.03),
    s([[200, 0, 0.25, 'sawtooth', 600], [988, 0.2, 0.12, 'square']], 0.03),
    s([[247, 0, 0.25, 'sawtooth', 740], [1047, 0.2, 0.12, 'square']], 0.03),
    s([[180, 0, 0.12, 'sawtooth', 360], [240, 0.12, 0.16, 'sawtooth', 720], [1175, 0.26, 0.12, 'square']], 0.03),
  ],
  wrong: [
    s([[180, 0, 0.3, 'sawtooth', 70]], 0.04),
    s([[220, 0, 0.32, 'sawtooth', 80]], 0.04),
    s([[150, 0, 0.12, 'sawtooth', 90], [120, 0.14, 0.22, 'sawtooth', 60]], 0.04), // stall
  ],
  level: [
    s([[110, 0, 0.5, 'sawtooth', 880], [1046, 0.45, 0.12, 'square'], [1318, 0.57, 0.3, 'square']], 0.03),
    // Up through the gears.
    s([[110, 0, 0.2, 'sawtooth', 330], [165, 0.2, 0.2, 'sawtooth', 495], [220, 0.4, 0.3, 'sawtooth', 880], [1318, 0.68, 0.3, 'square']], 0.03),
    s([[130, 0, 0.45, 'sawtooth', 780], [784, 0.42, 0.1, 'square'], [1046, 0.52, 0.1, 'square'], [1568, 0.62, 0.3, 'square']], 0.03),
  ],
})

/** Water drops over koto, for Enoshima. */
const WATER = kit({
  ...KOTO,
  tap: glides('sine', 0.06, 0.05, [700, 1400], [600, 1200], [800, 1600], [650, 1100], [900, 1500]),
  open: glides('sine', 0.08, 0.05, [500, 1200], [450, 900], [600, 1300]),
  flip: glides('sine', 0.06, 0.05, [900, 1500], [1000, 1700], [800, 1300]),
})

/** Forest: wood knocks, birdsong and an owl, for Nature. */
const FOREST = kit({
  tap: each('triangle', 0.04, 0.06, 420, 500, 360, 560),
  open: [
    s([[1500, 0, 0.06, 'sine', 2100]], 0.04),
    s([[1700, 0, 0.05, 'sine', 2300], [1700, 0.08, 0.06, 'sine', 2300]], 0.035),
    s([[1300, 0, 0.07, 'sine', 1900]], 0.04),
  ],
  flip: [
    s([[900, 0, 0.06, 'sine', 1500]], 0.05),
    s([[2000, 0, 0.05, 'sine', 1500]], 0.035), // a leaf falls
    s([[1000, 0, 0.06, 'sine', 1700]], 0.05),
  ],
  correct: [
    s([[1400, 0, 0.08, 'sine', 2000], [1600, 0.1, 0.08, 'sine', 2200], [2000, 0.2, 0.18, 'sine']], 0.04),
    s([[1800, 0, 0.06, 'sine', 2400], [1800, 0.08, 0.06, 'sine', 2400], [2200, 0.16, 0.18, 'sine', 1900]], 0.04),
    s([[1200, 0, 0.1, 'sine', 1800], [1800, 0.11, 0.2, 'sine', 2300]], 0.04),
    s(seq('triangle', 0.09, 0.16, 587, 784, 880), 0.07),
  ],
  wrong: [
    s([[330, 0, 0.18, 'sine', 300], [262, 0.2, 0.25, 'sine', 247]], 0.08), // owl
    s([[311, 0, 0.18, 'sine', 285], [247, 0.2, 0.25, 'sine', 233]], 0.08),
    s([[300, 0, 0.3, 'sine', 240]], 0.08),
  ],
  level: [
    s([...seq('triangle', 0.11, 0.18, 392, 440, 587, 784), [1800, 0.5, 0.08, 'sine', 2400], [2200, 0.6, 0.2, 'sine']], 0.06),
    s([[1400, 0, 0.08, 'sine', 2000], [1600, 0.1, 0.08, 'sine', 2200], [1800, 0.2, 0.08, 'sine', 2400], [2000, 0.3, 0.08, 'sine', 2600], [2400, 0.42, 0.3, 'sine']], 0.04),
    s([...seq('triangle', 0.11, 0.18, 294, 440, 587, 880), [2000, 0.5, 0.25, 'sine', 2500]], 0.06),
  ],
})

/** Ocean: everything is bubbles, rising when right and sinking when wrong. */
const BUBBLES = kit({
  tap: glides('sine', 0.06, 0.05, [420, 840], [520, 1000], [360, 760], [600, 1150], [470, 900]),
  open: [
    s([[400, 0, 0.07, 'sine', 800], [600, 0.06, 0.08, 'sine', 1200]], 0.05),
    s([[350, 0, 0.07, 'sine', 700], [520, 0.06, 0.08, 'sine', 1050]], 0.05),
    s([[460, 0, 0.07, 'sine', 900], [680, 0.06, 0.08, 'sine', 1350]], 0.05),
  ],
  flip: glides('sine', 0.07, 0.05, [700, 1300], [850, 1500], [600, 1100]),
  correct: [
    s([[500, 0, 0.07, 'sine', 900], [700, 0.08, 0.07, 'sine', 1200], [1000, 0.16, 0.14, 'sine', 1700]], 0.06),
    s([[440, 0, 0.07, 'sine', 800], [620, 0.08, 0.07, 'sine', 1100], [900, 0.16, 0.14, 'sine', 1550]], 0.06),
    s([[600, 0, 0.07, 'sine', 1050], [900, 0.09, 0.16, 'sine', 1600]], 0.06),
    s([[520, 0, 0.06, 'sine', 900], [640, 0.07, 0.06, 'sine', 1100], [800, 0.14, 0.06, 'sine', 1350], [1100, 0.21, 0.14, 'sine', 1800]], 0.055),
  ],
  wrong: [
    s([[420, 0, 0.3, 'sine', 140]], 0.09),
    s([[360, 0, 0.14, 'sine', 220], [260, 0.14, 0.26, 'sine', 110]], 0.09),
    s([[500, 0, 0.35, 'sine', 160]], 0.09),
  ],
  level: [
    s([[400, 0, 0.07, 'sine', 750], [500, 0.09, 0.07, 'sine', 950], [650, 0.18, 0.07, 'sine', 1200], [850, 0.27, 0.07, 'sine', 1500], [1100, 0.36, 0.1, 'sine', 1900], [1568, 0.5, 0.4, 'sine']], 0.06),
    s([[350, 0, 0.35, 'sine', 1400], [1175, 0.36, 0.12, 'sine'], [1568, 0.48, 0.4, 'sine']], 0.06),
    s([[450, 0, 0.07, 'sine', 850], [450, 0.08, 0.07, 'sine', 850], [700, 0.18, 0.07, 'sine', 1300], [700, 0.26, 0.07, 'sine', 1300], [1000, 0.36, 0.12, 'sine', 1800], [1760, 0.52, 0.4, 'sine']], 0.06),
  ],
})

/** Dawn sky: small morning bells and the first birds. */
const DAWN = kit({
  tap: each('sine', 0.08, 0.045, 784, 988, 880, 1175, 1319),
  open: [
    s([[1600, 0, 0.05, 'sine', 2200]], 0.035),
    s([[784, 0, 0.06, 'sine'], [1175, 0.05, 0.1, 'sine']], 0.04),
    s([[1800, 0, 0.05, 'sine', 2400]], 0.035),
  ],
  flip: [
    s([[1700, 0, 0.04, 'sine', 2300], [1700, 0.07, 0.05, 'sine', 2300]], 0.035),
    s([[1500, 0, 0.04, 'sine', 2100], [1900, 0.07, 0.05, 'sine', 2500]], 0.035),
    s([[2100, 0, 0.04, 'sine', 1700], [1700, 0.07, 0.05, 'sine', 2300]], 0.035),
  ],
  correct: [
    s(seq('sine', 0.09, 0.14, 784, 988, 1175), 0.06),
    s(seq('sine', 0.09, 0.14, 587, 784, 988), 0.06),
    s(seq('sine', 0.09, 0.14, 988, 1175, 1568), 0.055),
    s(seq('sine', 0.08, 0.12, 784, 880, 988, 1319), 0.06),
  ],
  wrong: [
    s([[247, 0, 0.16, 'sine'], [220, 0.13, 0.25, 'sine']], 0.08),
    s([[294, 0, 0.16, 'sine'], [247, 0.13, 0.25, 'sine']], 0.08),
    s([[220, 0, 0.16, 'sine'], [196, 0.13, 0.25, 'sine']], 0.08),
  ],
  level: [
    s(seq('sine', 0.12, 0.18, 392, 494, 587, 784, 988), 0.07), // sunrise
    s([...seq('sine', 0.12, 0.18, 392, 587, 784, 1175), [1800, 0.56, 0.06, 'sine', 2400], [1800, 0.66, 0.1, 'sine', 2400]], 0.06),
    s(seq('sine', 0.1, 0.16, 294, 392, 494, 587, 784, 1175), 0.07),
  ],
})

/** Fireflies: a glass wind chime, crickets and a frog on a summer night. */
const FIREFLIES = kit({
  tap: each('sine', 0.1, 0.03, 2093, 1865, 2349, 1568),
  open: [
    s([[1568, 0, 0.1, 'sine'], [2093, 0.06, 0.2, 'sine']], 0.03),
    s([[1865, 0, 0.1, 'sine'], [2349, 0.06, 0.2, 'sine']], 0.03),
    s([[1397, 0, 0.1, 'sine'], [1865, 0.06, 0.2, 'sine']], 0.03),
  ],
  flip: [
    s(seq('sine', 0.035, 0.02, 3800, 3800, 3800, 3800), 0.02), // cricket
    s(seq('sine', 0.03, 0.02, 4200, 4200, 4200, 4200, 4200), 0.018),
    s(seq('sine', 0.04, 0.02, 3500, 3500, 3500), 0.02),
  ],
  correct: [
    s([[2093, 0, 0.2, 'sine'], [1568, 0.1, 0.2, 'sine'], [2349, 0.2, 0.4, 'sine']], 0.035),
    s([[1865, 0, 0.2, 'sine'], [2349, 0.1, 0.2, 'sine'], [2794, 0.2, 0.4, 'sine']], 0.03),
    s([[1568, 0, 0.2, 'sine'], [2093, 0.12, 0.4, 'sine']], 0.035),
    s([[2349, 0, 0.15, 'sine'], [2093, 0.08, 0.15, 'sine'], [1568, 0.16, 0.15, 'sine'], [2093, 0.24, 0.4, 'sine']], 0.032),
  ],
  wrong: [
    s([[180, 0, 0.1, 'triangle', 150], [180, 0.14, 0.16, 'triangle', 140]], 0.08), // frog
    s([[160, 0, 0.1, 'triangle', 135], [160, 0.14, 0.16, 'triangle', 125]], 0.08),
    s([[200, 0, 0.22, 'triangle', 140]], 0.08),
  ],
  level: [
    s(seq('sine', 0.1, 0.2, 1175, 1397, 1568, 2093, 2349), 0.035),
    s([...seq('sine', 0.035, 0.02, 3800, 3800, 3800, 3800), [1568, 0.2, 0.2, 'sine'], [2093, 0.32, 0.2, 'sine'], [2349, 0.44, 0.5, 'sine']], 0.03),
    s(seq('sine', 0.09, 0.2, 2349, 2093, 1568, 1397, 1568, 2093), 0.035),
  ],
})

/** Floating kana: a toy marimba. */
const MARIMBA = kit({
  tap: each('triangle', 0.07, 0.06, 523, 659, 587, 784, 880),
  open: [
    s([[523, 0, 0.06, 'triangle'], [784, 0.05, 0.1, 'triangle']], 0.055),
    s([[587, 0, 0.06, 'triangle'], [880, 0.05, 0.1, 'triangle']], 0.055),
    s([[659, 0, 0.06, 'triangle'], [1047, 0.05, 0.1, 'triangle']], 0.055),
  ],
  flip: [
    s([[784, 0, 0.05, 'triangle'], [659, 0.04, 0.08, 'triangle']], 0.055),
    s([[880, 0, 0.05, 'triangle'], [784, 0.04, 0.08, 'triangle']], 0.055),
    s([[659, 0, 0.05, 'triangle'], [523, 0.04, 0.08, 'triangle']], 0.055),
  ],
  correct: [
    s(seq('triangle', 0.07, 0.1, 523, 659, 784, 1047), 0.07),
    s(seq('triangle', 0.07, 0.1, 659, 784, 1047), 0.07),
    s(seq('triangle', 0.07, 0.1, 587, 784, 880, 1175), 0.07),
    s(seq('triangle', 0.06, 0.09, 784, 659, 784, 1047), 0.07),
  ],
  wrong: [
    s([[262, 0, 0.1, 'triangle'], [233, 0.09, 0.2, 'triangle']], 0.08),
    s([[294, 0, 0.1, 'triangle'], [247, 0.09, 0.2, 'triangle']], 0.08),
    s([[262, 0, 0.08, 'triangle'], [262, 0.09, 0.08, 'triangle'], [208, 0.18, 0.2, 'triangle']], 0.08),
  ],
  level: [
    s(seq('triangle', 0.08, 0.1, 523, 659, 784, 1047, 1319, 1568), 0.07),
    s(seq('triangle', 0.08, 0.1, 523, 784, 659, 1047, 784, 1319), 0.07),
    s(seq('triangle', 0.07, 0.1, 392, 523, 659, 784, 1047, 784, 1047), 0.07),
  ],
})

/** Snowfall: a quiet celesta, and a far-off temple bell for misses. */
const SNOW = kit({
  tap: each('sine', 0.1, 0.035, 1319, 1175, 1568, 1047, 1760),
  open: [
    s([[1047, 0, 0.1, 'sine'], [1568, 0.06, 0.16, 'sine']], 0.035),
    s([[1175, 0, 0.1, 'sine'], [1760, 0.06, 0.16, 'sine']], 0.035),
    s([[880, 0, 0.1, 'sine'], [1319, 0.06, 0.16, 'sine']], 0.035),
  ],
  flip: [
    s([[1568, 0, 0.08, 'sine'], [1319, 0.05, 0.12, 'sine']], 0.035),
    s([[1760, 0, 0.08, 'sine'], [1568, 0.05, 0.12, 'sine']], 0.035),
    s([[1319, 0, 0.08, 'sine'], [1047, 0.05, 0.12, 'sine']], 0.035),
  ],
  correct: [
    s(seq('sine', 0.1, 0.18, 1047, 1319, 1568), 0.045),
    s(seq('sine', 0.1, 0.18, 880, 1175, 1760), 0.045),
    s(seq('sine', 0.1, 0.18, 1319, 1568, 2093), 0.04),
    s(seq('sine', 0.09, 0.16, 1568, 1319, 1568, 2093), 0.04),
  ],
  wrong: [
    s([[196, 0, 0.45, 'sine']], 0.1),
    s([[175, 0, 0.45, 'sine']], 0.1),
    s([[196, 0, 0.3, 'sine'], [185, 0.3, 0.45, 'sine']], 0.09),
  ],
  level: [
    s(seq('sine', 0.13, 0.2, 784, 1047, 1319, 1568, 2093), 0.045),
    s(seq('sine', 0.11, 0.2, 2093, 1568, 1319, 1047, 1319, 1568, 2093), 0.04), // snow drifting down, then up
    s([...seq('sine', 0.13, 0.2, 880, 1175, 1319, 1760), [196, 0.6, 0.6, 'sine']], 0.05),
  ],
})

/** Sitar plucks with a little upward glide (meend) and tabla strokes, for the India theme. */
const SITAR = kit({
  tap: glides('sine', 0.06, 0.07, [880, 520], [800, 480], [940, 560], [1000, 600]), // tabla "na"
  open: glides('sawtooth', 0.18, 0.03, [523, 540], [587, 602], [392, 404]),
  flip: glides('sawtooth', 0.16, 0.03, [659, 680], [784, 802], [587, 602]),
  correct: [
    s([[523, 0, 0.16, 'sawtooth', 535], [659, 0.1, 0.16, 'sawtooth', 672], [784, 0.2, 0.35, 'sawtooth', 800]], 0.03),
    s(bend('sawtooth', 0.1, 0.16, 1.022, 392, 523, 659), 0.03),
    s(bend('sawtooth', 0.1, 0.16, 1.022, 659, 740, 988), 0.03),
    s(bend('sawtooth', 0.08, 0.14, 1.022, 523, 587, 659, 784), 0.03),
  ],
  wrong: [
    s([[140, 0, 0.32, 'sine', 85]], 0.2), // tabla "ge"
    s([[160, 0, 0.32, 'sine', 90]], 0.2),
    s([[120, 0, 0.14, 'sine', 80], [140, 0.16, 0.3, 'sine', 80]], 0.18),
  ],
  level: [
    s([[262, 0, 0.12, 'sine', 160], [523, 0.12, 0.14, 'sawtooth', 535], [587, 0.24, 0.14, 'sawtooth', 600], [740, 0.36, 0.14, 'sawtooth', 755], [784, 0.48, 0.5, 'sawtooth', 800]], 0.035),
    s([[262, 0, 0.1, 'sine', 160], [262, 0.12, 0.1, 'sine', 160], [392, 0.24, 0.14, 'sawtooth', 400], [523, 0.36, 0.14, 'sawtooth', 535], [659, 0.48, 0.14, 'sawtooth', 672], [1047, 0.6, 0.5, 'sawtooth', 1068]], 0.035),
    s([[784, 0, 0.14, 'sawtooth', 800], [740, 0.12, 0.14, 'sawtooth', 755], [659, 0.24, 0.14, 'sawtooth', 672], [784, 0.36, 0.14, 'sawtooth', 800], [1047, 0.48, 0.5, 'sawtooth', 1068], [262, 0.48, 0.14, 'sine', 160]], 0.035),
  ],
})

/** Bright jukebox bells for the USA theme. */
const JUKEBOX = kit({
  tap: each('triangle', 0.06, 0.05, 1318, 1175, 1568, 1046),
  open: [
    s([[988, 0, 0.06, 'triangle'], [1318, 0.05, 0.08, 'triangle']], 0.05),
    s([[784, 0, 0.06, 'triangle'], [1046, 0.05, 0.08, 'triangle']], 0.05),
    s([[1046, 0, 0.06, 'triangle'], [1568, 0.05, 0.08, 'triangle']], 0.05),
  ],
  flip: glides('square', 0.05, 0.025, [784, 1046], [659, 880], [880, 1175]),
  correct: [
    s([[1046, 0, 0.1, 'triangle'], [1318, 0.08, 0.1, 'triangle'], [1568, 0.16, 0.25, 'triangle']], 0.07),
    s(seq('triangle', 0.08, 0.1, 784, 1046, 1318), 0.07),
    s(seq('triangle', 0.07, 0.09, 1046, 1245, 1318, 1568), 0.07), // a bluesy slide into the third
    s(seq('triangle', 0.08, 0.1, 1318, 1568, 2093), 0.06),
  ],
  wrong: [
    s([[311, 0, 0.14, 'square'], [277, 0.12, 0.22, 'square']], 0.03),
    s([[262, 0, 0.14, 'square'], [233, 0.12, 0.22, 'square']], 0.03),
    s([[349, 0, 0.1, 'square'], [311, 0.1, 0.1, 'square'], [277, 0.2, 0.22, 'square']], 0.03),
  ],
  level: [
    s([[523, 0, 0.1, 'triangle'], [659, 0.1, 0.1, 'triangle'], [784, 0.2, 0.1, 'triangle'], [1046, 0.3, 0.1, 'triangle'], [784, 0.4, 0.08, 'triangle'], [1046, 0.48, 0.4, 'triangle']], 0.07),
    s(seq('triangle', 0.09, 0.1, 523, 659, 784, 880, 932, 880, 784, 1046), 0.07), // boogie
    s(seq('triangle', 0.08, 0.1, 784, 784, 1046, 1318, 1568, 2093), 0.065),
  ],
})

/** Westminster chimes (Big Ben) for the UK theme: the right answers ring the real changes. */
const BIGBEN = kit({
  tap: each('sine', 0.08, 0.05, 1244, 988, 1109, 1319),
  open: [
    s([[831, 0, 0.12, 'sine'], [1244, 0.06, 0.14, 'sine']], 0.05),
    s([[740, 0, 0.12, 'sine'], [1109, 0.06, 0.14, 'sine']], 0.05),
    s([[659, 0, 0.12, 'sine'], [988, 0.06, 0.14, 'sine']], 0.05),
  ],
  flip: each('sine', 0.1, 0.06, 932, 831, 988),
  correct: [
    s([[831, 0, 0.25, 'sine'], [659, 0.18, 0.25, 'sine'], [740, 0.36, 0.25, 'sine'], [494, 0.54, 0.45, 'sine']], 0.08),
    s(seq('sine', 0.18, 0.25, 659, 831, 740, 494), 0.08),
    s(seq('sine', 0.18, 0.25, 659, 740, 831, 659), 0.08),
    s(seq('sine', 0.18, 0.25, 831, 740, 659, 494), 0.08),
    s(seq('sine', 0.18, 0.25, 494, 740, 831, 659), 0.08),
  ],
  wrong: [
    s([[165, 0, 0.5, 'sine']], 0.16), // the big bell
    s([[165, 0, 0.3, 'sine'], [165, 0.34, 0.5, 'sine']], 0.14),
    s([[175, 0, 0.5, 'sine', 165]], 0.16),
  ],
  level: [
    s([[494, 0, 0.25, 'sine'], [740, 0.25, 0.25, 'sine'], [659, 0.5, 0.25, 'sine'], [831, 0.75, 0.5, 'sine'], [165, 1.2, 0.7, 'sine']], 0.08),
    s([[494, 0, 0.25, 'sine'], [740, 0.25, 0.25, 'sine'], [831, 0.5, 0.25, 'sine'], [659, 0.75, 0.5, 'sine'], [165, 1.2, 0.7, 'sine']], 0.08),
    s([[831, 0, 0.25, 'sine'], [659, 0.25, 0.25, 'sine'], [740, 0.5, 0.25, 'sine'], [494, 0.75, 0.5, 'sine'], [165, 1.2, 0.4, 'sine'], [165, 1.65, 0.7, 'sine']], 0.08),
  ],
})

/** Accordion (musette: two detuned reeds) for the France theme. */
const MUSETTE = kit({
  tap: each('triangle', 0.05, 0.05, 1046, 1175, 880, 1319),
  open: [
    s([[659, 0, 0.12, 'square'], [663, 0, 0.12, 'square']], 0.018),
    s(reeds(0, 0.07, 784), 0.018),
    s(reeds(0, 0.07, 587), 0.018),
  ],
  flip: [
    s([[784, 0, 0.1, 'square'], [789, 0, 0.1, 'square']], 0.018),
    s(reeds(0, 0.06, 880), 0.018),
    s(reeds(0, 0.06, 698), 0.018),
  ],
  correct: [
    s([[523, 0, 0.14, 'square'], [527, 0, 0.14, 'square'], [659, 0.14, 0.14, 'square'], [664, 0.14, 0.14, 'square'], [784, 0.28, 0.3, 'square'], [790, 0.28, 0.3, 'square']], 0.016),
    s(reeds(0.14, 0.14, 659, 784, 1047), 0.016),
    s(reeds(0.14, 0.14, 392, 523, 659), 0.016),
    s(reeds(0.11, 0.11, 523, 587, 659, 784), 0.016),
  ],
  wrong: [
    s([[294, 0, 0.3, 'square'], [277, 0, 0.3, 'square']], 0.018),
    s([[262, 0, 0.3, 'square'], [247, 0, 0.3, 'square']], 0.018),
    s([[311, 0, 0.14, 'square'], [294, 0, 0.14, 'square'], [262, 0.16, 0.3, 'square'], [247, 0.16, 0.3, 'square']], 0.018),
  ],
  level: [
    s([[392, 0, 0.15, 'square'], [523, 0.15, 0.15, 'square'], [659, 0.3, 0.15, 'square'], [784, 0.45, 0.15, 'square'], [659, 0.6, 0.15, 'square'], [784, 0.75, 0.45, 'square'], [788, 0.75, 0.45, 'square']], 0.016),
    s(reeds(0.14, 0.14, 523, 659, 784, 1047, 784, 1047), 0.014),
    s(reeds(0.15, 0.15, 392, 494, 587, 784, 988), 0.014),
  ],
})

/** Gayageum plucks and janggu drum for the Korea theme. */
const GAYAGEUM = kit({
  tap: glides('sine', 0.05, 0.07, [700, 380], [760, 420], [640, 350], [820, 450]), // janggu rim
  open: glides('triangle', 0.16, 0.06, [440, 452], [523, 536], [392, 402]),
  flip: glides('triangle', 0.14, 0.06, [587, 600], [659, 674], [523, 536]),
  correct: [
    s([[440, 0, 0.18, 'triangle'], [523, 0.1, 0.18, 'triangle'], [659, 0.2, 0.35, 'triangle', 672]], 0.08),
    s([[587, 0, 0.18, 'triangle'], [659, 0.1, 0.18, 'triangle'], [880, 0.2, 0.35, 'triangle', 898]], 0.08),
    s([[392, 0, 0.18, 'triangle'], [440, 0.1, 0.18, 'triangle'], [587, 0.2, 0.35, 'triangle', 600]], 0.08),
    s([[523, 0, 0.16, 'triangle'], [659, 0.09, 0.16, 'triangle'], [587, 0.18, 0.16, 'triangle'], [784, 0.27, 0.35, 'triangle', 800]], 0.08),
  ],
  wrong: [
    s([[120, 0, 0.3, 'sine', 75]], 0.18), // janggu low head
    s([[135, 0, 0.3, 'sine', 80]], 0.18),
    s([[120, 0, 0.12, 'sine', 80], [105, 0.16, 0.3, 'sine', 65]], 0.16),
  ],
  level: [
    s([[294, 0, 0.2, 'triangle'], [349, 0.14, 0.2, 'triangle'], [440, 0.28, 0.2, 'triangle'], [523, 0.42, 0.2, 'triangle'], [587, 0.56, 0.5, 'triangle', 600]], 0.08),
    s([[220, 0, 0.2, 'triangle'], [294, 0.13, 0.2, 'triangle'], [392, 0.26, 0.2, 'triangle'], [440, 0.39, 0.2, 'triangle'], [587, 0.52, 0.2, 'triangle'], [659, 0.65, 0.5, 'triangle', 672]], 0.08),
    s([[120, 0, 0.16, 'sine', 75], [440, 0.18, 0.2, 'triangle'], [523, 0.32, 0.2, 'triangle'], [659, 0.46, 0.2, 'triangle'], [880, 0.6, 0.5, 'triangle', 898]], 0.09),
  ],
})

const KITS: Partial<Record<Theme, Kit>> = {
  neutral: SOFT, slate: SOFT, contrast: SOFT, paper: PAPER,
  sakura: KOTO, castle: CASTLE, ninja: SHINOBI, nature: FOREST, enoshima: WATER, '8bit': CHIP, akihabara: NEON, drift: DRIFT,
  india: SITAR, usa: JUKEBOX, uk: BIGBEN, france: MUSETTE, korea: GAYAGEUM,
  dawn: DAWN, kana: MARIMBA, ocean: BUBBLES, fireflies: FIREFLIES, snow: SNOW,
}

/** Plucked and struck kits get a little noise "click" at the start of every sound. */
const PLUCKED = new Set<Kit>([KOTO, PAPER, CASTLE, WATER, MARIMBA])

export const kitFor = (theme: string | undefined): Kit => KITS[theme as Theme] ?? SOFT
export const isPlucked = (theme: string | undefined): boolean => PLUCKED.has(kitFor(theme))

const lastPick = new Map<Sound[], number>()

/** A variant of the theme's sound for this event, never the one that played last time. */
export function pickSound(theme: string | undefined, name: Sfx): Sound {
  const list = kitFor(theme)[name]
  const prev = lastPick.get(list)
  let i: number
  if (prev === undefined || list.length < 2) i = Math.floor(Math.random() * list.length)
  else {
    i = Math.floor(Math.random() * (list.length - 1))
    if (i >= prev) i++
  }
  lastPick.set(list, i)
  return list[i]
}
