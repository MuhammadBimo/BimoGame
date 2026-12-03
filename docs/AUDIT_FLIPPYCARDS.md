# Audit peralihan ke FlippyCards (2026-12-03)

Kode aplikasi belum diubah. Aplikasi masih menjalankan prototipe lama (Ludes).

## Dipertahankan

- Konfigurasi React, Vite, Tailwind, lint, Vercel, `.htaccess`
- `src/lib/supabase/` (client, sesi anonim, tes koneksi)
- Fungsi room: create_room, join_room, set_ready, leave_room, kick_player, claim_host, back_to_lobby
- Heartbeat/status online dan reconnect (di get_room)
- `useRoom`, `RoomPage`, `NameForm`, `Lobby`, registry game, rute
- Komponen `Button`, token desain, maskot (ditinjau lagi di Stage 2)

## Diganti (Ludes)

| Bagian | Tindakan | Kapan |
|---|---|---|
| Nama "Ludes" di registry, README, punggung kartu | Ganti FlippyCards | Stage 2 |
| `src/games/kartu-jeli/` (Card, table.css) | Buat ulang sesuai design sheet | Stage 3 |
| `src/games/kartu-jeli/` (Board, effects, useTableEffects) | Layout arena dan animasi dipakai sebagai bahan, bukan apa adanya | Stage 2-3 |
| `engine.js`, `rules.js`, `SoloPage` (lawan komputer) | Tulis ulang setelah aturan disepakati | Stage 4 |
| Fungsi start_game, play_cards, draw_card, pass_turn, call_jeli, catch_jeli, skip_offline, new_deck, tabel private.games/hands | Ganti lewat **migration baru** | Stage 4-5 |
| Id internal `kartu-jeli` (registry, check constraint, create_room) | Ganti `flippycards` lewat migration baru | Stage 4-5 |

Migration lama tidak diedit atau dihapus. get_room mencampur data room dan permainan,
jadi bagian permainannya ikut ditulis ulang.
