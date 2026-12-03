// Tiap ekspresi hanya angka. Wajah berpindah halus dari satu ke yang lain.
// eyeL/eyeR: bukaan mata 0..1 · happyL/happyR: mata tertutup melengkung · brow*: kemiringan marah
// lift*: alis terangkat · mw: lebar mulut · mo: bukaan · ms: lengkung senyum · skew: sudut kanan naik
const base = { eyeL: 0.8, eyeR: 0.8, happyL: 0, happyR: 0, browL: 8, browR: 8, liftL: 0, liftR: 0, mw: 38, mo: 12, ms: 10, skew: 0, lookX: 0, lookY: 0 }

export const EXPRESSIONS = {
  smirk: { label: 'Wicked Smirk', ...base, eyeL: 0.55, eyeR: 0.62, browL: 11, browR: 2, liftR: 8, mw: 36, mo: 7, ms: 6, skew: 15 },
  grin: { label: 'Evil Grin', ...base, eyeL: 0.72, eyeR: 0.72, browL: 12, browR: 12, mw: 56, mo: 30, ms: 18 },
  scheming: { label: 'Scheming Face', ...base, eyeL: 0.26, eyeR: 0.26, browL: 16, browR: 16, liftL: -4, liftR: -4, mw: 28, mo: 3, ms: 3, skew: 5, lookX: -0.7 },
  wink: { label: 'Tricky Wink', ...base, happyL: 1, eyeR: 0.85, browL: 1, browR: 12, liftL: -3, liftR: 5, mw: 42, mo: 17, ms: 14, skew: 8 },
  laugh: { label: 'Evil Laugh', ...base, happyL: 1, happyR: 1, browL: -3, browR: -3, liftL: 7, liftR: 7, mw: 48, mo: 42, ms: 12 },
  suspicious: { label: 'Suspicious Look', ...base, eyeL: 0.38, eyeR: 0.58, browL: 15, browR: -5, liftR: 7, mw: 22, mo: 2, ms: -4, skew: 8, lookX: 1 },
  victory: { label: 'Victory Expression', ...base, eyeL: 0.34, eyeR: 0.34, browL: 3, browR: 3, liftL: 10, liftR: 10, mw: 58, mo: 20, ms: 24, skew: 9, lookY: -0.5 },
}

export const NUMERIC = Object.keys(base)
