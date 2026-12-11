// Time of day for the "Dawn sky" theme. Tiny on purpose: settings.ts imports it to pick
// light or dark tokens before the (lazy) scene has loaded.

/**
 * The local hour as a fraction (13.5 = 1:30 pm). For screenshots and testing,
 * `?scene-hour=6.5` in the page URL pins the hour; anything else is ignored.
 */
export function sceneHour(now = new Date()): number {
  try {
    const q = new URLSearchParams(location.search).get('scene-hour')
    const n = q === null || q === '' ? NaN : Number(q)
    if (Number.isFinite(n) && n >= 0 && n < 24) return n
  } catch { /* no location (tests) */ }
  return now.getHours() + now.getMinutes() / 60
}

/** Dark tokens from just after sunset until first light. Keep in step with index.html. */
export const DARK_FROM = 18.75
export const LIGHT_FROM = 6

export function skyDark(h = sceneHour()): boolean {
  return h < LIGHT_FROM || h >= DARK_FROM
}
