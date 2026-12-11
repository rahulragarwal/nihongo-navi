// Hindi typed in Latin letters ("station kahan hai", "mujhe pani chahiye") → the same short
// English request the English search understands ("where is station", "i would like water"),
// so it works offline. Nouns come from a small Hindi → English word list; English nouns typed
// inside Hindi (station, hotel, ticket) pass straight through.

// Words that only Hindi has (never Japanese romaji), so their presence means "this is Hindi"
const MARKERS = new Set([
  'hai', 'hain', 'kahan', 'kahaan', 'kidhar', 'chahiye', 'chaahiye', 'kya', 'mujhe', 'mujhko', 'hame', 'humein', 'hamein',
  'mera', 'meri', 'mere', 'kitna', 'kitne', 'kitni', 'kaise', 'nahi', 'nahin', 'hoon', 'hun', 'dijiye', 'dijie', 'pasand',
  'aap', 'aapka', 'aapke', 'yeh', 'woh', 'kripya', 'kripaya', 'batao', 'bataiye', 'kaun', 'kab', 'kyun', 'kyon',
  'dhanyavad', 'dhanyawad', 'shukriya', 'namaste', 'namaskar', 'alvida', 'samajh', 'paas', 'accha', 'acha', 'theek',
  'bahut', 'aur', 'lekin', 'kal', 'aaj', 'abhi', 'chalo', 'khana', 'pani', 'paani', 'bhai', 'suprabhat',
])

// Hindi → English for everyday nouns, adjectives and verbs a traveller or beginner needs
const LEX: Record<string, string> = {
  pani: 'water', paani: 'water', khana: 'food', chai: 'tea', doodh: 'milk', chawal: 'rice', roti: 'bread', anda: 'egg',
  machli: 'fish', gosht: 'meat', phal: 'fruit', sabzi: 'vegetable', chini: 'sugar', namak: 'salt', kaafi: 'coffee',
  sharab: 'alcohol', mithai: 'sweets', nashta: 'breakfast', ghar: 'house', kamra: 'room', darwaza: 'door',
  shauchalay: 'toilet', bathroom: 'toilet', toilet: 'toilet', dukaan: 'shop', dukan: 'shop', bazaar: 'market', bazar: 'market',
  aspatal: 'hospital', haspatal: 'hospital', davai: 'medicine', dawai: 'medicine', doctor: 'doctor', daktar: 'doctor',
  police: 'police', thana: 'police station', mandir: 'temple', school: 'school', vidyalay: 'school', kitab: 'book', kitaab: 'book',
  kalam: 'pen', kagaz: 'paper', paisa: 'money', paise: 'money', rupaye: 'money', tikat: 'ticket', ticket: 'ticket',
  rail: 'train', railgadi: 'train', gaadi: 'car', gadi: 'car', bus: 'bus', hawai: 'airport', hawaiadda: 'airport',
  sadak: 'road', rasta: 'way', raasta: 'way', naksha: 'map', shahar: 'city', gaon: 'village', desh: 'country',
  dost: 'friend', mitra: 'friend', parivar: 'family', maa: 'mother', mata: 'mother', pita: 'father', papa: 'father',
  bhai: 'older brother', behen: 'older sister', bahan: 'older sister', beta: 'son', beti: 'daughter', bachcha: 'child', baccha: 'child',
  aadmi: 'man', aurat: 'woman', log: 'people', naam: 'name', kaam: 'work', samay: 'time', waqt: 'time', ghadi: 'watch',
  din: 'day', raat: 'night', subah: 'morning', shaam: 'evening', aaj: 'today', kal: 'tomorrow', saal: 'year', mahina: 'month',
  hafta: 'week', barish: 'rain', baarish: 'rain', dhoop: 'sunshine', mausam: 'weather', kapde: 'clothes', joote: 'shoes',
  chhata: 'umbrella', phone: 'phone', mobile: 'phone', kutta: 'dog', billi: 'cat', phool: 'flower', ped: 'tree', pahad: 'mountain',
  samudra: 'sea', nadi: 'river', bhasha: 'language', japani: 'japanese', hindi: 'hindi', angrezi: 'english',
  vidyarthi: 'student', chhatra: 'student', adhyapak: 'teacher', shikshak: 'teacher', teacher: 'teacher', student: 'student',
  chabi: 'key', chaabi: 'key', bistar: 'bed', kursi: 'chair', mez: 'table', khidki: 'window', sabun: 'soap', tauliya: 'towel',
  achha: 'good', accha: 'good', bura: 'bad', bada: 'big', chhota: 'small', garam: 'hot', thanda: 'cold', sasta: 'cheap',
  mehenga: 'expensive', sundar: 'beautiful', naya: 'new', purana: 'old', swadisht: 'delicious', jaldi: 'quickly',
  kya: 'what', yeh: 'this', ye: 'this', woh: 'that', wo: 'that', yahan: 'here', wahan: 'there',
}

// Whole phrases first: greetings and set expressions
const PHRASES: [RegExp, string][] = [
  [/^(dhanyavaa?d|dhanyawaa?d|shukriya|thank you)( ji)?$/, 'thank you'],
  [/^(namaste|namaskar|hello|hi)( ji)?$/, 'hello'],
  [/^(alvida|phir milenge|bye)$/, 'goodbye'],
  [/^(suprabhat|good morning)$/, 'good morning'],
  [/^(shubh ratri|good night)$/, 'good night'],
  [/^(maaf (kijiye|karo|kijiyega)|kshama (kijiye|karein)|sorry)$/, 'excuse me'],
  [/^((mujhe )?samajh (nahi|nahin) (aaya|aya)|main (nahi|nahin) samjha)$/, "i don't understand"],
  [/^(haan|ji haan|ha)$/, 'yes'],
  [/^(nahi|nahin|ji nahi)$/, 'no'],
  [/^(aap kaise hain|kaise ho|aap kaise ho)$/, 'how are you'],
]

// Sentence patterns → the English pattern the English search knows. X is a noun phrase.
const PATTERNS: [RegExp, (x: string) => string][] = [
  [/^(?<x>.+?) (?:kahan|kahaan|kaha|kidhar) (?:hai|hain|he)$/, (x) => `where is ${x}`],
  [/^(?<x>.+?) (?:kitne|kitna|kitni)(?: ka| ki| ke)? (?:hai|hain|he)$/, (x) => `how much is ${x}`],
  [/^(?<x>.+?) (?:ka|ki|ke) (?:daam|keemat|kimat) (?:kya|kitna) (?:hai|he)$/, (x) => `how much is ${x}`],
  [/^(?:kya )?(?:aapke|aap ke|tumhare) paas (?<x>.+?) (?:hai|hain|he)(?: kya)?$/, (x) => `do you have ${x}`],
  [/^(?<x>.+?) (?:hai|he) kya$/, (x) => `do you have ${x}`],
  [/^(?<x>.+?) kya (?:hai|hain|he)$/, (x) => `what is ${x}`],
  [/^(?:mujhe|hame|humein|hamein|mujhko) (?<x>.+?) (?:chahiye|chaahiye)$/, (x) => `i would like ${x}`],
  [/^(?<x>.+?) (?:chahiye|chaahiye)$/, (x) => `i would like ${x}`],
  [/^(?:kripya |kripaya )?(?<x>.+?) (?:de dijiye|dijiye|dijie|dena|do)$/, (x) => `${x} please`],
  [/^(?:mujhe|hame|humein|mujhko) (?<x>.+?) pasand (?:hai|he|hain)$/, (x) => `i like ${x}`],
  [/^(?:main|mai|mein) (?<x>.+?) (?:hoon|hu|hun)$/, (x) => `i am ${x}`],
  [/^(?:yeh|ye|ya) (?<x>.+?) (?:hai|he)$/, (x) => `this is ${x}`],
]

const DROP = new Set(['ek', 'koi', 'kuch', 'thoda', 'thodi', 'sa', 'si', 'wala', 'wali', 'ji', 'please', 'kripya'])

/** Is this Latin text Hindi rather than Japanese romaji or English? */
export function looksHindi(input: string): boolean {
  const words = input.toLowerCase().replace(/[^a-z ]/g, ' ').split(/\s+/).filter(Boolean)
  if (!words.length) return false
  if (words.some((w) => MARKERS.has(w))) return true
  return PHRASES.some(([re]) => re.test(words.join(' ')))
}

/** Hindi noun phrase → English, word by word ("thanda pani" → "cold water"). */
function nounToEnglish(x: string): string {
  return x.split(' ').filter((w) => w && !DROP.has(w)).map((w) => LEX[w] ?? w).join(' ')
}

export type HindiQuery = { english: string; pattern: boolean }

/** The English request this Hindi means, for the English search. */
export function hindiToEnglish(input: string): HindiQuery {
  const text = input.toLowerCase().replace(/[?.!,।]/g, ' ').replace(/\s+/g, ' ').trim()
  for (const [re, en] of PHRASES) if (re.test(text)) return { english: en, pattern: true }
  for (const [re, make] of PATTERNS) {
    const m = text.match(re)
    if (!m) continue
    const x = m.groups?.x
    if (x) return { english: make(nounToEnglish(x.trim())), pattern: true }
  }
  return { english: nounToEnglish(text.split(' ').filter((w) => !MARKERS.has(w) || LEX[w]).join(' ')), pattern: false }
}

// Pattern words the English search splits out, shown back in Hindi
const EN_HI: Record<string, string> = { where: 'कहाँ', much: 'कितना', how: 'कैसे', what: 'क्या', have: 'है', like: 'पसंद', would: 'चाहिए', this: 'यह', that: 'वह', 'thank you': 'धन्यवाद', hello: 'नमस्ते', goodbye: 'अलविदा', yes: 'हाँ', no: 'नहीं' }

/** English word → the Hindi the learner typed for it ("water" → "पानी"), for labels. */
export function hindiLabels(input: string, toScript: (s: string) => string): Record<string, string> {
  const out: Record<string, string> = { ...EN_HI }
  for (const w of input.toLowerCase().split(/[^a-z]+/).filter(Boolean)) {
    const en = LEX[w] ?? (MARKERS.has(w) ? null : w)
    if (en) out[en] = toScript(w)
  }
  return out
}
