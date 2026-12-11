// Mount point for the animated scenery themes. Tiny and always loaded; the scenes
// themselves (Scene.tsx and its CSS) load only when an animated theme is picked.
import { lazy, Suspense, useSyncExternalStore } from 'react'
import { THEMES, themeDark, useSettings } from '../../lib/settings'

const Scene = lazy(() => import('./Scene'))

const RM = '(prefers-reduced-motion: reduce)'
const subscribeRM = (f: () => void) => {
  const mq = window.matchMedia(RM)
  mq.addEventListener('change', f)
  return () => mq.removeEventListener('change', f)
}
const reducedMotion = () => window.matchMedia(RM).matches

export function SceneLayer() {
  const [s] = useSettings()
  const reduced = useSyncExternalStore(subscribeRM, reducedMotion, () => true)
  const info = THEMES.find((t) => t.key === s.theme)
  if (!info?.scene) return null
  return (
    // Fixed behind everything (negative z-index under the page's own stacking context), never clickable.
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden select-none print:hidden">
      <Suspense fallback={null}>
        <Scene theme={info.key} animate={s.motion && !reduced} dark={themeDark(info, s.mode)} />
      </Suspense>
    </div>
  )
}
