// Preset grafis. Yang dibedakan: resolusi render, antialias, kerapatan model 3D (detail), garis tepi karakter,
// jumlah afterimage & partikel, lapisan kabut, cahaya Nyx.
// Tidak ada bayangan real-time, bloom, atau post-processing di tingkat mana pun.
export const QUALITY = {
  low: {
    id: 'low',
    pixelRatio: (dpr) => Math.min(dpr, 1) * 0.75,
    antialias: false,
    anisotropy: 1,
    motes: 120,
    mist: 0,
    orbit: 6,
    sparks: 140,
    nyxLight: false,
    fog: 0.017,
    detail: 0,
    enemyDetail: 0,
    outline: false,
    ghosts: 3,
  },
  medium: {
    id: 'medium',
    pixelRatio: (dpr) => Math.min(dpr, 1.25),
    antialias: false,
    anisotropy: 4,
    motes: 320,
    mist: 4,
    orbit: 10,
    sparks: 240,
    nyxLight: true,
    fog: 0.015,
    detail: 1,
    enemyDetail: 1,
    outline: true,
    ghosts: 6,
  },
  high: {
    id: 'high',
    pixelRatio: (dpr) => Math.min(dpr, 2),
    antialias: true,
    anisotropy: 8,
    motes: 650,
    mist: 7,
    orbit: 14,
    sparks: 300,
    nyxLight: true,
    fog: 0.014,
    detail: 2,
    enemyDetail: 1, // 100+ monster: kerapatan 2 menjatuhkan FPS di GPU terintegrasi
    outline: true,
    ghosts: 9,
  },
}

/** Gabungkan setelan: grafis (resolusi dll.), kualitas partikel ('auto' = ikut grafis), dan bayangan. */
export function renderOptions(graphics, particles = 'auto', shadows = true) {
  const base = QUALITY[graphics] ?? QUALITY.medium
  const p = QUALITY[particles] ?? base
  return { ...base, motes: p.motes, mist: p.mist, orbit: p.orbit, sparks: p.sparks, particles: p.id, shadows }
}
