import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { ErrorBoundary, StorageNotice } from './components/ErrorBoundary'
import { registerServiceWorker } from './lib/offline'
import { installClickSounds } from './lib/sfx'
import { installTapToSpeak } from './lib/speech'
import { SpeechHelp } from './components/SpeechHelp'

// Text shared to the installed app (manifest share_target) arrives as ?text=…; show it on #/share.
{
  const q = new URLSearchParams(location.search)
  const shared = [q.get('title'), q.get('text'), q.get('url')].filter(Boolean).join('\n')
  if (shared) history.replaceState(null, '', location.pathname + '#/share/t:' + encodeURIComponent(shared))
}

// A lazy chunk from an older deploy is gone (stale tab): reload once to get the new version.
// The sessionStorage guard stops a reload loop if the chunk is really missing.
window.addEventListener('vite:preloadError', (e) => {
  const KEY = 'nn-preload-reload'
  let last = 0
  try { last = Number(sessionStorage.getItem(KEY)) || 0 } catch { /* no sessionStorage */ }
  if (Date.now() - last < 60_000) return // already tried in the last minute: let the error show
  e.preventDefault()
  try { sessionStorage.setItem(KEY, String(Date.now())) } catch { /* ignore */ }
  location.reload()
})

// (The rolling daily backup of all progress is taken by src/lib/storage.ts when it first loads.)
registerServiceWorker()
installClickSounds()
installTapToSpeak()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
    <StorageNotice />
    <SpeechHelp />
  </StrictMode>,
)
