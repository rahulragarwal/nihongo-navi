import { useState } from 'react'

const KEY = 'nihongo-navi:history'
const MAX = 30

function load(): string[] {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') } catch { return [] }
}

export function useHistory() {
  const [items, setItems] = useState<string[]>(load)
  const save = (next: string[]) => { setItems(next); localStorage.setItem(KEY, JSON.stringify(next)) }
  return {
    items,
    add: (w: string) => { const t = w.trim().toLowerCase(); if (t) save([t, ...items.filter((x) => x !== t)].slice(0, MAX)) },
    clear: () => save([]),
  }
}
