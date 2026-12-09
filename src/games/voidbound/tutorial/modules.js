// Delapan modul tutorial. Tiap modul = penjelasan + skenario kecil yang dijalankan oleh simulasi asli
// (stepRun), jadi yang terlihat di tutorial sama persis dengan aturan permainan. Murni data (bisa diuji di Node).
import { spawnBoss } from '../sim/boss'
import { placeChest } from '../sim/chests'
import { dropGem, gainExp, spawnDrop } from '../sim/combat'
import { ENEMY_TYPES, fireBullet, spawnEnemy } from '../sim/enemies'
import { activeSynergies, giveItem, itemDef } from '../sim/items'
import { choose, createRun, stepRun } from '../sim/run'

export const VIEW = { halfW: 12, halfD: 7 } // area yang terlihat di kanvas tutorial
const NEVER = 1e9

/** Run kosong: tanpa rintangan, tanpa director (musuh & peti hanya dari skenario), Nyx tidak bisa mati. */
export function createDemo(module, seed = 7) {
  const run = createRun({ layout: { circles: [], boxes: [] }, quality: 'low', seed, start: { x: 0, z: 0 } })
  const d = run.director
  d.spawnT = d.eliteAt = d.bossAt = NEVER
  d.chestAt = {}
  run.god = true
  const demo = { module, run, t: 0, next: 0, wait: 0, cmd: { x: 0, z: 0, dash: false, ult: false } }
  module.setup?.(demo)
  return demo
}

/** Satu langkah skenario. user = input pemain {x, z, dash, ult}; bila dipakai, menggantikan gerak otomatis. */
export function stepDemo(demo, dt, user) {
  const { run, module, cmd } = demo
  demo.t += dt
  cmd.x = cmd.z = 0
  cmd.dash = cmd.ult = false
  module.script?.(demo, dt)
  if (user && (user.x || user.z)) {
    cmd.x = user.x
    cmd.z = user.z
  }
  cmd.dash ||= Boolean(user?.dash)
  cmd.ult ||= Boolean(user?.ult)
  // jangan keluar dari bingkai
  const p = run.player
  if (Math.abs(p.x) > VIEW.halfW - 1 && Math.sign(cmd.x) === Math.sign(p.x)) cmd.x = 0
  if (Math.abs(p.z) > VIEW.halfD - 1 && Math.sign(cmd.z) === Math.sign(p.z)) cmd.z = 0
  if (run.state === 'choice') {
    // beri waktu membaca, lalu pilih otomatis
    demo.wait += dt
    if (demo.wait > 2.6) {
      demo.wait = 0
      choose(run, run.choice.options[0].id)
    }
  } else stepRun(run, cmd, dt)
  run.events.count = 0
  run.loot.length = 0
  run.announce = ''
}

const every = (demo, seconds) => {
  if (demo.t < demo.next) return false
  demo.next = demo.t + seconds
  return true
}
const walk = (demo, radiusX, radiusZ, speed) => {
  const p = demo.run.player
  const a = demo.t * speed
  const dx = Math.cos(a) * radiusX - p.x
  const dz = Math.sin(a) * radiusZ - p.z
  const d = Math.hypot(dx, dz)
  if (d > 0.4) {
    demo.cmd.x = dx / d
    demo.cmd.z = dz / d
  }
}
const ring = (demo, count, type, radius) => {
  const { run } = demo
  const p = run.player
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + demo.t
    spawnEnemy(run, ENEMY_TYPES[type ?? i % 2], p.x + Math.cos(a) * radius, p.z + Math.sin(a) * radius * 0.7, run.director.scale)
  }
}

export const MODULES = [
  {
    id: 'movement',
    title: 'Basic Movement',
    text: [
      'Gerakkan Nyx dengan WASD atau tombol panah. Di HP, sentuh sisi kiri layar lalu geser: itulah joystick.',
      'Tidak ada tombol serang. Bergerak adalah cara utama bertahan: jaga jarak, putari kerumunan, dan ambil kristal.',
    ],
    hint: 'Coba sendiri: tekan tombol gerak, atau tahan dan geser di dalam bingkai.',
    script(demo) {
      walk(demo, 6, 3.5, 1.1)
      if (every(demo, 1.2)) dropGem(demo.run, Math.cos(demo.t * 1.1 + 1) * 6, Math.sin(demo.t * 1.1 + 1) * 3.5, 1)
    },
    status: (run) => `EXP terkumpul · Level ${run.level}`,
  },
  {
    id: 'auto-attack',
    title: 'Auto Attack',
    text: [
      'Void Orb menembak sendiri ke musuh terdekat. Kamu tidak perlu membidik atau menekan apa pun.',
      'Angka yang muncul adalah damage. Angka keemasan berarti serangan kritikal.',
    ],
    script(demo) {
      walk(demo, 3, 2, 0.6)
      if (every(demo, 1.6)) ring(demo, 3, 0, 9)
    },
    status: (run) => `Musuh dikalahkan: ${run.totals.kills}`,
  },
  {
    id: 'dash',
    title: 'Dash',
    text: [
      'Tekan Space (atau tombol DASH) untuk melesat. Selama dash Nyx kebal, jadi dash bisa menembus peluru dan kepungan.',
      'Setelah dipakai ada cooldown singkat. Simpan untuk saat genting.',
    ],
    hint: 'Tekan tombol dash untuk mencoba.',
    script(demo) {
      const { run } = demo
      const p = run.player
      walk(demo, 4, 2.5, 0.8)
      if (every(demo, 2)) {
        for (let k = -1; k <= 1; k++) {
          const a = Math.atan2(p.z - -6, p.x - -11) + k * 0.12
          fireBullet(run, -11, -6, Math.cos(a) * 9, Math.sin(a) * 9, 5)
        }
        demo.dashAt = demo.t + 0.95
      }
      if (demo.dashAt && demo.t >= demo.dashAt) {
        demo.dashAt = 0
        demo.cmd.dash = true
      }
    },
    status: (run) => `Dash dipakai: ${run.totals.dashes}×`,
  },
  {
    id: 'skills',
    title: 'Skills & Ultimate',
    text: [
      'Gravity Collapse aktif otomatis di kerumunan terpadat: menarik musuh lalu meledak.',
      'Black Hole adalah ultimate. Energinya terisi dari mengalahkan musuh; saat penuh tekan Q (atau tombol ULT).',
    ],
    hint: 'Tekan tombol ultimate saat energi penuh.',
    script(demo) {
      const { run } = demo
      walk(demo, 2.5, 1.5, 0.7)
      if (every(demo, 3)) ring(demo, 9, 0, 7)
      if (demo.t > 4 && !run.ult.active) {
        if (run.ult.charge >= 100) {
          demo.ready = (demo.ready ?? 0) + 1
          if (demo.ready > 40) {
            demo.cmd.ult = true
            demo.ready = 0
          }
        } else run.ult.charge = Math.min(100, run.ult.charge + 0.35)
      }
    },
    status: (run) => (run.ult.active ? 'BLACK HOLE!' : `Energi Black Hole: ${Math.floor(Math.min(100, run.ult.charge))}%`),
  },
  {
    id: 'level-up',
    title: 'Level Up',
    text: [
      'Kristal biru adalah EXP. Cukup EXP berarti naik level, permainan berhenti, dan kamu memilih satu dari tiga peningkatan.',
      'Menaikkan skill sampai syaratnya terpenuhi membuka evolusi: Void Orb LV 5 + Gravity Collapse LV 3 menjadi Event Horizon.',
    ],
    script(demo) {
      const { run } = demo
      walk(demo, 5, 3, 1)
      if (every(demo, 3.4)) gainExp(run, run.need - run.exp)
    },
    status: (run) => (run.choice ? `Pilihan: ${run.choice.options.map((o) => o.name).join(' · ')}` : `Level ${run.level}`),
  },
  {
    id: 'enemies',
    title: 'Enemies & Bosses',
    text: [
      'Voidling (bulat) mengejar lurus. Shadow Crawler (lancip) cepat dan mengapit. Abyss Shooter (wajik) menembak dari jauh. Musuh yang lebih besar dan terang adalah Elite.',
      'Abyssal Warden datang pada menit ke-3. Area merah menandai serangannya: keluar sebelum terisi penuh. Kalahkan ia untuk mendapat Boss Chest.',
    ],
    setup(demo) {
      const { run } = demo
      spawnBoss(run)
    },
    script(demo) {
      walk(demo, 6, 3.5, 0.9)
      if (every(demo, 3)) {
        for (let i = 0; i < 3; i++) spawnEnemy(demo.run, ENEMY_TYPES[i], -10 + i * 10, i === 1 ? 6 : -5, demo.run.director.scale)
      }
    },
    status: (run) => (run.boss.alive ? `${run.boss.name} · fase ${run.boss.phase}` : 'Boss dikalahkan'),
  },
  {
    id: 'equipment',
    title: 'Equipment',
    text: [
      'Dekati peti untuk membukanya. Equipment langsung terpasang; slotnya 6. Bila penuh, kamu memilih mana yang diganti.',
      'Common → Rare → Epic → Legendary. Pasangan tertentu menghasilkan synergy. Cursed Chest memberi barang kuat dengan risiko yang dijelaskan sebelum dibuka. Semua equipment hilang saat run berakhir.',
    ],
    setup(demo) {
      placeChest(demo.run, 'rare', 6, 0)
    },
    script(demo) {
      const { run, cmd } = demo
      const chest = run.chests.find((c) => c.type === 'rare')
      if (chest.active && chest.state === 'closed' && demo.t > 1) cmd.x = Math.sign(chest.x - run.player.x)
      // setelah peti: perlihatkan sebuah synergy, lalu ulangi dari awal
      if (demo.t > 5 && !demo.gave) {
        demo.gave = true
        giveItem(run, { id: 'black-prism', rarity: 'epic' })
        giveItem(run, { id: 'void-catalyst', rarity: 'epic' })
      }
      if (every(demo, 2.5) && demo.t > 5) ring(demo, 4, 0, 8)
    },
    status(run) {
      const names = run.items.map((it) => itemDef(it.id).name)
      const synergy = activeSynergies(run.items)
      return names.length ? `${names.join(', ')}${synergy.length ? ` — ${synergy[0].name}!` : ''}` : 'Slot masih kosong'
    },
  },
  {
    id: 'survival',
    title: 'Survival Guide',
    text: [
      'Jangan berhenti di tengah kepungan: bergerak melingkar dan sisakan jalan keluar. Ambil item sementara: hati memulihkan HP, panah hijau mempercepat, pedang jingga menambah damage.',
      'Pause kapan saja dengan Esc/P. Tidak ada kemenangan: tujuannya bertahan selama mungkin dan memecahkan rekormu.',
    ],
    script(demo) {
      walk(demo, 7, 4, 1.2)
      if (every(demo, 1.8)) {
        ring(demo, 4, undefined, 10)
        demo.n = (demo.n ?? 0) + 1
        const a = demo.t * 1.2 + 1.2
        spawnDrop(demo.run, Math.cos(a) * 7, Math.sin(a) * 4, ['speed', 'damage', 'exp'][demo.n % 3])
      }
    },
    status: (run) => `Bertahan · ${run.totals.kills} musuh dikalahkan`,
  },
]
