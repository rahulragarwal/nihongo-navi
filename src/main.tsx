import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { registerServiceWorker } from './lib/offline'
import { installClickSounds } from './lib/sfx'
import { installTapToSpeak } from './lib/speech'

registerServiceWorker()
installClickSounds()
installTapToSpeak()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
