// Tingkat kekuatan komputer (tanpa chess.js, supaya halaman persiapan tetap ringan).
// depth = kedalaman pencarian, noise = toleransi variasi (centipawn), blunder = peluang langkah asal, ms = batas waktu pikir.
export const LEVELS = [
  { id: 1, name: 'Pemula', note: 'Sering lengah. Cocok untuk belajar langkah.', depth: 1, noise: 140, blunder: 0.18, ms: 300 },
  { id: 2, name: 'Santai', note: 'Melihat dua langkah ke depan, kadang keliru.', depth: 2, noise: 55, blunder: 0.05, ms: 600 },
  { id: 3, name: 'Sedang', note: 'Menghitung pertukaran bidak dengan teliti.', depth: 3, noise: 12, blunder: 0, ms: 1200, quiet: true },
  { id: 4, name: 'Kuat', note: 'Berpikir lebih dalam. Butuh rencana untuk menang.', depth: 6, noise: 0, blunder: 0, ms: 2200, quiet: true },
]
