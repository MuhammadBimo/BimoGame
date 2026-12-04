// Penghubung ke worker AI. Satu worker dipakai bersama; tiap permintaan punya id sendiri.
let worker = null
let seq = 0
const waiting = new Map()

function getWorker() {
  if (worker) return worker
  worker = new Worker(new URL('./ai.worker.js', import.meta.url), { type: 'module' })
  worker.onmessage = ({ data }) => {
    const job = waiting.get(data.id)
    if (!job) return
    waiting.delete(data.id)
    if (data.error) job.reject(new Error(data.error))
    else job.resolve(data)
  }
  worker.onerror = (event) => {
    waiting.forEach((job) => job.reject(new Error(event.message || 'AI gagal')))
    waiting.clear()
    worker = null
  }
  return worker
}

function ask(payload) {
  const id = ++seq
  return new Promise((resolve, reject) => {
    waiting.set(id, { resolve, reject })
    getWorker().postMessage({ id, ...payload })
  })
}

export const requestMove = (fen, level) => ask({ type: 'move', fen, level }).then((d) => d.move)
export const requestJudge = (fen, color) => ask({ type: 'judge', fen, color }).then((d) => d.score)
