// FlippyCards. Aturan belum disepakati (Stage 4).
// id 'kartu-jeli' adalah id lama yang masih dipakai database;
// diganti 'flippycards' lewat migration baru di Stage 4-5.
export const flippyCards = {
  id: 'kartu-jeli',
  name: 'FlippyCards',
  tagline: 'Cocokkan warna, angka, dan simbol. Habiskan kartumu lebih dulu.',
  minPlayers: 2,
  maxPlayers: 10,
  status: 'active',
  rulesReady: false,
  audioContext: 'cards',
}
