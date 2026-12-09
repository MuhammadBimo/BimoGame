/** Nama tombol keyboard untuk ditampilkan. */
export const keyLabel = (code) =>
  ({ Space: 'Space', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' })[code] ?? code.replace(/^Key|^Digit/, '')
