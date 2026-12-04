// Loop render arena, dipakai di Web Worker maupun di thread utama (cadangan).
// Bila frame melambat (GPU kewalahan), arena dirender lebih jarang; paling jarang 3 kali per detik.
// onSlow: dipanggil sekali bila render tetap sangat lambat selama ~5 detik (untuk mode Otomatis).
export function startLoop(stage, { isVisible, raf, caf, onSlow }) {
  const base = 1000 / stage.settings.fps
  let step = base
  let last = 0
  let start = 0
  let prev = 0
  let slow = 0
  let frame = 0
  let slowSince = 0
  let warned = false
  const loop = (now) => {
    frame = raf(loop)
    const gap = now - (prev || now)
    prev = now
    if (last && now - last < gap + 2) slow = slow * 0.8 + gap * 0.2
    if (slow > 45) step = Math.min(333, step * 1.25)
    else if (slow < 24 && step > base) step = Math.max(base, step / 1.1)
    // tertahan di laju terendah: GPU tidak sanggup untuk kualitas ini
    if (!warned && onSlow && isVisible()) {
      if (step >= 200) slowSince ||= now
      else slowSince = 0
      if (slowSince && now - slowSince > 5000) {
        warned = true
        onSlow()
      }
    }
    if (!isVisible() || now - last < step) return
    start ||= now
    const dt = Math.min(0.1, (now - (last || now)) / 1000)
    last = now
    stage.render((now - start) / 1000, dt)
  }
  frame = raf(loop)
  return () => caf(frame)
}

/** Font tekstur papan/LED. Di worker harus dimuat sendiri. */
export async function loadArenaFont(url) {
  const fonts = globalThis.document?.fonts ?? globalThis.fonts
  if (!fonts) return
  try {
    if (url && typeof FontFace !== 'undefined' && !globalThis.document) {
      const face = new FontFace('Outfit Variable', `url(${url})`, { weight: '100 900' })
      fonts.add(await face.load())
    } else await fonts.load('700 48px "Outfit Variable"')
  } catch {
    // huruf cadangan tetap terbaca
  }
}
