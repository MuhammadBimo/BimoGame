import { chess } from './chess'
import { kartuJeli } from './kartu-jeli'
import { undercover } from './undercover'

// Satu-satunya daftar game. Game baru cukup didaftarkan di sini
// (dan ditambahkan ke check constraint rooms.game_id lewat migrasi).
export const games = [kartuJeli, chess, undercover]

export const getGame = (id) => games.find((game) => game.id === id) ?? null
export const isPlayable = (game) => game?.status === 'active'
