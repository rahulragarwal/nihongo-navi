import { useEffect, useState } from 'react'
import { canSpeak, hasJapaneseVoice } from '../../lib/speech'

/** True once the browser offers a Japanese voice (voices often load a moment after the page). */
export function useHasVoice() {
  const [has, setHas] = useState(() => hasJapaneseVoice())
  useEffect(() => {
    if (!canSpeak) return
    const update = () => setHas(hasJapaneseVoice())
    window.speechSynthesis.addEventListener('voiceschanged', update)
    const t = window.setTimeout(update, 800)
    return () => { window.speechSynthesis.removeEventListener('voiceschanged', update); window.clearTimeout(t) }
  }, [])
  return has
}
