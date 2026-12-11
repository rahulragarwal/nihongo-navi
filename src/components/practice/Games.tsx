import { useState } from 'react'
import { today } from '../../lib/progress'
import { Daily } from './Daily'
import { KanaTyping } from './KanaTyping'
import { MemoryMatch } from './MemoryMatch'
import { Pills } from './ui'

type Game = 'daily' | 'typing' | 'memory'

const doneToday = () => {
  try { return JSON.parse(localStorage.getItem('nihongo-navi:daily') ?? 'null')?.date === today() } catch { return false }
}

export function Games() {
  const [game, setGame] = useState<Game>(() => (doneToday() ? 'typing' : 'daily'))
  return (
    <div className="space-y-3">
      <Pills label="Game" value={game} onChange={setGame} options={[
        { key: 'daily', label: '📅 Daily challenge' }, { key: 'typing', label: '⌨️ Kana typing' }, { key: 'memory', label: '🃏 Memory match' },
      ]} />
      {game === 'daily' ? <Daily /> : game === 'typing' ? <KanaTyping /> : <MemoryMatch />}
    </div>
  )
}
