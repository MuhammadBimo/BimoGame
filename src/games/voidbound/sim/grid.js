// Spatial hash grid: membagi arena menjadi sel 2,5 unit. Mencari musuh di sekitar titik hanya memeriksa
// sel terdekat, bukan seluruh musuh (dipakai: tabrakan antar-musuh, Void Orb, Gravity Collapse, Black Hole).
// Dibangun ulang tiap langkah dengan array bertipe (tanpa alokasi).
import { ARENA } from './arena'

export function createGrid(capacity, cell = 2.5) {
  const minX = -ARENA.edgeW - cell
  const minZ = -ARENA.edgeD - cell
  const cols = Math.ceil((ARENA.edgeW * 2 + cell * 2) / cell)
  const rows = Math.ceil((ARENA.edgeD * 2 + cell * 2) / cell)
  const head = new Int32Array(cols * rows).fill(-1)
  const next = new Int32Array(capacity).fill(-1)
  const col = (x) => Math.min(cols - 1, Math.max(0, Math.floor((x - minX) / cell)))
  const row = (z) => Math.min(rows - 1, Math.max(0, Math.floor((z - minZ) / cell)))

  return {
    clear() {
      head.fill(-1)
    },
    insert(index, x, z) {
      const c = row(z) * cols + col(x)
      next[index] = head[c]
      head[c] = index
    },
    /** Tulis indeks di sekitar (x, z) dalam jangkauan r ke `out` (Int32Array); kembalikan jumlahnya. */
    query(x, z, r, out) {
      const c0 = col(x - r)
      const c1 = col(x + r)
      const r0 = row(z - r)
      const r1 = row(z + r)
      let n = 0
      for (let rr = r0; rr <= r1; rr++) {
        for (let cc = c0; cc <= c1; cc++) {
          for (let i = head[rr * cols + cc]; i !== -1; i = next[i]) {
            if (n < out.length) out[n++] = i
          }
        }
      }
      return n
    },
  }
}
