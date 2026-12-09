// Daftar menu & layar VOIDBOUND. Label menu berbahasa Inggris; penjelasan berbahasa Indonesia.
export const MENU_ITEMS = [
  { id: 'play', label: 'PLAY' },
  { id: 'characters', label: 'CHARACTERS' },
  { id: 'tutorial', label: 'TUTORIAL' },
  { id: 'settings', label: 'SETTINGS' },
  { id: 'credits', label: 'CREDITS' },
]

// 'game' = arena (mesin three.js). Alur main: menu → characters → arena → prepare → game.
export const SCREENS = ['menu', 'characters', 'arena', 'prepare', 'game', 'tutorial', 'settings', 'credits', 'records']
