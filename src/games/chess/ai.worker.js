// Worker lawan komputer: menerima posisi, mengirim balik langkah. Tidak menyentuh DOM.
import { chooseMove, judge } from './ai'

self.onmessage = ({ data }) => {
  const { id, type, fen, level, color } = data
  try {
    if (type === 'move') self.postMessage({ id, move: chooseMove(fen, level) })
    else if (type === 'judge') self.postMessage({ id, score: judge(fen, color) })
  } catch (err) {
    self.postMessage({ id, error: String(err?.message ?? err) })
  }
}
