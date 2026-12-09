// Loop fixed-step: logika selalu maju 1/60 detik per langkah (hasil sama di laptop lambat maupun cepat),
// render mengikuti requestAnimationFrame dengan interpolasi `alpha` di antara dua langkah.
// `paused` menghentikan logika sepenuhnya (waktu, gerak, cooldown) sementara gambar tetap dirender.
export function createLoop({ step, render, dt = 1 / 60, maxSteps = 5 }) {
  let frame = 0
  let last = 0
  let acc = 0
  let running = false
  const state = { paused: false }

  const tick = (now) => {
    frame = requestAnimationFrame(tick)
    // tab kembali aktif / frame macet: jangan kejar ketinggalan berdetik-detik
    const elapsed = last ? Math.min(0.25, (now - last) / 1000) : 0
    last = now
    if (state.paused) {
      acc = 0
      render(1, elapsed, now)
      return
    }
    acc += elapsed
    let steps = 0
    while (acc >= dt && steps < maxSteps) {
      step(dt)
      acc -= dt
      steps++
    }
    if (steps === maxSteps) acc = 0 // terlalu lambat: buang sisa, jangan spiral
    render(acc / dt, elapsed, now)
  }

  return {
    state,
    start() {
      if (running) return
      running = true
      last = 0
      frame = requestAnimationFrame(tick)
    },
    stop() {
      running = false
      cancelAnimationFrame(frame)
    },
  }
}
