# Status BimoGame

Diperbarui: 2026-12-03 (Stage 1 selesai; game kartu diganti menjadi FlippyCards).
Hasil uji di bawah berasal dari prototipe lama; yang masih berlaku adalah fondasi room.

## Sudah diuji di project Supabase asli (2 pemain)

- Akses tanpa login ditolak; login anonim aktif
- Buat room, gabung, mulai permainan
- Realtime menerima sinyal perubahan
- Kartu pribadi terpisah, tabel kartu tidak bisa diakses langsung
- Validasi giliran

## BELUM diuji di project asli

- [ ] Lebih dari 2 pemain
- [ ] Satu permainan penuh sampai ada pemenang

Keduanya baru lulus di database lokal tiruan. Jangan dianggap lulus sepenuhnya.

## Keputusan

- Nama platform: BimoGame. Nama atau konsep tidak diubah tanpa persetujuan pemilik.
- Game kartu: **FlippyCards** (lihat FLIPPYCARDS.md). Konsep Ludes dan Mau-Mau dibatalkan.
- Aturan FlippyCards belum disepakati.
- Admin (nanti): mengelola pengguna, laporan, room bermasalah, dan ketersediaan game.
