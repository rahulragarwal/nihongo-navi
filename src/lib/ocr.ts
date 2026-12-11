// Read Japanese text from a photo with tesseract.js, entirely in the browser.
// The engine and the Japanese model come from tesseract.js's default CDN the first time
// and are cached by the browser after that.

export type OcrProgress = { label: string; progress: number }

const JP = '\\u3000-\\u30ff\\u3400-\\u9fff\\uf900-\\ufaff\\uff00-\\uffef々〆'

/** Tesseract puts spaces between Japanese characters and breaks lines where the picture did: undo both. */
export function cleanJapanese(raw: string): string {
  const between = new RegExp(`([${JP}])[ \\t]+(?=[${JP}])`, 'g')
  const wrapped = new RegExp(`([${JP}])\\n(?=[${JP}])`, 'g')
  return raw
    .replace(/\r/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(between, '$1')
    .replace(between, '$1') // second pass for single characters between spaces
    .split(/\n{2,}/) // paragraphs stay apart; wrapped lines inside one are joined
    .map((p) => p.replace(wrapped, '$1'))
    .join('\n')
    .split('\n').map((l) => l.trim()).filter(Boolean).join('\n')
}

const LABELS: Record<string, string> = {
  'loading tesseract core': 'Loading the reader',
  'initializing tesseract': 'Starting up',
  'loading language traineddata': 'Downloading the Japanese model',
  'initializing api': 'Getting ready',
  'recognizing text': 'Reading the text',
}

/** Recognise Japanese text in an image. `vertical` uses the model for top-to-bottom writing. */
export async function recognizeJapanese(
  image: File | Blob,
  { vertical = false, onProgress }: { vertical?: boolean; onProgress?: (p: OcrProgress) => void } = {},
): Promise<string> {
  const { createWorker } = await import('tesseract.js')
  const worker = await createWorker(vertical ? 'jpn_vert' : 'jpn', 1, {
    logger: (m) => onProgress?.({ label: LABELS[m.status] ?? m.status, progress: m.progress ?? 0 }),
  })
  try {
    const { data } = await worker.recognize(image)
    return cleanJapanese(data.text ?? '')
  } finally {
    await worker.terminate()
  }
}
