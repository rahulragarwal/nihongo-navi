# nihongo-navi 日本語ナビ

A free Japanese learning app that runs entirely in the browser: no backend, no account, no tracking.
Live at **https://rahulragarwal.github.io/nihongo-navi/**. The in-app user manual is at `#/help`.

## Features

- **Look up anything.** Type romaji, kana, kanji or English, or draw a kanji. Works for single words, conjugated forms (食べました) and whole sentences, with or without spaces (名前は何ですか). English requests such as "where is the station" become ready Japanese sentences.
- **Understand sentences.** Words are colour-coded by role (topic, object, action, detail, particle). Tabs show word by word, what can be dropped, the spoken form, and ways to say it from keigo to slang. Short forms and contractions are explained.
- **Words in depth.** Hiragana, katakana and kanji; meanings; part of speech; how common the word is; a daily-talk ↔ official-letters meter; pitch accent; formal-to-casual forms with romaji; example sentences.
- **Learn.** A 10-step path (kana, word order, aizuchi, particles, keigo, numbers, conjugation, chunks, questions, speaking) plus grammar, time and dates, katakana, pitch accent, culture, typing, and a travel phrasebook.
- **Revise.** Spaced-repetition flashcards for kana, JLPT N5–N1 kanji and your own saved words. Includes leech drills and Anki/CSV export.
- **Practice.** Particle quiz, sentence builder, listening, translation, reading, conjugation drills, dictation and cloze, numbers/time/counters, speaking check, kana typing, memory match and a daily challenge.
- **Tools.**
  - My words, with notes and tags.
  - Kanji explorer, including search by parts.
  - Writing practice that checks each stroke.
  - Reader with photo OCR and vertical text.
  - Stats heatmap and printable worksheets.
  - An optional AI tutor that runs in the browser (WebGPU).
- **Comfort.**
  - Tap any Japanese to hear it, and results can be read aloud automatically.
  - Theme-specific interface sounds.
  - Themes (Sakura, Castle, Shinobi, Midnight Drift, 8-bit and more), dark mode and a colour-blind palette.
  - Text size, furigana that fades as you learn, and an English or Hindi interface.
- **Your data stays yours.**
  - Progress lives in localStorage.
  - Backup and restore with a file, or move progress to another device with a QR code or link (nothing is uploaded).
  - A daily reminder as a calendar (.ics) file.
- **Installable PWA.** Works offline, with optional downloadable dictionary packs. When installed, it also receives text shared from other apps.

## Run locally

```
npm install
npm run dev        # http://localhost:5173/nihongo-navi/
```

The dictionary data in `public/data` is committed, so it doesn't need rebuilding to run the app.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run build` | Type-check and build to `dist/`, then generate the service worker asset list and offline packs |
| `npm run build:data` | Rebuild `public/data`: dictionary, sentences, kanji (N5–N1, parts, words), stroke data and the English index. Downloads are cached in `scripts/.cache` |
| `npm run build:pages` | Write static SEO pages for ~3,000 common words to `dist/w/`, plus `sitemap-words.xml` |
| `npm run deploy` | Build, add word pages, and publish `dist/` to the `gh-pages` branch |
| `npm run lint` | oxlint |

## Project layout

- `src/components`: pages and UI (`learn/`, `practice/`, `kanji/`, `write/`, `reader/`, `tutor/`, `mywords/`, `stats/`, `print/`, `share/`)
- `src/lib`: dictionary access, romaji, sentence analysis and segmentation, conjugation and deinflection, SRS, sounds, speech, settings, i18n, offline
- `src/data`: hand-written lessons, samples, practice items and phrases
- `scripts`: data build, word pages, service worker and deploy

Stack: React 19, Vite, TypeScript, Tailwind CSS v4, wanakana. Optional, loaded on demand: tesseract.js (OCR), @mlc-ai/web-llm (AI tutor), qrcode.

## Data and licences

- JMdict, KANJIDIC2 and KRADFILE/RADKFILE (EDRDG, CC BY-SA 4.0)
- Tatoeba sentences (CC BY 2.0 FR)
- KanjiVG stroke data (CC BY-SA 3.0)
- Kanjium pitch accents
- JLPT N3–N1 lists by Jonathan Waller via davidluzgouveia/kanji-data (MIT)

Because some sources are share-alike, the generated files in `public/data` are CC BY-SA. Full credits are in the app at `#/credits`.

## Disclaimer

Readings, meanings, sentence breakdowns, alternative phrasings and English searches are generated automatically from open data and simple rules. They can be wrong. Check anything important with a teacher or native speaker.
