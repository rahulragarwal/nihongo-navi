// Locate + fetch all upstream sources into scripts/.cache. Each returns null on failure.
import path from 'node:path'
import { getJson, download, extractTar, bunzip, listFiles } from './download.mjs'

async function tryIt(label, fn) {
  try {
    return await fn()
  } catch (e) {
    console.warn(`  !! ${label} unavailable: ${e.message}`)
    return null
  }
}

export async function fetchJmdict() {
  return tryIt('jmdict-simplified', async () => {
    const rel = await getJson('https://api.github.com/repos/scriptin/jmdict-simplified/releases/latest')
    const pick = (re) => {
      const a = rel.assets.find((x) => re.test(x.name))
      if (!a) throw new Error(`no asset matching ${re}`)
      return a
    }
    const jm = pick(/^jmdict-eng-common-.*\.json\.tgz$/)
    const kd = pick(/^kanjidic2-en-.*\.json\.tgz$/)
    const jmDir = await extractTar(await download(jm.browser_download_url, jm.name), 'gz')
    const kdDir = await extractTar(await download(kd.browser_download_url, kd.name), 'gz')
    const json = (d) => listFiles(d).find((f) => f.endsWith('.json'))
    return { tag: rel.tag_name, jmdict: json(jmDir), kanjidic: json(kdDir) }
  })
}

const TATOEBA = 'https://downloads.tatoeba.org/exports/'
export async function fetchTatoeba() {
  return tryIt('Tatoeba', async () => {
    const get = async (rel, name) => bunzip(await download(TATOEBA + rel, name))
    const jpn = await get('per_language/jpn/jpn_sentences.tsv.bz2', 'jpn_sentences.tsv.bz2')
    const eng = await get('per_language/eng/eng_sentences.tsv.bz2', 'eng_sentences.tsv.bz2')
    const links = await get('per_language/jpn/jpn-eng_links.tsv.bz2', 'jpn-eng_links.tsv.bz2')
    const idxDir = await extractTar(await download(TATOEBA + 'jpn_indices.tar.bz2', 'jpn_indices.tar.bz2'), 'bz2')
    const indices = listFiles(idxDir).find((f) => /indices/.test(path.basename(f)))
    if (!indices) throw new Error('jpn_indices file missing in archive')
    return { jpn, eng, links, indices }
  })
}

export async function fetchKanjium() {
  return tryIt('kanjium accents', () =>
    download('https://raw.githubusercontent.com/mifunetoshiro/kanjium/master/data/source_files/raw/accents.txt', 'kanjium-accents.txt'),
  )
}

export async function fetchKanjiVG() {
  return tryIt('KanjiVG', async () => {
    const rel = await getJson('https://api.github.com/repos/KanjiVG/kanjivg/releases/latest')
    const a = rel.assets.find((x) => /^kanjivg-.*-main\.zip$/.test(x.name))
    if (!a) throw new Error('no kanjivg-*-main.zip asset')
    return { tag: rel.tag_name, zip: await download(a.browser_download_url, a.name) }
  })
}

/** Full JMdict_e from EDRDG, used only for its priority tags (news1, nfXX, …),
 *  which jmdict-simplified reduces to a boolean. */
export async function fetchJmdictPriority() {
  return tryIt('JMdict_e priority tags', async () => {
    const gz = await download('https://www.edrdg.org/pub/Nihongo/JMdict_e.gz', 'JMdict_e.gz')
    const { gunzipSync } = await import('node:zlib')
    const fs = await import('node:fs')
    const xml = gunzipSync(fs.readFileSync(gz)).toString('utf8')
    /** @type {Map<string, string[]>} */
    const pri = new Map()
    const re = /<ent_seq>(\d+)<\/ent_seq>([\s\S]*?)<\/entry>/g
    for (let m; (m = re.exec(xml)); ) {
      const tags = [...m[2].matchAll(/<(?:ke|re)_pri>([^<]+)<\/(?:ke|re)_pri>/g)].map((x) => x[1])
      if (tags.length) pri.set(m[1], tags)
    }
    return pri
  })
}

/** KRADFILE / RADKFILE kanji components (EDRDG, CC BY-SA 4.0). */
export async function fetchKradzip() {
  return tryIt('KRADFILE/RADKFILE', () => download('http://ftp.edrdg.org/pub/Nihongo/kradzip.zip', 'kradzip.zip'))
}

/** New-JLPT kanji levels (Jonathan Waller's lists via davidluzgouveia/kanji-data, MIT). */
export async function fetchJlptNew() {
  return tryIt('new JLPT kanji lists', () =>
    download('https://raw.githubusercontent.com/davidluzgouveia/kanji-data/master/kanji.json', 'kanji-data.json'),
  )
}

/** Tatoeba "detailed" exports: same sentences plus the contributor's username, needed
 *  for CC BY 2.0 FR attribution. Optional: without them sentences carry only their id. */
export async function fetchTatoebaDetails() {
  return tryIt('Tatoeba sentence authors', async () => {
    const get = async (rel, name) => bunzip(await download(TATOEBA + rel, name))
    const jpn = await get('per_language/jpn/jpn_sentences_detailed.tsv.bz2', 'jpn_sentences_detailed.tsv.bz2')
    const eng = await get('per_language/eng/eng_sentences_detailed.tsv.bz2', 'eng_sentences_detailed.tsv.bz2')
    return { jpn, eng }
  })
}

/** Tatoeba sentence tags (tags.csv: sentence id, tag name), used to skip sentences
 *  marked as needing correction or as offensive. */
export async function fetchTatoebaTags() {
  return tryIt('Tatoeba tags', async () => {
    const dir = await extractTar(await download(TATOEBA + 'tags.tar.bz2', 'tags.tar.bz2'), 'bz2')
    const f = listFiles(dir).find((x) => /tags\.csv$/.test(x))
    if (!f) throw new Error('tags.csv missing in archive')
    return f
  })
}

/** JLPT vocabulary lists N5–N1 (open-anki-jlpt-decks by Jamie Sinclair, MIT; based on
 *  Jonathan Waller's tanos.co.uk lists). CSV: expression,reading,meaning,tags,guid */
export async function fetchJlptVocab() {
  return tryIt('JLPT vocabulary lists', async () => {
    const base = 'https://raw.githubusercontent.com/jamsinclair/open-anki-jlpt-decks/main/src/'
    const out = {}
    for (const n of [5, 4, 3]) out[n] = await download(`${base}n${n}.csv`, `jlpt-vocab-n${n}.csv`)
    return out
  })
}
