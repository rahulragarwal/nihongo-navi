// Kept separate from Quest.tsx so the home page can check it without loading the game.
export const TOUR_KEY = 'nihongo-navi:tour'
export const tourDone = () => localStorage.getItem(TOUR_KEY) === 'done'
