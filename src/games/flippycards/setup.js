// Pengaturan terakhir pemain FlippyCards, disimpan di browser ini.
import { LOOKS } from '@/components/art/looks'
import { loadNickname } from '@/lib/rooms'
import { shuffle } from './engine'

export const BOT_NAMES = ['Mochi', 'Dango', 'Yuzu', 'Taro', 'Sora', 'Kiko', 'Nana', 'Puding', 'Ramune', 'Momo', 'Sushi', 'Boba', 'Matcha', 'Cimol', 'Onde', 'Klepon', 'Cendol', 'Nopi']
const KEY = 'bimogame:fc-setup'

// nama dan karakter lawan diacak; karakter pemain tidak dipakai lawan
export const rollBots = (myLook) => {
  const names = shuffle(BOT_NAMES)
  return shuffle(LOOKS.map((_, i) => i).filter((i) => i !== myLook)).map((look, i) => ({ name: names[i], look }))
}

export function loadSetup() {
  let saved = {}
  try {
    saved = JSON.parse(localStorage.getItem(KEY)) ?? {}
  } catch {
    saved = {}
  }
  const look = saved.look ?? 0
  const setup = { nickname: loadNickname(), look, total: 4, turnSeconds: 30, arena: 'sakura', maxPlayers: 10, ...saved, bots: rollBots(look) }
  // versi lama menyimpan 'random'; sekarang acak langsung diundi lewat roulette
  if (setup.arena === 'random') setup.arena = 'sakura'
  return setup
}

export function saveSetup({ bots: _bots, nickname: _nickname, ...rest }) {
  localStorage.setItem(KEY, JSON.stringify(rest))
}

// permainan lawan komputer yang sedang berjalan (bertahan bila halaman dimuat ulang)
const SOLO = 'bimogame:fc-solo'
export const saveSolo = (config) => sessionStorage.setItem(SOLO, JSON.stringify(config))
export function loadSolo() {
  try {
    return JSON.parse(sessionStorage.getItem(SOLO))
  } catch {
    return null
  }
}
