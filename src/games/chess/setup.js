// Pengaturan Chess yang diingat browser ini, dan permainan lawan komputer yang sedang berjalan.
import { loadNickname } from '@/lib/rooms'

export const TIME_CONTROLS = [
  { id: 'casual', name: 'Santai', base: 0, inc: 0, label: 'Tanpa jam' },
  { id: 'rapid', name: 'Cepat', base: 600, inc: 5, label: '10 + 5' },
  { id: 'blitz', name: 'Kilat', base: 180, inc: 2, label: '3 + 2' },
  { id: 'bullet', name: 'Peluru', base: 60, inc: 0, label: '1 + 0' },
]
export const timeById = (id) => TIME_CONTROLS.find((t) => t.id === id) ?? TIME_CONTROLS[1]

const KEY = 'bimogame:chess-setup'
export function loadChessSetup() {
  let saved = {}
  try {
    saved = JSON.parse(localStorage.getItem(KEY)) ?? {}
  } catch {
    saved = {}
  }
  return { mode: 'computer', level: 2, color: 'w', time: 'rapid', ...saved, nickname: loadNickname() }
}
export function saveChessSetup({ nickname: _nickname, ...rest }) {
  localStorage.setItem(KEY, JSON.stringify(rest))
}

// permainan yang sedang berjalan bertahan bila halaman dimuat ulang (sessionStorage, per tab)
const GAME = 'bimogame:chess-game'
export const saveChessGame = (value) => sessionStorage.setItem(GAME, JSON.stringify(value))
export function loadChessGame() {
  try {
    return JSON.parse(sessionStorage.getItem(GAME))
  } catch {
    return null
  }
}
export const clearChessGame = () => sessionStorage.removeItem(GAME)
