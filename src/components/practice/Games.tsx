import { useState } from 'react'
import { dailyState } from '../../lib/today'
import { Daily } from './Daily'
import { KanaTyping } from './KanaTyping'
import { MemoryMatch } from './MemoryMatch'
import { Pills } from './ui'

type Game = 'daily' | 'typing' | 'memory'


export function Games() {
  const [game, setGame] = useState<Game>(() => (dailyState().done ? 'typing' : 'daily'))
  return (
    <div className="space-y-3">
      <Pills label="Game" value={game} onChange={setGame} options={[
        { key: 'daily', label: '📅 Daily challenge' }, { key: 'typing', label: '⌨️ Kana typing' }, { key: 'memory', label: '🃏 Memory match' },
      ]} />
      {game === 'daily' ? <Daily /> : game === 'typing' ? <KanaTyping /> : <MemoryMatch />}
    </div>
  )
}
