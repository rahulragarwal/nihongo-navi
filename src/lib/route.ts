import { useEffect, useState } from 'react'

// Hash routing so refreshes work on GitHub Pages:
//   #/word/taberu   look up a word
//   #/learn/aizuchi a learning topic
//   #/revise        flashcards and quiz
//   #/practice/tab  exercises
//   #/credits       data sources and licences
export type Route =
  | { view: 'word'; word: string }
  | { view: 'learn'; topic: string }
  | { view: 'revise' }
  | { view: 'practice'; tab: string }
  | { view: 'credits' }

function read(): Route {
  const h = window.location.hash
  if (h.startsWith('#/revise')) return { view: 'revise' }
  if (h.startsWith('#/credits')) return { view: 'credits' }
  const practice = h.match(/^#\/practice\/?(.*)$/)
  if (practice) return { view: 'practice', tab: decodeURIComponent(practice[1]) }
  const learn = h.match(/^#\/learn\/?(.*)$/)
  if (learn) return { view: 'learn', topic: decodeURIComponent(learn[1]) }
  const word = h.match(/^#\/word\/(.*)$/)
  return { view: 'word', word: word ? decodeURIComponent(word[1]) : '' }
}

export function useRoute(): Route {
  const [route, setRoute] = useState(read)
  useEffect(() => {
    const onHash = () => setRoute(read())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  return route
}

export function goWord(w: string) {
  const next = w.trim() ? `#/word/${encodeURIComponent(w.trim())}` : '#/'
  if (window.location.hash !== next) window.location.hash = next
}

export function goLearn(topic = '') {
  window.location.hash = `#/learn/${topic}`
  window.scrollTo({ top: 0 })
}
