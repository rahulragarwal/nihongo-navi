# nihongo-navi 日本語ナビ

Type a Japanese word in romaji and see it in hiragana, katakana and kanji, along with its formal and casual forms, example sentences with the particles highlighted, where the word fits, and whether people say it in daily talk or mostly write it in official documents.

Frontend only. It works offline by default, and you can connect your own Claude, ChatGPT or Gemini key if you want AI explanations.

## Run locally
```
npm install
npm run dev
```

## Deploy
Push to `main`. The workflow in `.github/workflows/deploy.yml` builds the site and publishes it to GitHub Pages.
In the repo, go to **Settings → Pages → Source** and choose **GitHub Actions**.

## Roadmap
1. ✅ Romaji → hiragana/katakana, sound-by-sound breakdown, particle and punctuation guide, responsive layout
2. Offline dictionary (JMdict): kanji, meanings, formal/casual forms
3. Example sentences (Tatoeba) with color-coded particles
4. Scenario tags and the daily-talk ↔ official meter
5. Optional AI (bring your own key): Claude / ChatGPT / Gemini
6. Saved words, flashcards, installable PWA
