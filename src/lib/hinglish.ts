// Roman Hindi ("mera naam kya hai") → Devanagari (मेरा नाम क्या है), so Hindi speakers can type
// in Latin letters and see their words in their own script before they are turned into Japanese.
// A loose, ITRANS-like scheme tuned for how people actually type Hindi in chats.

const CONS: [string, string][] = [
  ['ksh', 'क्ष'], ['chh', 'छ'], ['shh', 'ष'], ['gya', 'ज्ञ'],
  ['kh', 'ख'], ['gh', 'घ'], ['ch', 'च'], ['jh', 'झ'], ['th', 'थ'], ['dh', 'ध'], ['ph', 'फ'], ['bh', 'भ'],
  ['sh', 'श'], ['ng', 'ं'],
  ['k', 'क'], ['g', 'ग'], ['c', 'क'], ['j', 'ज'], ['t', 'त'], ['d', 'द'], ['n', 'न'], ['p', 'प'], ['b', 'ब'],
  ['m', 'म'], ['y', 'य'], ['r', 'र'], ['l', 'ल'], ['v', 'व'], ['w', 'व'], ['s', 'स'], ['h', 'ह'],
  ['f', 'फ़'], ['z', 'ज़'], ['q', 'क़'], ['x', 'क्स'],
]
// Longest first: vowel spelling → [independent letter, matra]
const VOW: [string, string, string][] = [
  ['aa', 'आ', 'ा'], ['ai', 'ऐ', 'ै'], ['au', 'औ', 'ौ'], ['ee', 'ई', 'ी'], ['ii', 'ई', 'ी'], ['oo', 'ऊ', 'ू'],
  ['uu', 'ऊ', 'ू'], ['a', 'अ', ''], ['i', 'इ', 'ि'], ['u', 'उ', 'ु'], ['e', 'ए', 'े'], ['o', 'ओ', 'ो'],
]

// Common words whose casual spelling the rules get wrong
const WORDS: Record<string, string> = {
  main: 'मैं', mai: 'मैं', mein: 'में', me: 'में', hai: 'है', hain: 'हैं', hoon: 'हूँ', hu: 'हूँ', hun: 'हूँ',
  kya: 'क्या', kyun: 'क्यों', kyon: 'क्यों', nahi: 'नहीं', nahin: 'नहीं', haan: 'हाँ', ha: 'हाँ',
  aap: 'आप', ap: 'आप', tum: 'तुम', mera: 'मेरा', meri: 'मेरी', mere: 'मेरे', yeh: 'यह', ye: 'ये', woh: 'वह', wo: 'वो',
  kahan: 'कहाँ', kaha: 'कहाँ', kaise: 'कैसे', kaisa: 'कैसा', kitna: 'कितना', kitne: 'कितने', kab: 'कब',
  ka: 'का', ki: 'की', ke: 'के', ko: 'को', se: 'से', par: 'पर', aur: 'और', bhi: 'भी', toh: 'तो', to: 'तो',
  naam: 'नाम', pani: 'पानी', paani: 'पानी', khana: 'खाना', station: 'स्टेशन', dhanyavad: 'धन्यवाद',
  thanda: 'ठंडा', thandi: 'ठंडी', garam: 'गरम', chahiye: 'चाहिए', chaahiye: 'चाहिए', dijiye: 'दीजिए', kripya: 'कृपया',
  mujhe: 'मुझे', hume: 'हमें', humein: 'हमें', kidhar: 'किधर', yahan: 'यहाँ', wahan: 'वहाँ', bahut: 'बहुत', thoda: 'थोड़ा',
  pasand: 'पसंद', daam: 'दाम', keemat: 'कीमत', paas: 'पास', kitab: 'किताब', kitaab: 'किताब', chai: 'चाय', doodh: 'दूध',
  dukaan: 'दुकान', dukan: 'दुकान', ghar: 'घर', kamra: 'कमरा', raasta: 'रास्ता', rasta: 'रास्ता', samajh: 'समझ', aaya: 'आया',
  hindi: 'हिन्दी', japani: 'जापानी', vidyarthi: 'विद्यार्थी', dost: 'दोस्त', subah: 'सुबह', shaam: 'शाम', raat: 'रात',
  shukriya: 'शुक्रिया', namaste: 'नमस्ते', accha: 'अच्छा', acha: 'अच्छा', theek: 'ठीक', thik: 'ठीक',
}

function word(w: string): string {
  const lower = w.toLowerCase()
  if (WORDS[lower]) return WORDS[lower]
  let out = ''
  let i = 0
  let afterCons = false
  let prev = ''
  while (i < lower.length) {
    const rest = lower.slice(i)
    const v = VOW.find(([s]) => rest.startsWith(s))
    if (v) {
      // A final 'a' in casual typing is almost always long: mera, khana, accha
      const long = v[0] === 'a' && i + 1 === lower.length && afterCons
      out += long ? 'ा' : afterCons ? v[2] : v[1]
      i += v[0].length
      afterCons = false
      prev = ''
      continue
    }
    const c = CONS.find(([s]) => rest.startsWith(s))
    if (c) {
      if (c[1] === 'ं') { out += afterCons ? 'ं' : 'ंग'; i += 2; afterCons = false; continue }
      // Join consonants only where Hindi spelling does (dhanyavad, accha, pyaar); elsewhere the
      // unwritten a is dropped in reading anyway (milte → मिलते, not मिल्ते)
      if (afterCons && (/^[yrvw]/.test(c[0]) || c[1] === prev || (prev === 'च' && c[1] === 'छ'))) out += '्'
      out += c[1]
      prev = c[1]
      i += c[0].length
      afterCons = true
      continue
    }
    out += rest[0]
    i++
    afterCons = false
  }
  return out
}

/** Transliterate roman Hindi to Devanagari, word by word; punctuation and digits stay. */
export function toHindiScript(text: string): string {
  return text.replace(/[A-Za-z]+/g, word)
}

/** True when the text is Latin letters only (what Hindi mode lets people type). */
export function isLatin(text: string): boolean {
  return /[A-Za-z]/.test(text) && !/[^\u0020-\u007E\s]/.test(text)
}
