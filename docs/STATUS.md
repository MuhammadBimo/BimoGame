# Status BimoGame

Diperbarui: 2026-12-03 (Stage 1 selesai; game kartu diganti menjadi FlippyCards).
Hasil uji di bawah berasal dari prototipe lama; yang masih berlaku adalah fondasi room.

## Sudah diuji di project Supabase asli (2 pemain)

- Akses tanpa login ditolak; login anonim aktif
- Buat room, gabung, mulai permainan
- Realtime menerima sinyal perubahan
- Kartu pribadi terpisah, tabel kartu tidak bisa diakses langsung
- Validasi giliran

## BELUM diuji di project asli (catatan lama; kedua butir sudah diuji 2026-12-04, lihat bawah)

- [x] Lebih dari 2 pemain (4)
- [x] Satu permainan penuh sampai ada pemenang

Keduanya baru lulus di database lokal tiruan. Jangan dianggap lulus sepenuhnya.

## Keputusan

- Nama platform: BimoGame. Nama atau konsep tidak diubah tanpa persetujuan pemilik.
- Game kartu: **FlippyCards** (lihat FLIPPYCARDS.md). Konsep Ludes dan Mau-Mau dibatalkan.
- Aturan FlippyCards belum disepakati.
- Admin (nanti): mengelola pengguna, laporan, room bermasalah, dan ketersediaan game.

## Stage 2 (menunggu review)

Landing, pilih game, buat/gabung room, lobby, pratinjau arena. Diuji di browser dengan backend tiruan lokal,
lebar 1280 dan 360 px. Belum diuji di HP asli. Muka kartu, gameplay, dan audio belum dibuat.
Punggung kartu: versi ungu gelap (dievaluasi sebelum Stage 3).

## Dikerjakan lebih awal atas permintaan (di luar urutan stage)

Mode lawan komputer dengan aturan **sementara yang belum disepakati**, audio dasar dan radio,
muka kartu versi pertama. Keputusan terbaru (2026-12-04): lawan komputer adalah **fitur resmi**, bukan prototipe, memakai aturan di `engine.js`.
Stage 2 belum disetujui; kodenya belum di-commit.

## Stage 4-6 (2026-12-04, menunggu uji pemilik)

Diminta selesai sampai Stage 6 tanpa persetujuan per tahap.
- Stage 4: aturan di `/cara-main` menjadi aturan resmi; timer 15/30/45/60 (bawaan 30); waktu habis = ambil 1 lalu lewat.
- Stage 5: main online (migration 20261204000000). Diuji di database lokal dan backend tiruan.
  Migration sudah dijalankan pemilik. Diuji di Supabase asli (4 klien lewat API): bagi kartu, privasi, Realtime, timer habis, permainan penuh sampai menang, rematch, hapus room. Belum: uji browser di Supabase asli, 10 pemain asli, HP asli.
- Stage 6: lima lagu dengan crossfade, efek suara berlapis, bunyi timer, perbaikan performa.
- Juga: nama dan karakter bot, sepuluh karakter jelly dengan lima siluet, pilih karakter di lobby.

Belum ada: halaman profil dan pengaturan, statistik tersimpan, chat, peran Admin, skor antar ronde.
