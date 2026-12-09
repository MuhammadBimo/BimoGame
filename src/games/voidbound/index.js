// VOIDBOUND: survivor 2.5D single-player (bullet heaven) dengan tema dark fantasy.
// Dikembangkan bertahap; status 'development' membuatnya tidak dianggap siap main (isPlayable = false)
// (tampil sebagai "Akses awal" di beranda & navigasi). Rencana lengkap: docs/VOIDBOUND.md.
export const voidbound = {
  id: 'voidbound',
  name: 'VOIDBOUND',
  tagline: 'Bertahan dari gelombang monster di Abyssal Shrine.',
  minPlayers: 1,
  maxPlayers: 1,
  status: 'development',
  // hanya dimainkan sendiri di browser: tidak ada room, tidak memakai Supabase
  mode: 'solo',
  route: '/voidbound',
  audioContext: 'voidbound',
}
