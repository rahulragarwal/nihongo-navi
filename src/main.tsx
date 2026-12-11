import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { registerServiceWorker } from './lib/offline'
import { installClickSounds } from './lib/sfx'
import { installTapToSpeak } from './lib/speech'

// Text shared to the installed app (manifest share_target) arrives as ?text=…; show it on #/share.
{
  const q = new URLSearchParams(location.search)
  const shared = [q.get('title'), q.get('text'), q.get('url')].filter(Boolean).join('\n')
  if (shared) history.replaceState(null, '', location.pathname + '#/share/t:' + encodeURIComponent(shared))
}

registerServiceWorker()
installClickSounds()
installTapToSpeak()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
