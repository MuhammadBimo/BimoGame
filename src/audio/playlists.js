// Musik disintesis langsung oleh kode (Web Audio): original, tanpa file, tanpa lisensi pihak lain.
// Tiap lagu tersusun atas bagian A, B, dan jeda, sehingga baru berulang setelah puluhan detik.
// chords: jarak semitone dari root. melodi: satu bar = 8 ketukan seperdelapan, '.' = diam.
const bar = (text) => text.trim().split(/\s+/).map((n) => (n === '.' ? null : Number(n)))
const bars = (...lines) => lines.flatMap(bar)

const I = [0, 4, 7]
const ii = [2, 5, 9]
const iii = [4, 7, 11]
const IV = [5, 9, 12]
const V = [7, 11, 14]
const vi = [9, 12, 16]
const i_ = [0, 3, 7]
const iv = [5, 8, 12]
const v_ = [7, 10, 14]
const VI = [8, 12, 15]
const VII = [10, 14, 17]
const III = [3, 7, 10]

const tracks = {
  arcade: {
    title: 'Japanese Arcade', bpm: 118, root: 60, lead: 'square', drums: 'pop', swing: 0,
    form: ['A', 'A', 'B', 'A', 'C', 'B'],
    parts: {
      A: { chords: [I, vi, IV, V], melody: bars('12 . 16 19 . 16 14 .', '12 14 16 . 19 . 21 19', '17 . 21 24 . 21 19 .', '19 17 16 14 . 11 14 .') },
      B: { chords: [IV, V, iii, vi], melody: bars('24 . 21 . 17 19 21 .', '23 . 19 . 14 16 19 .', '16 19 23 . 19 . 16 .', '21 . 19 16 . 12 . .') },
      C: { chords: [ii, V, I, I], melody: bars('. . 14 . . 17 . .', '. . 19 . . 23 . .', '24 . . 19 . . 16 .', '12 . . . . . . .') },
    },
  },
  battle: {
    title: 'Colorful Battle', bpm: 136, root: 57, lead: 'square', drums: 'drive', swing: 0,
    form: ['A', 'A', 'B', 'B', 'C', 'A'],
    parts: {
      A: { chords: [i_, VI, III, VII], melody: bars('12 12 . 15 19 . 17 15', '12 . 15 . 20 . 19 .', '15 15 . 19 22 . 19 .', '17 . 14 17 22 . 21 19') },
      B: { chords: [iv, i_, VI, v_], melody: bars('24 . 20 . 17 . 20 24', '19 . 24 . 27 . 24 .', '20 24 27 . 24 . 20 .', '19 . 22 . 26 22 19 .') },
      C: { chords: [i_, i_, VII, VII], melody: bars('12 . . 12 . . 15 .', '17 . . 17 . . 19 .', '10 . . 14 . . 17 .', '22 22 22 . 22 . 22 .') },
    },
  },
  funky: {
    title: 'Funky Jelly', bpm: 98, root: 55, lead: 'triangle', drums: 'funk', swing: 0.18,
    form: ['A', 'B', 'A', 'B', 'C', 'A'],
    parts: {
      A: { chords: [ii, V, ii, V], melody: bars('14 . . 17 . 21 . 17', '19 . . . 23 21 . .', '. 14 17 . 21 . 24 .', '23 . 19 . . 14 . .') },
      B: { chords: [I, vi, ii, V], melody: bars('16 . 19 . . 16 12 .', '. 21 . 16 . . 12 16', '17 . . 14 17 . 21 .', '19 . 23 . 26 . . .') },
      C: { chords: [IV, IV, I, I], melody: bars('. . . . 17 . 21 .', '24 . . . . . . .', '. . . . 16 . 19 .', '24 . 19 . 16 . 12 .') },
    },
  },
  neon: {
    title: 'Neon Rush', bpm: 150, root: 52, lead: 'sawtooth', drums: 'drive', swing: 0,
    form: ['A', 'A', 'B', 'C', 'B', 'A'],
    parts: {
      A: { chords: [i_, i_, VI, VII], melody: bars('24 . 19 24 . 19 27 .', '24 . 19 24 . 31 27 .', '24 . 20 24 . 27 32 .', '26 . 22 26 . 29 34 .') },
      B: { chords: [iv, v_, i_, i_], melody: bars('29 . . 24 29 . 32 .', '31 . . 26 31 . 34 .', '36 . 31 . 27 . 24 .', '27 24 19 . 15 . 12 .') },
      C: { chords: [VI, VII, i_, VII], melody: bars('20 . . . . . 24 .', '22 . . . . . 26 .', '24 . . . . . 31 .', '26 26 29 29 34 34 38 .') },
    },
  },
  sakura: {
    title: 'Sakura Chill', bpm: 78, root: 62, lead: 'sine', drums: 'soft', swing: 0.1,
    form: ['A', 'B', 'A', 'C', 'B', 'A'],
    parts: {
      A: { chords: [I, iii, IV, V], melody: bars('19 . . 16 . . 14 .', '16 . . . 11 . . .', '17 . . 21 . . 24 .', '23 . . 19 . . . .') },
      B: { chords: [vi, iii, IV, I], melody: bars('21 . 24 . . 21 . .', '23 . . 19 . 16 . .', '17 . 16 . 12 . . .', '16 . . . . . . .') },
      C: { chords: [ii, V, iii, vi], melody: bars('. . 14 17 21 . . .', '. . 19 23 26 . . .', '. . 16 19 23 . . .', '21 . . . 16 . . .') },
    },
  },
  haunted: {
    title: 'Karnaval Hantu', bpm: 104, root: 57, lead: 'triangle', drums: 'funk', swing: 0.22,
    form: ['A', 'A', 'B', 'C', 'B', 'A'],
    parts: {
      A: { chords: [i_, iv, v_, i_], melody: bars('12 . 15 . 18 . 17 15', '17 . 20 . 24 . 20 .', '19 . 22 . 19 18 19 .', '15 . 12 . . . 11 .') },
      B: { chords: [VI, III, iv, v_], melody: bars('20 . 24 27 . 24 20 .', '19 . 22 26 . 22 19 .', '17 20 24 . 20 . 17 .', '19 . 23 . 26 . . .') },
      C: { chords: [i_, VI, i_, v_], melody: bars('. . 24 . . 23 . .', '. . 20 . . 19 . .', '. 15 . 18 . 15 . 12', '11 . . . . . . .') },
    },
  },
  gambit: {
    title: 'Gambit Senja', bpm: 72, root: 57, lead: 'sine', drums: 'soft', swing: 0.06,
    form: ['A', 'B', 'A', 'C'],
    parts: {
      A: { chords: [vi, IV, I, V], melody: bars('21 . 24 . 28 . 26 24', '24 . . 21 . . 17 .', '19 . 24 . 28 . 31 .', '26 . . . 23 . . .') },
      B: { chords: [ii, V, iii, vi], melody: bars('26 . . 24 . . 21 .', '23 . 26 . 31 . . .', '28 . 26 . 23 . 19 .', '21 . . . . . . .') },
      C: { chords: [IV, iii, ii, V], melody: bars('. . 29 . 28 . 26 .', '. . 28 . 26 . 24 .', '. . 26 . 24 . 21 .', '23 . . . 19 . . .') },
    },
  },
  dossier: {
    title: 'Berkas Rahasia', bpm: 88, root: 50, lead: 'triangle', drums: 'funk', swing: 0.25,
    form: ['A', 'A', 'B', 'A', 'C'],
    parts: {
      A: { chords: [i_, i_, VI, v_], melody: bars('12 . . 15 . . 14 .', '12 . . . . 11 . .', '. . 15 . 17 . 20 .', '19 . . . 14 . . .') },
      B: { chords: [iv, iv, i_, VII], melody: bars('17 . 20 . . 17 . 15', '17 . . . . . . .', '15 . 19 . . 15 . 12', '14 . . . 10 . . .') },
      C: { chords: [VI, VII, i_, i_], melody: bars('. . . 20 . . . 22', '. . . 24 . . 27 .', '24 . . . 19 . . .', '12 . . . . . . .') },
    },
  },
  victory: {
    title: 'Panggung Juara', bpm: 138, root: 62, lead: 'square', drums: 'drive', swing: 0,
    form: ['A', 'B'],
    parts: {
      A: { chords: [I, IV, V, I], melody: bars('19 19 19 24 . 19 24 28', '29 . 24 . 21 24 29 .', '31 . 26 . 23 26 31 .', '28 . 24 . 19 . . .') },
      B: { chords: [vi, IV, I, V], melody: bars('28 . 28 26 24 . 21 .', '24 . 24 23 21 . 17 .', '19 24 28 . 31 . 28 .', '26 . 23 . 19 23 26 .') },
    },
  },
}

export const playlists = {
  lobby: [tracks.sakura, tracks.arcade, tracks.funky],
  // semua lagu arena; lagu milik arena yang dipilih diputar lebih dulu
  cards: [tracks.battle, tracks.funky, tracks.neon, tracks.arcade, tracks.sakura, tracks.haunted],
  victory: [tracks.victory],
  chess: [tracks.gambit, tracks.sakura],
  undercover: [tracks.dossier, tracks.haunted],
}
