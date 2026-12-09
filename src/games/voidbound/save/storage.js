// Penyimpanan lokal VOIDBOUND (tanpa akun, tanpa server).
// Semua kunci berawalan "bimogame:voidbound:" dan diberi nomor versi, supaya data lama/rusak
// tidak pernah membuat game error: nilai yang tidak dikenal selalu jatuh ke bawaan.
// Modul ini sengaja tidak mengimpor React atau modul lain, agar bisa diuji langsung di Node.

const PREFIX = 'bimogame:voidbound:'
const VERSION = 1
export const KEYS = { settings: 'settings', runs: 'runs', stats: 'stats', tutorial: 'tutorial' }
export const MAX_RUNS = 20

function storage() {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null // mis. cookie diblokir: localStorage melempar error saat diakses
  }
}

function read(key, fallback, sanitize) {
  try {
    const raw = storage()?.getItem(PREFIX + key)
    if (!raw) return fallback()
    const data = JSON.parse(raw)
    if (data?.v !== VERSION) return fallback()
    return sanitize(data.value)
  } catch {
    return fallback()
  }
}

/** true bila tersimpan; false bila penyimpanan penuh atau tidak tersedia (game tetap jalan). */
function write(key, value) {
  try {
    storage()?.setItem(PREFIX + key, JSON.stringify({ v: VERSION, value }))
    return Boolean(storage())
  } catch {
    return false
  }
}

// ---------- pembantu validasi
const num = (value, min, max, fallback) => (Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback)
const count = (value) => Math.floor(num(value, 0, Number.MAX_SAFE_INTEGER, 0))
const bool = (value, fallback) => (typeof value === 'boolean' ? value : fallback)
const slug = (value) => (typeof value === 'string' && /^[a-z0-9-]{1,40}$/.test(value) ? value : null)
const oneOf = (value, list, fallback) => (list.includes(value) ? value : fallback)

// ---------- settings
export const GRAPHICS = ['auto', 'low', 'medium', 'high']
export const PARTICLES = ['auto', 'low', 'medium', 'high']
export const KEY_ACTIONS = ['up', 'down', 'left', 'right', 'dash', 'ult', 'pause']
export const DEFAULT_KEYS = Object.freeze({ up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', dash: 'Space', ult: 'KeyQ', pause: 'KeyP' })
/** Tombol yang tidak boleh dipetakan: Esc selalu pause/kembali, F-keys milik browser/dev. */
export const isBindable = (code) => typeof code === 'string' && /^(Key[A-Z]|Digitd|Numpadw+|Arrow(Up|Down|Left|Right)|Space|Enter|Tab|Shift(Left|Right)|Control(Left|Right)|Semicolon|Quote|Comma|Period|Slash|Bracket(Left|Right)|Backquote|Minus|Equal|Backslash|CapsLock)$/.test(code)

export const DEFAULT_SETTINGS = Object.freeze({
  graphics: 'auto',
  particles: 'auto', // 'auto' = mengikuti grafis
  shadows: true, // bayangan bulat di bawah karakter
  master: 1,
  music: 0.7,
  sfx: 0.8,
  screenShake: true,
  damageNumbers: true,
  showFps: false,
  keys: DEFAULT_KEYS,
  joystick: 1, // kepekaan joystick
  buttonSize: 1,
  buttonSide: 'right',
  buttonLift: 0, // 0..1: tombol aksi dinaikkan dari tepi bawah
  hudScale: 1,
})

function sanitizeKeys(value) {
  const out = {}
  const used = new Set()
  for (const action of KEY_ACTIONS) {
    let code = isBindable(value?.[action]) ? value[action] : DEFAULT_KEYS[action]
    if (used.has(code)) code = DEFAULT_KEYS[action]
    out[action] = code
    used.add(code)
  }
  // data aneh yang membuat dua aksi memakai tombol sama: kembalikan semua ke bawaan
  return new Set(Object.values(out)).size === KEY_ACTIONS.length ? out : { ...DEFAULT_KEYS }
}

export function sanitizeSettings(value) {
  const v = value && typeof value === 'object' ? value : {}
  return {
    graphics: oneOf(v.graphics, GRAPHICS, DEFAULT_SETTINGS.graphics),
    particles: oneOf(v.particles, PARTICLES, DEFAULT_SETTINGS.particles),
    shadows: bool(v.shadows, DEFAULT_SETTINGS.shadows),
    master: num(v.master, 0, 1, DEFAULT_SETTINGS.master),
    music: num(v.music, 0, 1, DEFAULT_SETTINGS.music),
    sfx: num(v.sfx, 0, 1, DEFAULT_SETTINGS.sfx),
    screenShake: bool(v.screenShake, DEFAULT_SETTINGS.screenShake),
    damageNumbers: bool(v.damageNumbers, DEFAULT_SETTINGS.damageNumbers),
    showFps: bool(v.showFps, DEFAULT_SETTINGS.showFps),
    keys: sanitizeKeys(v.keys),
    joystick: num(v.joystick, 0.6, 1.8, DEFAULT_SETTINGS.joystick),
    buttonSize: num(v.buttonSize, 0.8, 1.3, DEFAULT_SETTINGS.buttonSize),
    buttonSide: oneOf(v.buttonSide, ['left', 'right'], DEFAULT_SETTINGS.buttonSide),
    buttonLift: num(v.buttonLift, 0, 1, DEFAULT_SETTINGS.buttonLift),
    hudScale: num(v.hudScale, 0.85, 1.2, DEFAULT_SETTINGS.hudScale),
  }
}

/**
 * Tingkat grafis nyata. 'auto' mengikuti setelan grafis BimoGame yang sudah ada
 * (full → high, lite → medium, reduced/off → low), yang diberikan pemanggil.
 */
export function resolveGraphics(setting, siteQuality) {
  if (setting !== 'auto') return oneOf(setting, ['low', 'medium', 'high'], 'medium')
  return { full: 'high', lite: 'medium', reduced: 'low', off: 'low' }[siteQuality] ?? 'medium'
}

let settingsCache = null
const settingsListeners = new Set()

export function loadSettings() {
  settingsCache ??= read(KEYS.settings, () => ({ ...DEFAULT_SETTINGS }), sanitizeSettings)
  return settingsCache
}

export function saveSettings(patch) {
  settingsCache = sanitizeSettings({ ...loadSettings(), ...patch })
  const saved = write(KEYS.settings, settingsCache)
  settingsListeners.forEach((listener) => listener())
  return saved
}

export function subscribeSettings(listener) {
  settingsListeners.add(listener)
  return () => settingsListeners.delete(listener)
}

// ---------- riwayat run & statistik
/** Ringkasan satu run, dibersihkan agar riwayat tidak bisa berisi data aneh. */
export function sanitizeRun(value) {
  const v = value && typeof value === 'object' ? value : {}
  const endedAt = typeof v.endedAt === 'string' && !Number.isNaN(Date.parse(v.endedAt)) ? v.endedAt : new Date(0).toISOString()
  const list = (items, map) => (Array.isArray(items) ? items.slice(0, 12).map(map).filter(Boolean) : [])
  return {
    endedAt,
    character: slug(v.character) ?? 'nyx',
    arena: slug(v.arena) ?? 'abyssal-shrine',
    time: num(v.time, 0, 360000, 0), // detik
    kills: count(v.kills),
    level: Math.max(1, count(v.level)),
    bosses: count(v.bosses),
    damageDealt: count(v.damageDealt),
    damageTaken: count(v.damageTaken),
    equipment: list(v.equipment, (item) => {
      const id = slug(item?.id)
      return id && { id, rarity: oneOf(item.rarity, ['common', 'rare', 'epic', 'legendary'], 'common') }
    }).slice(0, 6),
    skills: list(v.skills, (skill) => {
      const id = slug(skill?.id)
      return id && { id, level: Math.max(1, Math.min(99, count(skill.level))) }
    }),
  }
}

export const EMPTY_STATS = Object.freeze({
  runs: 0,
  kills: 0,
  timePlayed: 0,
  bestTime: 0,
  highestLevel: 0,
  bossesDefeated: 0,
  damageDealt: 0,
  bestRun: null, // ringkasan run dengan waktu bertahan terlama
})

export function sanitizeStats(value) {
  const v = value && typeof value === 'object' ? value : {}
  return {
    runs: count(v.runs),
    kills: count(v.kills),
    timePlayed: num(v.timePlayed, 0, Number.MAX_SAFE_INTEGER, 0),
    bestTime: num(v.bestTime, 0, 360000, 0),
    highestLevel: count(v.highestLevel),
    bossesDefeated: count(v.bossesDefeated),
    damageDealt: count(v.damageDealt),
    bestRun: v.bestRun ? sanitizeRun(v.bestRun) : null,
  }
}

export const loadRuns = () => read(KEYS.runs, () => [], (value) => (Array.isArray(value) ? value.slice(0, MAX_RUNS).map(sanitizeRun) : []))
export const loadStats = () => read(KEYS.stats, () => ({ ...EMPTY_STATS }), sanitizeStats)

/** Catat run yang selesai: masuk riwayat (terbaru di depan, maks MAX_RUNS) dan menambah statistik. */
export function recordRun(value) {
  const run = sanitizeRun({ endedAt: new Date().toISOString(), ...value })
  const runs = [run, ...loadRuns()].slice(0, MAX_RUNS)
  const before = loadStats()
  const stats = {
    runs: before.runs + 1,
    kills: before.kills + run.kills,
    timePlayed: before.timePlayed + run.time,
    bestTime: Math.max(before.bestTime, run.time),
    highestLevel: Math.max(before.highestLevel, run.level),
    bossesDefeated: before.bossesDefeated + run.bosses,
    damageDealt: before.damageDealt + run.damageDealt,
    bestRun: !before.bestRun || run.time > before.bestRun.time ? run : before.bestRun,
  }
  write(KEYS.runs, runs)
  write(KEYS.stats, stats)
  return { run, runs, stats }
}

// ---------- progres tutorial (bagian yang sudah dibuka; tutorial tidak pernah dipaksakan)
export const loadTutorial = () =>
  read(KEYS.tutorial, () => ({ seen: [] }), (value) => ({
    seen: Array.isArray(value?.seen) ? [...new Set(value.seen.map(slug).filter(Boolean))].slice(0, 50) : [],
  }))

export function markTutorialSeen(section) {
  const id = slug(section)
  if (!id) return loadTutorial()
  const current = loadTutorial()
  if (current.seen.includes(id)) return current
  const next = { seen: [...current.seen, id].slice(0, 50) }
  write(KEYS.tutorial, next)
  return next
}

/** Hapus semua data VOIDBOUND saja (tidak menyentuh data game lain). */
export function clearVoidboundData() {
  const store = storage()
  if (!store) return
  Object.values(KEYS).forEach((key) => {
    try {
      store.removeItem(PREFIX + key)
    } catch {
      /* abaikan: penyimpanan tidak tersedia */
    }
  })
  settingsCache = null
  settingsListeners.forEach((listener) => listener())
}
