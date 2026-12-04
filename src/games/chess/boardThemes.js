// Tema papan catur. Dipakai scene 3D (warna tekstur & material), papan 2D, latar halaman, dan pilihan di UI.
// Tanpa three.js supaya halaman persiapan tetap ringan.
import { useEffect, useState } from 'react'

export const BOARD_THEMES = [
  {
    id: 'walnut',
    name: 'Walnut Klasik',
    note: 'Kayu walnut & ivory, lampu meja yang hangat.',
    pattern: 'wood',
    light: [237, 228, 211], lightD: [222, 209, 186],
    dark: [122, 82, 53], darkD: [86, 55, 34],
    frame: [64, 40, 25], frameD: [40, 24, 14],
    frameColor: '#46291a',
    inlay: '#B8975A',
    label: 'rgba(214,190,140,.85)',
    white: '#E6DCCB',
    black: '#1a1412',
    // untuk pratinjau & papan 2D
    swatch: { light: '#ede4d3', dark: '#7a5235', frame: '#46291a' },
  },
  {
    id: 'jade',
    name: 'Giok Taman',
    note: 'Giok hijau & marmer krem, bingkai kuningan tua.',
    pattern: 'marble',
    light: [238, 233, 216], lightD: [214, 207, 182],
    dark: [58, 112, 92], darkD: [30, 74, 60],
    frame: [58, 66, 46], frameD: [32, 38, 26],
    frameColor: '#2f3a28',
    inlay: '#C9A85A',
    label: 'rgba(224,206,150,.9)',
    white: '#EFE6D0',
    black: '#12211b',
    swatch: { light: '#eee9d8', dark: '#3a705c', frame: '#2f3a28' },
  },
]

export const boardTheme = (id) => BOARD_THEMES.find((t) => t.id === id) ?? BOARD_THEMES[0]

const KEY = 'bimogame:chess-board'
export const storedBoardTheme = () => boardTheme(localStorage.getItem(KEY)).id
export function saveBoardTheme(id) {
  localStorage.setItem(KEY, id)
  window.dispatchEvent(new Event('bimogame:chess-board'))
}

/** Tema papan terpilih, ikut berubah bila diganti dari halaman lain / menu pengaturan. */
export function useBoardTheme() {
  const [id, setId] = useState(storedBoardTheme)
  useEffect(() => {
    const sync = () => setId(storedBoardTheme())
    window.addEventListener('bimogame:chess-board', sync)
    return () => window.removeEventListener('bimogame:chess-board', sync)
  }, [])
  return id
}

// Sudut kamera papan 3D: 'normal' (miring) atau 'top' (dari atas). Diingat browser ini.
const VIEW_KEY = 'bimogame:chess-view'
export const CAMERA_VIEWS = [
  { id: 'normal', name: 'Normal', note: 'Perspektif miring, bidak terlihat 3D.' },
  { id: 'top', name: 'Dari atas', note: 'Hampir tegak lurus, mudah membaca posisi.' },
]
export const storedCameraView = () => (localStorage.getItem(VIEW_KEY) === 'top' ? 'top' : 'normal')
export function saveCameraView(id) {
  localStorage.setItem(VIEW_KEY, id)
  window.dispatchEvent(new Event('bimogame:chess-view'))
}
export function useCameraView() {
  const [id, setId] = useState(storedCameraView)
  useEffect(() => {
    const sync = () => setId(storedCameraView())
    window.addEventListener('bimogame:chess-view', sync)
    return () => window.removeEventListener('bimogame:chess-view', sync)
  }, [])
  return id
}
