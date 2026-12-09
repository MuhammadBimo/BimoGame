export const fmtTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`
export const fmtNum = (n) => Math.round(n).toLocaleString('en-US')
