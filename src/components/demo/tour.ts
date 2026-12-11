// Kept separate from Quest.tsx so the home page can check it without loading the game.
import { getRaw } from '../../lib/storage'

export const TOUR_KEY = 'nihongo-navi:tour'
export const tourDone = () => getRaw(TOUR_KEY) === 'done'
