// Attribution for the data in public/data/ (built by scripts/build-data.mjs).
// Share-alike sources mean the generated data files are themselves CC BY-SA.

export type Credit = {
  name: string
  /** What the app uses it for. */
  use: string
  author: string
  url: string
  license: string
  licenseUrl: string
}

export const CREDITS: Credit[] = [
  {
    name: 'KRADFILE / RADKFILE',
    use: 'Kanji components for search by parts',
    author: 'Electronic Dictionary Research and Development Group (EDRDG)',
    url: 'https://www.edrdg.org/krad/kradinf.html',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://www.edrdg.org/edrdg/licence.html',
  },
  {
    name: 'JLPT kanji lists (N3–N1)',
    use: 'Which kanji belong to the N3, N2 and N1 decks',
    author: 'Jonathan Waller (tanos.co.uk), via davidluzgouveia/kanji-data',
    url: 'https://github.com/davidluzgouveia/kanji-data',
    license: 'MIT',
    licenseUrl: 'https://github.com/davidluzgouveia/kanji-data/blob/master/LICENSE',
  },
  {
    name: 'JMdict',
    use: 'Word meanings, readings, parts of speech and commonness',
    author: 'Electronic Dictionary Research and Development Group (EDRDG)',
    url: 'https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://www.edrdg.org/edrdg/licence.html',
  },
  {
    name: 'KANJIDIC2',
    use: 'Kanji meanings, readings, stroke counts, grades, frequency and JLPT levels',
    author: 'Electronic Dictionary Research and Development Group (EDRDG)',
    url: 'https://www.edrdg.org/wiki/index.php/KANJIDIC_Project',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://www.edrdg.org/edrdg/licence.html',
  },
  {
    name: 'jmdict-simplified',
    use: 'JSON conversion of JMdict and KANJIDIC2',
    author: 'Anton Kovalyov (scriptin) and contributors',
    url: 'https://github.com/scriptin/jmdict-simplified',
    license: 'CC BY-SA 4.0 (data)',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
  {
    name: 'Tatoeba',
    use: 'Example sentences, their English translations and the Japanese word index',
    author: 'Tatoeba contributors',
    url: 'https://tatoeba.org',
    license: 'CC BY 2.0 FR',
    licenseUrl: 'https://creativecommons.org/licenses/by/2.0/fr/',
  },
  {
    name: 'Kanjium',
    use: 'Pitch accent numbers',
    author: 'mifunetoshiro and contributors',
    url: 'https://github.com/mifunetoshiro/kanjium',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
  {
    name: 'KanjiVG',
    use: 'Kanji stroke order paths',
    author: 'Ulrich Apel and contributors',
    url: 'https://kanjivg.tagaini.net',
    license: 'CC BY-SA 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
  },
  {
    name: 'kuromoji.js + IPADIC',
    use: 'Splitting example sentences into words at build time (not shipped to the browser)',
    author: 'Takuya Asano; IPADIC by NAIST',
    url: 'https://github.com/takuyaa/kuromoji.js',
    license: 'Apache 2.0 (kuromoji.js), IPADIC licence (dictionary)',
    licenseUrl: 'https://github.com/takuyaa/kuromoji.js/blob/master/LICENSE-2.0.txt',
  },
]
