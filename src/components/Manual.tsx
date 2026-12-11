import type { ReactNode } from 'react'

// The user manual at #/help: every feature, how to reach it, and tips.

type Section = { id: string; title: string; jp: string; body: ReactNode }

const J = ({ children }: { children: ReactNode }) => <span lang="ja" className="font-display font-bold">{children}</span>
const Go = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} className="font-medium text-ink underline underline-offset-4">{children}</a>
)
const Steps = ({ items }: { items: ReactNode[] }) => (
  <ul className="mt-2 list-disc space-y-1.5 pl-5">{items.map((x, i) => <li key={i}>{x}</li>)}</ul>
)

const SECTIONS: Section[] = [
  {
    id: 'start', title: 'Getting started', jp: 'はじめに',
    body: (
      <>
        <p>日本語ナビ (Nihongo Navi) is a free Japanese study app that runs in your browser. There is no account: your progress is saved on this device only.</p>
        <Steps items={[
          <>New to Japanese? Start the <Go href="#/learn/">10-step Learn path</Go>: kana first, then word order, particles and polite speech.</>,
          <>Type any word or sentence in the search box on <Go href="#/">Look up</Go> to see what it means and how it is built.</>,
          <>Come back daily to <Go href="#/revise">Flashcards</Go>: a few minutes of review keeps your streak going.</>,
          <>On a phone, use your browser's “Add to Home screen” / “Install app” to use it like an app, even offline.</>,
        ]} />
      </>
    ),
  },
  {
    id: 'lookup', title: 'Look up words and sentences', jp: '検索',
    body: (
      <>
        <p>The search box understands several kinds of input:</p>
        <Steps items={[
          <><b>Romaji</b>: <code>taberu</code> → <J>食べる</J>. Long vowels: <code>ou</code>, <code>ei</code>; katakana long mark with <code>-</code> (<code>ko-hi-</code> → <J>コーヒー</J>); small っ by doubling (<code>kitte</code>).</>,
          <><b>Kana or kanji</b> from a Japanese keyboard: <J>たべる</J>, <J>食べる</J>, even conjugated forms like <J>食べました</J>.</>,
          <><b>Whole sentences</b>, with or without spaces: <code>namae wa nan desu ka</code>, <J>名前は何ですか</J>.</>,
          <><b>English</b>: <code>station</code>, or short requests like <code>where is the station</code>, <code>how much is this</code>, <code>coffee please</code>: you get a ready Japanese sentence and the words for each part.</>,
          <>Results appear when you press Enter, pick a suggestion, or pause typing for a second.</>,
          <><b>Draw</b>: tap ✎ Draw and draw a kanji you can't type; pick it from the list.</>,
          <>Suggestions appear as you type; use ↑ ↓ and Enter, or tap one. Press <kbd>/</kbd> on a keyboard to jump to the search box.</>,
        ]} />
      </>
    ),
  },
  {
    id: 'results', title: 'Reading the results', jp: '結果',
    body: (
      <>
        <Steps items={[
          <><b>Words</b> lead with the usual way of writing them and the reading (other scripts are on the “Also written” line), then the meaning, how common it is, where you'll hear it (daily talk ↔ official letters), pitch accent, the polite and plain forms (tap “More forms” for honorific, humble and very casual), and example sentences.</>,
          <><b>Sentences</b> are coloured by the job each word does: <span className="font-bold text-r-topic">who/what</span>, <span className="font-bold text-r-object">object</span>, <span className="font-bold text-r-action">action</span>, <span className="font-bold text-r-detail">when/where/how</span>, and <span className="font-bold text-r-particle">particles</span>.</>,
          <>Tabs: <b>Word by word</b>, <b>What can go</b> (parts dropped in speech), <b>Spoken</b> (how people really say it) and <b>Ways to say it</b> (from very respectful to very casual). “Short forms” explains contractions such as <J>じゃない</J> ← <J>ではない</J>.</>,
          <><b>Tap any Japanese to hear it.</b> A tapped word reads just that word; particles are read as spoken (<J>は</J> = “wa”). ↗ on a word card opens it in the dictionary, and “← Back to…” returns to your sentence.</>,
          <>☆ saves a word to <Go href="#/words">My words</Go>. “✎ Write it” opens writing practice for its kanji.</>,
          <>Readings: turn on <i>Readings</i>, <i>Romaji</i> and <i>Meanings</i> to show help under the Japanese.</>,
        ]} />
      </>
    ),
  },
  {
    id: 'learn', title: 'Learn', jp: '学ぶ',
    body: (
      <Steps items={[
        <>The <Go href="#/learn/">path</Go> has 10 steps: kana, word order, aizuchi, particles, keigo, numbers, conjugation, set phrases, questions and speaking.</>,
        <>“Go further” adds grammar patterns, time and dates, katakana for foreign sounds, pitch accent, social rules, typing Japanese and <Go href="#/learn/travel">travel phrases</Go>.</>,
        <>Bookmark a topic with its ☆ button; bookmarks are listed in My words.</>,
      ]} />
    ),
  },
  {
    id: 'revise', title: 'Flashcards', jp: '復習',
    body: (
      <Steps items={[
        <>Decks: hiragana, katakana, kanji by JLPT level (N5 to N1) and your own saved words.</>,
        <>Answer honestly with Again / Hard / Good / Easy: cards you find hard come back sooner (spaced repetition).</>,
        <>Set how many new cards per day. “Leeches” are cards you keep forgetting: drill them from <Go href="#/stats">Stats</Go>.</>,
        <>Export any deck to Anki or a spreadsheet (CSV).</>,
      ]} />
    ),
  },
  {
    id: 'practice', title: 'Quizzes', jp: '練習',
    body: (
      <Steps items={[
        <>Short practice rounds with instant feedback: particle quiz, sentence builder, listening, translation and graded reading.</>,
        <>Conjugation drills, dictation and fill in the missing word, numbers / time / counters.</>,
        <>Speaking check: say a sentence and see what was heard. The browser sends the audio to its speech service (e.g. Google in Chrome).</>,
        <>Games: kana typing, memory match and a daily challenge you can share.</>,
      ]} />
    ),
  },
  {
    id: 'tools', title: 'Tools', jp: '道具',
    body: (
      <Steps items={[
        <><Go href="#/words">My words</Go>: saved words with notes and tags; study them as flashcards or export them.</>,
        <><Go href="#/kanji/">Kanji explorer</Go>: browse 2,000+ kanji by level or by their parts; see stroke order, readings, words, and write your own memory story.</>,
        <><Go href="#/write/">Writing practice</Go>: trace or write kana and kanji with a finger, mouse or pen; each stroke is checked.</>,
        <><Go href="#/read">Reader</Go>: paste Japanese, or read it from a photo, and tap words for meanings. Turn on 縦 for vertical text.</>,
        <><Go href="#/stats">Stats</Go>: a year of activity, accuracy and hardest cards. <Go href="#/print">Print</Go>: tracing sheets and vocabulary lists.</>,
        <><Go href="#/tutor">AI tutor</Go> (optional): a chat tutor that runs inside your browser after a one-time model download. It needs a recent computer with WebGPU and can make mistakes.</>,
      ]} />
    ),
  },
  {
    id: 'settings', title: 'Settings', jp: '設定',
    body: (
      <>
        <p>Open settings with the gear button at the top right, or from <b>More</b> in the menu. Language and text size are at the top.</p>
        <Steps items={[
          <><b>Language</b>: English or हिन्दी for menus and descriptions.</>,
          <><b>Theme and mode</b>: light / dark, and themes like Sakura, Castle, Shinobi, Midnight Drift and 8-bit. Colour-blind-friendly sentence colours are available.</>,
          <><b>Reading help</b>: romaji under Japanese, and readings that fade for words and kanji you already know. <b>Text size</b>: normal, large or extra large.</>,
          <><b>Sounds</b>: interface sounds (each theme has its own) and reading results aloud when found (off until you say yes).</>,
          <><b>Game mode</b>: XP, levels, badges and streaks, or turn them off for a quiet study app.</>,
          <><b>Offline</b>: choose what to download so look-ups work without a connection.</>,
          <><b>Your progress</b>: download a backup, restore it, move it to another device with a QR code or link, or add a daily study reminder to your calendar.</>,
        ]} />
      </>
    ),
  },
  {
    id: 'privacy', title: 'Privacy and limits', jp: 'プライバシー',
    body: (
      <Steps items={[
        <>No sign-in and no tracking. Progress lives in this browser; clearing site data erases it, so keep a backup.</>,
        <>Speech uses your device's voices. If nothing plays, install a Japanese voice in your system settings.</>,
        <>Meanings, sentence breakdowns, other versions and English searches are generated from open dictionaries and simple rules, so they can be wrong or sound unnatural. Check important things with a teacher or native speaker.</>,
        <>Translation uses Chrome's on-device translator (Chrome 138+); photo reading downloads a text model the first time.</>,
      ]} />
    ),
  },
  {
    id: 'trouble', title: 'Troubleshooting', jp: '困ったとき',
    body: (
      <Steps items={[
        <><b>No result for a romaji word</b>: check long vowels (<code>toukyou</code>, <code>sensei</code>) and double consonants (<code>kitte</code>).</>,
        <><b>A sentence is split oddly</b>: add spaces between words, or check each part with ↗.</>,
        <><b>No sound</b>: check the volume, the Sounds setting, and that a Japanese voice is installed.</>,
        <><b>Looks out of date</b>: reload the page; the app updates itself in the background.</>,
      ]} />
    ),
  },
]

export function Manual() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Help <span lang="ja" className="font-display text-muted">使い方</span></h1>
        <p className="mt-1 text-sm text-muted">Everything 日本語ナビ can do, and how to use it.</p>
        <div className="mt-3 flex flex-wrap gap-2 text-sm">
          <button type="button" onClick={() => window.dispatchEvent(new Event('nn-open-guide'))}
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-4 text-card sm:min-h-9">
            <span aria-hidden className="flex gap-0.5"><i className="h-2 w-2 rounded-full bg-r-topic" /><i className="h-2 w-2 rounded-full bg-r-object" /><i className="h-2 w-2 rounded-full bg-r-action" /></span>
            How to read the colours
          </button>
          <a href="#/play" className="inline-flex min-h-11 items-center rounded-full border border-line bg-card px-4 hover:border-ink sm:min-h-9">Take the 2-minute tour</a>
        </div>
      </div>
      <nav aria-label="Manual sections" className="flex flex-wrap gap-1.5 text-sm">
        {SECTIONS.map((s) => (
          <a key={s.id} href={`#/help/${s.id}`} onClick={(e) => { e.preventDefault(); document.getElementById(`m-${s.id}`)?.scrollIntoView({ behavior: 'smooth' }) }}
            className="inline-flex min-h-11 items-center rounded-full border border-line bg-card px-3 py-1.5 hover:border-ink sm:min-h-0">{s.title}</a>
        ))}
      </nav>
      {SECTIONS.map((s) => (
        <section key={s.id} id={`m-${s.id}`} className="scroll-mt-20 rounded-2xl border border-line bg-card p-4 leading-relaxed sm:p-6">
          <h2 className="flex items-baseline gap-2 text-lg font-bold">{s.title}<span lang="ja" className="font-display text-sm font-normal text-muted">{s.jp}</span></h2>
          <div className="mt-2 text-[0.95rem]">{s.body}</div>
        </section>
      ))}
    </div>
  )
}
