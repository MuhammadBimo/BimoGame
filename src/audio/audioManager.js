// BimoGame Radio (kerangka).
// Singleton di luar React: rerender dan pindah halaman tidak menyentuh pemutaran.
// Tidak ada suara sebelum play() dipanggil dari aksi pengguna (tanpa autoplay).
import { playlists } from './playlists'

export const DEFAULT_VOLUME = 0.22

let element = null
let state = { context: 'lobby', trackIndex: 0, playing: false, volume: DEFAULT_VOLUME }
const listeners = new Set()

function setState(patch) {
  state = { ...state, ...patch }
  listeners.forEach((listener) => listener())
}

const currentTrack = () => playlists[state.context]?.[state.trackIndex] ?? null

function getElement() {
  if (!element) {
    element = new Audio()
    element.preload = 'none'
    element.addEventListener('ended', () => audioManager.next())
  }
  return element
}

async function start() {
  const track = currentTrack()
  if (!track) {
    element?.pause()
    setState({ playing: false })
    return
  }
  const audio = getElement()
  if (audio.getAttribute('src') !== track.src) audio.src = track.src
  audio.volume = state.volume
  try {
    await audio.play()
    setState({ playing: true })
  } catch {
    setState({ playing: false }) // browser menolak pemutaran
  }
}

export const audioManager = {
  subscribe(listener) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
  getSnapshot: () => state,

  play: start,

  pause() {
    element?.pause()
    setState({ playing: false })
  },

  next() {
    const length = playlists[state.context]?.length ?? 0
    if (!length) return
    setState({ trackIndex: (state.trackIndex + 1) % length })
    if (state.playing) start()
  },

  // Dipanggil saat rute berubah. Konteks sama berarti lagu tidak diulang.
  setContext(context) {
    if (context === state.context || !(context in playlists)) return
    setState({ context, trackIndex: 0 })
    if (state.playing) start()
  },

  setVolume(volume) {
    const clamped = Math.min(1, Math.max(0, volume))
    if (element) element.volume = clamped
    setState({ volume: clamped })
  },
}
