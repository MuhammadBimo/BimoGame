// Input: keyboard (bisa dipetakan ulang; bawaan WASD, Space = dash, Q = Black Hole; panah selalu bisa dipakai
// untuk bergerak selama tidak dipetakan ke aksi lain) dan joystick virtual (diisi TouchControls).
// - Tombol yang sedang ditahan dilepas saat jendela kehilangan fokus, supaya Nyx tidak jalan sendiri.
// - Tidak mengganggu saat mengetik di kolom isian, dan Space pada tombol/tautan tetap menekan tombol itu.
const DEFAULTS = { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', dash: 'Space', ult: 'KeyQ' }
const ULT_BUFFER = 400 // ms
const ARROWS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }

/** Peta kode tombol → aksi. */
export function keyMap(keys = DEFAULTS) {
  const map = { ...ARROWS }
  for (const action of Object.keys(DEFAULTS)) map[keys[action] ?? DEFAULTS[action]] = action
  return map
}

const isTyping = (el) => Boolean(el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)))

export function createInput(target = window, keys) {
  let map = keyMap(keys)
  const held = { up: false, down: false, left: false, right: false }
  const stick = { x: 0, z: 0, active: false }
  let dashQueued = false
  let ultQueued = false
  let ultAt = 0
  // tekanan Q tetap berlaku selama sekejap, juga bila layar pilihan muncul/tertutup di antaranya
  const fresh = () => performance.now() - ultAt < ULT_BUFFER
  const queueUlt = () => {
    ultQueued = true
    ultAt = performance.now()
  }

  const release = () => {
    held.up = held.down = held.left = held.right = false
  }
  const onKeyDown = (event) => {
    if (isTyping(event.target) || event.ctrlKey || event.metaKey || event.altKey) return
    const action = map[event.code]
    if (!action) return
    // Space/Enter pada tombol atau tautan tetap menekan tombol itu
    if ((event.code === 'Space' || event.code === 'Enter') && event.target?.closest?.('button, a, [role="button"]')) return
    event.preventDefault()
    if (action in held) held[action] = true
    else if (!event.repeat) {
      if (action === 'dash') dashQueued = true
      else queueUlt()
    }
  }
  const onKeyUp = (event) => {
    const action = map[event.code]
    if (action in held) held[action] = false
  }
  const onVisibility = () => {
    if (document.hidden) release()
  }

  target.addEventListener('keydown', onKeyDown)
  target.addEventListener('keyup', onKeyUp)
  target.addEventListener('blur', release)
  document.addEventListener('visibilitychange', onVisibility)

  return {
    /** Isi `out` ({ x, z, dash }) tanpa membuat objek baru. Dash dihitung sekali per tekan. */
    read(out) {
      if (stick.active) {
        out.x = stick.x
        out.z = stick.z
      } else {
        out.x = (held.right ? 1 : 0) - (held.left ? 1 : 0)
        out.z = (held.down ? 1 : 0) - (held.up ? 1 : 0)
      }
      out.dash = dashQueued
      out.ult = ultQueued && fresh()
      dashQueued = false
      ultQueued = false
      return out
    },
    setBindings(next) {
      release()
      map = keyMap(next)
    },
    setStick(x, z, active) {
      stick.x = x
      stick.z = z
      stick.active = active
    },
    pressDash() {
      dashQueued = true
    },
    pressUlt: queueUlt,
    /** Lepas semua masukan (dipakai saat permainan berhenti untuk memilih upgrade). */
    reset() {
      release()
      stick.x = stick.z = 0
      stick.active = false
      dashQueued = false
      ultQueued = ultQueued && fresh()
    },
    dispose() {
      target.removeEventListener('keydown', onKeyDown)
      target.removeEventListener('keyup', onKeyUp)
      target.removeEventListener('blur', release)
      document.removeEventListener('visibilitychange', onVisibility)
    },
  }
}
