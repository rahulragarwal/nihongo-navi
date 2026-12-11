import { CREDITS, DATA_CHANGES } from '../data/credits'

export function Credits() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-extrabold text-ink">Credits</h2>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          日本語ナビ runs entirely in your browser. Its dictionary, kanji and example sentences come from these open
          projects. Thank you to everyone who built them. Because some are share-alike, the generated data files in this
          app are shared under CC BY-SA too.
        </p>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {CREDITS.map((c) => (
          <li key={c.name} className="rounded-2xl border border-line bg-card p-4">
            <a href={c.url} target="_blank" rel="noreferrer" className="font-bold text-ink underline-offset-2 hover:underline">
              {c.name}
            </a>
            <p className="mt-1 text-sm text-ink">{c.use}</p>
            <p className="mt-2 text-xs text-muted">{c.author}</p>
            <a href={c.licenseUrl} target="_blank" rel="noreferrer" className="mt-1 inline-block text-xs text-muted underline">
              {c.license}
            </a>
          </li>
        ))}
      </ul>
      <section className="rounded-2xl border border-line bg-card p-4">
        <h3 className="font-display text-lg font-bold text-ink">What we changed</h3>
        <p className="mt-1 text-sm text-muted">The licences ask us to say how the data was adapted:</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink">
          {DATA_CHANGES.map((c) => <li key={c}>{c}</li>)}
        </ul>
        <p className="mt-3 text-sm text-muted">
          The app's code is © Nihongo Navi, all rights reserved. The data files (<code>data/</code>) are shared under CC BY-SA 4.0, KanjiVG
          parts under CC BY-SA 3.0 and Tatoeba sentences under CC BY 2.0 FR; every example sentence links to its page on
          Tatoeba. Details: <a href={`${import.meta.env.BASE_URL}data/LICENSE.txt`} target="_blank" rel="noreferrer" className="underline">data/LICENSE.txt</a>.
        </p>
      </section>
      <p className="text-xs text-muted">
        Fonts from Google Fonts (SIL Open Font License). Speech uses your device's built-in Japanese voice.
      </p>
    </div>
  )
}
