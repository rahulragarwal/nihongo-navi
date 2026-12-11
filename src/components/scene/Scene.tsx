// Animated scenery behind the page for the scene themes (lazy-loaded by SceneLayer).
// Big shapes are CSS / inline SVG; small moving things share one <canvas> per scene.
import type { Theme } from '../../lib/settings'
import { Dawn } from './dawn'
import { Fireflies } from './fireflies'
import { Kana } from './kana'
import { Ocean } from './ocean'
import { Snow } from './snow'
import './scene.css'

export default function Scene({ theme, animate, dark }: { theme: Theme; animate: boolean; dark: boolean }) {
  switch (theme) {
    case 'dawn': return <Dawn animate={animate} />
    case 'kana': return <Kana animate={animate} dark={dark} />
    case 'ocean': return <Ocean animate={animate} dark={dark} />
    case 'fireflies': return <Fireflies animate={animate} />
    case 'snow': return <Snow animate={animate} dark={dark} />
    default: return null
  }
}
