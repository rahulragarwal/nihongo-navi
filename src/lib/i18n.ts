// Interface language. English is the source text; Hindi covers the main screens
// (navigation, section descriptions, home, settings, footer). Lessons and
// dictionary meanings stay in English.
import { useSettings } from './settings'

export type Lang = 'en' | 'hi'

const HI: Record<string, string> = {
  'Look up': 'खोजें',
  'Learn': 'सीखें',
  'Revise': 'दोहराएँ',
  'Practice': 'अभ्यास',
  'Back to': 'वापस जाएँ:',
  'Romaji, kana, kanji or English: taberu': 'शब्द या वाक्य लिखें: taberu',
  'Type a word in romaji, kana or kanji. It turns into Japanese as you type.':
    'रोमाजी, काना या कांजी में कोई शब्द लिखें। लिखते ही वह जापानी में बदल जाता है। अंग्रेज़ी में भी खोज सकते हैं।',
  'Start the 10-step path →': '10 चरणों वाला रास्ता शुरू करें →',
  'Revise kana & kanji': 'काना और कांजी दोहराएँ',
  'My words': 'मेरे शब्द',
  'Kanji explorer': 'कांजी खोजें',
  'Writing practice': 'लिखने का अभ्यास',
  'Reader': 'पढ़ें',
  'Your stats': 'आपके आँकड़े',
  'Print worksheets': 'वर्कशीट प्रिंट करें',
  'AI tutor': 'AI शिक्षक',
  'Travel phrases': 'यात्रा के वाक्य',
  // Section descriptions ("Name: text")
  'Look up: type romaji, kana or kanji, a word or a whole sentence. See its reading, meaning, colour-coded parts and other ways to say it.':
    'खोजें: रोमाजी, काना, कांजी या अंग्रेज़ी में कोई शब्द या पूरा वाक्य लिखें। उसका उच्चारण, अर्थ, रंगों में बँटे हिस्से और कहने के दूसरे तरीके देखें।',
  'Learn: a 10-step path from kana to real sentences, plus short topics on grammar, politeness, numbers and more.':
    'सीखें: काना से असली वाक्यों तक 10 चरणों का रास्ता, साथ में व्याकरण, शिष्टता, संख्याओं और दूसरे छोटे विषय।',
  'Revise: flashcards that come back just before you forget them (spaced repetition) for kana, kanji and your own words.':
    'दोहराएँ: फ़्लैशकार्ड जो भूलने से ठीक पहले फिर आते हैं (spaced repetition) — काना, कांजी और आपके अपने शब्दों के लिए।',
  'Practice: quizzes and games for particles, word order, listening, conjugation, numbers, speaking and more.':
    'अभ्यास: कण (particles), शब्द-क्रम, सुनना, क्रिया-रूप, संख्याएँ, बोलना और दूसरे क्विज़ व खेल।',
  'Credits: the open dictionaries and data this app is built on.': 'श्रेय: वे खुले शब्दकोश और डेटा जिन पर यह ऐप बना है।',
  'My words: every word you saved with ☆, with notes, flashcards and export to Anki.':
    'मेरे शब्द: ☆ से सहेजे गए सभी शब्द, नोट्स, फ़्लैशकार्ड और Anki में निर्यात के साथ।',
  'Kanji explorer: browse kanji by level or by parts, with stroke order, readings and words that use them.':
    'कांजी खोजें: स्तर या हिस्सों के हिसाब से कांजी देखें — स्ट्रोक क्रम, उच्चारण और उनसे बने शब्दों के साथ।',
  'Writing practice: trace or write kana and kanji with your finger or mouse; each stroke is checked.':
    'लिखने का अभ्यास: उँगली या माउस से काना और कांजी लिखें; हर स्ट्रोक जाँचा जाता है।',
  'Reader: paste Japanese or a photo of it and tap any word for its reading and meaning.':
    'पढ़ें: जापानी पाठ चिपकाएँ या उसकी फ़ोटो लें, और किसी भी शब्द को छूकर उसका उच्चारण और अर्थ देखें।',
  'Your stats: daily activity, accuracy and the cards you find hardest.': 'आपके आँकड़े: रोज़ की गतिविधि, सटीकता और सबसे कठिन कार्ड।',
  'Print worksheets: tracing sheets, vocab lists and kanji practice pages to print.': 'वर्कशीट प्रिंट करें: अक्षर अभ्यास, शब्द-सूची और कांजी अभ्यास के पन्ने।',
  'AI tutor: an optional chat tutor that runs entirely in your browser. Nothing is sent anywhere.':
    'AI शिक्षक: एक वैकल्पिक चैट शिक्षक जो पूरी तरह आपके ब्राउज़र में चलता है। कुछ भी कहीं नहीं भेजा जाता।',
  'Shared text: Japanese sent to this app from another app.': 'साझा पाठ: किसी दूसरे ऐप से भेजा गया जापानी पाठ।',
  // Settings
  'Language': 'भाषा',
  'Mode': 'मोड',
  'Theme': 'थीम',
  'Sentence colours': 'वाक्य के रंग',
  'Reading help': 'पढ़ने में मदद',
  'Text size': 'अक्षरों का आकार',
  'Sounds': 'आवाज़ें',
  'Game mode': 'गेम मोड',
  'Offline': 'ऑफ़लाइन',
  'Your progress': 'आपकी प्रगति',
  // Footer
  'Disclaimer:': 'अस्वीकरण:',
  'disclaimer-body':
    '日本語ナビ एक मुफ़्त सीखने का साधन है। उच्चारण, अर्थ, वाक्यों का विश्लेषण, कहने के दूसरे तरीके और अंग्रेज़ी खोज खुले शब्दकोशों और सरल नियमों से अपने-आप बनते हैं, इसलिए इनमें गलती हो सकती है या ये अस्वाभाविक लग सकते हैं। ज़रूरी बातें किसी शिक्षक या जापानी भाषी से जाँच लें। आवाज़ आपके डिवाइस की होती है; बोलने की जाँच, अनुवाद और AI शिक्षक आपके ब्राउज़र पर निर्भर हैं।',
  'Credits & licences': 'श्रेय और लाइसेंस',
  'User manual': 'उपयोग पुस्तिका',
  'Made with love in India': 'भारत में प्यार से बनाया गया',
  "New here? Play Navi's Quest": 'नए हैं? नावी की खोज खेलें',
  "Play Navi's Quest again": 'नावी की खोज फिर से खेलें',
  'A 2-minute game that shows you how everything works.': '2 मिनट का खेल जो दिखाता है कि सब कुछ कैसे काम करता है।',
  "Navi's Quest: a two-minute game that shows how the app works.": 'नावी की खोज: 2 मिनट का खेल जो दिखाता है कि ऐप कैसे काम करता है।',
  'User manual: every feature and how to use it.': 'उपयोग पुस्तिका: हर सुविधा और उसे कैसे इस्तेमाल करें।',
  'Source on GitHub': 'GitHub पर कोड',
  'No account, no tracking: your progress stays on this device.': 'न खाता, न ट्रैकिंग: आपकी प्रगति इसी डिवाइस पर रहती है।',
}

/** Translate an interface string; unknown strings stay in English. */
export function translate(lang: Lang, text: string): string {
  return lang === 'hi' ? HI[text] ?? text : text
}

export function useT() {
  const [s] = useSettings()
  return (text: string) => translate(s.lang, text)
}
