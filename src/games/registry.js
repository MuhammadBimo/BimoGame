import { chess } from './chess'
import { flippyCards } from './flippycards'
import { undercover } from './undercover'

// Satu-satunya daftar game.
export const games = [flippyCards, chess, undercover]

// id lama dari sebelum migration online
const ALIASES = { 'kartu-jeli': 'flippycards' }
export const getGame = (id) => games.find((game) => game.id === (ALIASES[id] ?? id)) ?? null
export const isPlayable = (game) => game?.status === 'active'

export const playerLabel = ({ minPlayers, maxPlayers }) =>
  minPlayers === maxPlayers ? `${minPlayers} pemain` : `${minPlayers}–${maxPlayers} pemain`
