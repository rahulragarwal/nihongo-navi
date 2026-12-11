import { useRef, useState } from 'react'
import { recognizeJapanese, type OcrProgress } from '../../lib/ocr'
import { play } from '../../lib/sfx'

const BTN = 'inline-flex min-h-11 cursor-pointer items-center rounded-full border border-line bg-card px-4 py-2 text-sm hover:border-ink sm:min-h-0'

/** "Read from image": photo or file → on-device OCR → text handed to the reader. */
export function ImageReader({ onText }: { onText: (text: string) => void }) {
  const [vertical, setVertical] = useState(false)
  const [progress, setProgress] = useState<OcrProgress | null>(null)
  const [error, setError] = useState('')
  const [preview, setPreview] = useState<string | null>(null)
  const busy = progress !== null
  const camera = useRef<HTMLInputElement>(null)
  const file = useRef<HTMLInputElement>(null)

  const read = async (f: File | undefined) => {
    if (!f) return
    setError('')
    if (preview) URL.revokeObjectURL(preview)
    setPreview(URL.createObjectURL(f))
    setProgress({ label: 'Starting', progress: 0 })
    try {
      const text = await recognizeJapanese(f, { vertical, onProgress: setProgress })
      if (text) { onText(text); play('correct') }
      else { setError('No Japanese text found. Try a sharper, closer photo with good light.'); play('wrong') }
    } catch {
      setError('Couldn\'t read the image. Check your connection the first time (the model needs to download), then try again.')
    } finally {
      setProgress(null)
      if (camera.current) camera.current.value = ''
      if (file.current) file.current.value = ''
    }
  }

  return (
    <div className="rounded-2xl border border-line bg-card p-4">
      <h2 className="text-xs font-bold tracking-widest text-muted uppercase">Read from an image</h2>
      <p className="mt-1 text-sm text-muted">Point your camera at a sign, menu or page. Text recognition runs on your device; it downloads the Japanese text model (~15 MB) the first time.</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <label className={`${BTN} ${busy ? 'pointer-events-none opacity-50' : ''}`}>
          📷 Take a photo
          <input ref={camera} type="file" accept="image/*" capture="environment" className="sr-only" disabled={busy}
            onChange={(e) => void read(e.target.files?.[0])} />
        </label>
        <label className={`${BTN} ${busy ? 'pointer-events-none opacity-50' : ''}`}>
          🖼️ Open image
          <input ref={file} type="file" accept="image/*" className="sr-only" disabled={busy}
            onChange={(e) => void read(e.target.files?.[0])} />
        </label>
        <label className="inline-flex min-h-11 items-center gap-2 text-sm sm:min-h-0">
          <input type="checkbox" checked={vertical} onChange={(e) => setVertical(e.target.checked)} disabled={busy} className="h-4 w-4" />
          Vertical text <span lang="ja" className="text-muted">(縦書き)</span>
        </label>
      </div>
      {(busy || preview) && (
        <div className="mt-3 flex items-center gap-3">
          {preview && <img src={preview} alt="Your image" className="h-16 w-16 shrink-0 rounded-lg border border-line object-cover" />}
          {progress && (
            <div className="min-w-0 flex-1" aria-live="polite">
              <p className="text-sm">{progress.label}… {Math.round(progress.progress * 100)}%</p>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-faint" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress.progress * 100)}>
                <div className="h-full rounded-full bg-ink transition-[width] motion-reduce:transition-none" style={{ width: `${progress.progress * 100}%` }} />
              </div>
            </div>
          )}
          {!busy && !error && <p className="text-sm text-muted">Done: the text is now in the reader. Fix any misread characters by hand.</p>}
        </div>
      )}
      {error && <p className="mt-2 text-sm text-r-particle">{error}</p>}
    </div>
  )
}
