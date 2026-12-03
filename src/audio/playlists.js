// Musik dibuat langsung oleh kode (Web Audio): original, tanpa file, tanpa lisensi pihak lain.
// root = nada dasar (MIDI), chords = jarak semitone dari root, melody = null berarti diam.
const MAJOR = [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]]
const MINOR = [[0, 3, 7], [8, 12, 15], [3, 7, 10], [10, 14, 17]]

export const playlists = {
  lobby: [
    { title: 'Sakura Arcade', bpm: 112, root: 60, chords: MAJOR, lead: 'triangle', melody: [12, null, 16, 19, null, 16, 14, null, 12, 14, 16, null, 19, null, 21, 19] },
    { title: 'Jelly Street', bpm: 100, root: 65, chords: MAJOR, lead: 'sine', melody: [19, 16, null, 12, 14, null, 16, null, 21, 19, null, 16, 14, 12, null, null] },
  ],
  cards: [
    { title: 'Flippy Rush', bpm: 132, root: 57, chords: MINOR, lead: 'square', melody: [12, 12, null, 15, 19, null, 17, 15, null, 12, 15, null, 17, null, 19, 22] },
    { title: 'Lempar Kartu', bpm: 124, root: 62, chords: MAJOR, lead: 'triangle', melody: [16, null, 19, 16, 24, null, 21, null, 19, 16, null, 14, 16, 19, null, 12] },
  ],
  victory: [{ title: 'Panggung Juara', bpm: 138, root: 62, chords: MAJOR, lead: 'square', melody: [19, 19, 19, 24, null, 19, 24, 28, null, 26, 24, 23, 24, null, 19, null] }],
  chess: [{ title: 'Papan Tenang', bpm: 72, root: 58, chords: MAJOR, lead: 'sine', melody: [12, null, null, 16, null, null, 19, null, null, 14, null, null, 16, null, null, null] }],
  undercover: [{ title: 'Jejak Rahasia', bpm: 86, root: 52, chords: MINOR, lead: 'triangle', melody: [12, null, 15, null, null, 18, null, 19, null, null, 15, null, 11, null, null, null] }],
}
