// Hindi interface: every English string on the page is shown in Hindi. Hand-written strings
// (i18n.ts) come first; everything else goes through the browser's on-device translator
// (Chrome 138+, en → hi). Japanese ([lang="ja"]), inputs and code are never touched.
// Only text node values change, so React keeps working: when it writes new English, the
// observer sees it and translates that too.
import { translate } from './i18n'
import { pairStatus, translateText } from './translate'

const ATTRS = ['placeholder', 'title', 'aria-label'] as const
const SKIP = 'script, style, textarea, input, select, code, pre, [lang="ja"], [data-notranslate], .nn-hi-banner'
const LATIN = /[A-Za-z]{2,}/

let on = false
let observer: MutationObserver | null = null
let machine: 'available' | 'off' = 'off'
const cache = new Map<string, string>()
const pending = new Map<string, Promise<string | null>>()
const originals = new Map<Text, string>() // node → English it held when we translated it
const written = new WeakMap<Text, string>() // node → Hindi we wrote (ignore our own mutations)
const attrOriginals = new Map<Element, Record<string, string>>()

function hindiFor(text: string): string | null | Promise<string | null> {
  const fixed = translate('hi', text)
  if (fixed !== text) return fixed
  if (cache.has(text)) return cache.get(text)!
  if (machine !== 'available') return null
  let p = pending.get(text)
  if (!p) {
    p = translateText(text, 'en', 'hi').then((r) => {
      if (r) cache.set(text, r)
      pending.delete(text)
      return r
    })
    pending.set(text, p)
  }
  return p
}

function skip(el: Element | null): boolean {
  return !el || !!el.closest(SKIP)
}

function doText(node: Text) {
  const value = node.nodeValue ?? ''
  if (written.get(node) === value) return
  const core = value.trim()
  if (!LATIN.test(core) || skip(node.parentElement)) return
  const lead = value.slice(0, value.indexOf(core[0]))
  const trail = value.slice(lead.length + core.length)
  const put = (hi: string | null) => {
    if (!on || !hi || node.nodeValue !== value) return
    const next = lead + hi + trail
    if (originals.size > 3000) for (const n of originals.keys()) if (!n.isConnected) originals.delete(n)
    originals.set(node, value)
    written.set(node, next)
    node.nodeValue = next
  }
  const r = hindiFor(core)
  if (r instanceof Promise) void r.then(put)
  else put(r)
}

function doAttrs(el: Element) {
  if (skip(el)) return
  for (const a of ATTRS) {
    const v = el.getAttribute(a)
    if (!v || !LATIN.test(v)) continue
    const saved = attrOriginals.get(el) ?? {}
    if (saved[`hi:${a}`] === v) continue
    const put = (hi: string | null) => {
      if (!on || !hi || el.getAttribute(a) !== v) return
      saved[a] = v
      saved[`hi:${a}`] = hi
      attrOriginals.set(el, saved)
      el.setAttribute(a, hi)
    }
    const r = hindiFor(v)
    if (r instanceof Promise) void r.then(put)
    else put(r)
  }
}

function walk(root: Node) {
  if (root.nodeType === Node.TEXT_NODE) return doText(root as Text)
  if (!(root instanceof Element)) return
  if (root.matches(SKIP)) return
  doAttrs(root)
  root.querySelectorAll('[placeholder], [title], [aria-label]').forEach(doAttrs)
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  for (let n = tw.nextNode(); n; n = tw.nextNode()) doText(n as Text)
}

function banner(kind: 'download' | 'unavailable' | null, progress?: number) {
  document.querySelector('.nn-hi-banner')?.remove()
  if (!kind || sessionStorage.getItem('nn-hi-banner') === 'closed') return
  const box = document.createElement('div')
  box.className = 'nn-hi-banner fixed inset-x-3 bottom-3 z-50 mx-auto flex max-w-xl flex-wrap items-center gap-2 rounded-2xl border border-line bg-card p-3 text-sm shadow-lg print:hidden'
  box.setAttribute('role', 'status')
  const text = document.createElement('p')
  text.className = 'min-w-0 flex-1'
  text.textContent = kind === 'download'
    ? progress !== undefined
      ? `हिन्दी अनुवाद डाउनलोड हो रहा है… ${Math.round(progress * 100)}%`
      : 'पूरे ऐप को हिन्दी में देखने के लिए एक बार हिन्दी अनुवाद डाउनलोड करें। यह आपके डिवाइस पर ही चलता है।'
    : 'इस ब्राउज़र में अपने-आप हिन्दी अनुवाद उपलब्ध नहीं है, इसलिए कुछ हिस्से अंग्रेज़ी में दिखेंगे। पूरे हिन्दी के लिए Chrome (138 या नया) इस्तेमाल करें।'
  box.append(text)
  if (kind === 'download' && progress === undefined) {
    const go = document.createElement('button')
    go.className = 'min-h-11 rounded-full bg-ink px-4 py-1 text-card'
    go.textContent = 'डाउनलोड करें'
    go.onclick = async () => {
      banner('download', 0)
      const ok = await translateText('Hello', 'en', 'hi', (p) => banner('download', p))
      if (ok) { machine = 'available'; banner(null); walk(document.body) } else banner('unavailable')
    }
    box.append(go)
  }
  const close = document.createElement('button')
  close.className = 'min-h-11 rounded-full border border-line px-3 py-1'
  close.textContent = 'बंद करें'
  close.onclick = () => { sessionStorage.setItem('nn-hi-banner', 'closed'); box.remove() }
  box.append(close)
  document.body.append(box)
}

async function start() {
  const status = await pairStatus('en', 'hi')
  if (!on) return
  machine = status === 'available' ? 'available' : 'off'
  banner(status === 'available' ? null : status === 'unavailable' ? 'unavailable' : 'download')
  walk(document.body)
  observer = new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === 'characterData') doText(m.target as Text)
      else if (m.type === 'attributes') doAttrs(m.target as Element)
      else m.addedNodes.forEach(walk)
    }
  })
  observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: [...ATTRS] })
}

function stop() {
  observer?.disconnect()
  observer = null
  banner(null)
  for (const [node, en] of originals) if (node.isConnected && written.get(node) === node.nodeValue) node.nodeValue = en
  originals.clear()
  for (const [el, saved] of attrOriginals) for (const a of ATTRS) if (saved[a] && el.getAttribute(a) === saved[`hi:${a}`]) el.setAttribute(a, saved[a])
  attrOriginals.clear()
}

/** Turn the Hindi page translation on or off (called whenever settings apply). */
export function setUiLanguage(lang: 'en' | 'hi') {
  const want = lang === 'hi'
  if (want === on) return
  on = want
  if (want) void start()
  else stop()
}
