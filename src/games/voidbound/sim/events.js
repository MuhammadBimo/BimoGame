// Antrean event simulasi → renderer/UI/audio. Isinya objek yang dipakai ulang (tanpa alokasi per kejadian).
// Simulasi menulis (push), renderer membaca semua lalu mengosongkan (count = 0) sekali per frame.
// Tahap audio nanti cukup ikut membaca antrean yang sama.
export const EV = {
  HIT: 1, // x, z, a = damage, b = 1 jika kritikal
  KILL: 2, // x, z, a = indeks tipe musuh, b = 1 jika elite
  HURT: 3, // Nyx terkena: a = damage
  ORB_FIRE: 4,
  SHOT: 5, // musuh menembak
  GC_START: 6, // a = radius
  GC_BOOM: 7, // a = radius
  ULT_START: 8,
  ULT_FORM: 9,
  ULT_BOOM: 10, // a = radius
  ULT_END: 11,
  LEVEL: 12, // a = level baru
  BOSS_WARN: 13,
  BOSS_SPAWN: 14,
  BOSS_PHASE: 15, // a = fase
  BOSS_DIE: 16,
  CHEST_SPAWN: 17,
  CHEST_OPEN: 18,
  PICKUP: 19,
  EVOLVE: 20,
  DEATH: 21,
  SLAM: 22, // a = radius
  EXPLODE: 23, // a = radius
  ELITE: 24,
  HORIZON: 25, // ledakan kecil evolusi Event Horizon, a = radius
  EQUIP: 26, // a = indeks rarity
  SYNERGY: 27,
  ITEM: 28, // item sementara diambil, a = indeks jenis
  CURSE: 29,
  VEIL: 30, // ledakan dash (Phantom Veil), a = radius
  REFLECT: 31, // Cursed Mirror, a = radius
  HEAL: 32, // Soul Eater / bangkit dari Abyss Pendant
  BOUNCE: 33, // orb memantul (Black Prism)
}

export function createEvents(size = 512) {
  const list = Array.from({ length: size }, () => ({ type: 0, x: 0, z: 0, a: 0, b: 0 }))
  return {
    list,
    count: 0,
    push(type, x = 0, z = 0, a = 0, b = 0) {
      if (this.count >= size) return // penuh: event kosmetik boleh hilang, logika tidak bergantung padanya
      const e = list[this.count++]
      e.type = type
      e.x = x
      e.z = z
      e.a = a
      e.b = b
    },
  }
}
