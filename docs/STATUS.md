# Status BimoGame

Diperbarui: 2026-12-03 (Stage 1 selesai; game kartu diganti menjadi FlippyCards).
Hasil uji di bawah berasal dari prototipe lama; yang masih berlaku adalah fondasi room.

## Revisi mobile, akun, dan karakter baru (2026-12-05)

- **Mobile/iPhone:** audio dibangunkan lagi setelah layar dikunci & tetap bunyi saat mode senyap; papan Chess resolusi tinggi;
  layar penuh pengganti di iPhone; peringkat akhir FlippyCards & kartu Jelly Swap di cara main tidak terpotong lagi.
- **Chess:** suara bidak kayu, 3 tema papan baru (Marmer Malam, Sakura Senja, Samudra), panduan cara main.
- **Nama tampilan:** sempat GamabonteGame, dikembalikan ke BimoGame (2026-12-08). Akun dummy tetap `@gamabonte.test`.
- **Akun:** masuk, daftar, lupa password, panel admin. Main online wajib akun (trigger server). Lihat `docs/AKUN.md`.
- **FlippyCards:** karakter Tai, Bebek, Ayam, Jerapah (look 10–13).
- Migration 20261208, 20261209, 20261210 **sudah dijalankan** dan diverifikasi di project asli (17/17 cek RPC).
  Pengaturan Auth: signup menyala, Confirm email mati (sementara), Site URL & Redirect URL ke Vercel.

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

## Redesign besar (2026-12-04, commit 302088c)

Rencana dan tahapan: `RENCANA_REDESIGN.md` (Tahap A-F selesai dikerjakan).
- Hub `/` mewakili tiga game; Buat/Gabung/Cara main tidak lagi di beranda. Jelly keliaran hanya di beranda.
- `/flippycards`: setup satu layar (nama, karakter, jumlah pemain, waktu per giliran, arena + Acak, cara main,
  lawan komputer / buat room / gabung). `/flippycards/main` = lawan komputer. Rute lama dialihkan.
- Enam arena 3D dari desain pemilik (flippycards-arenas), dirender di Web Worker dengan meja 3D sungguhan.
  Kualitas Otomatis/Penuh/Hemat/Mati; WebGL gagal = meja dan gradasi CSS. Diukur di Ryzen 3 3250U:
  Hemat siap 3-7 dtk, halaman 60 fps; Penuh siap 6-17 dtk.
- Migration 20261205000000_arena_pilihan.sql **sudah dijalankan** di project asli (2026-12-04) (rooms.arena, set_arena dengan acak di server,
  set_max_players). Sebelum dijalankan, room online tetap jalan dengan arena Sakura dan lobby memberi catatan.
- Pemilih warna baru, combo dipilih langsung di tangan, gelombang Color Shift/Burst, cincin giliran,
  lencana sisa satu kartu, layar kemenangan mengikuti arena.
- Musik: tiga lagu baru (Karnaval Hantu, Gambit Senja, Berkas Rahasia), lagu mengikuti arena, daftar lagu di radio.
- `/chess` dan `/undercover`: pratinjau pengaturan saja; Buat/Gabung nonaktif berlabel "Segera". (Chess diperbarui, lihat bawah.)

## Redesign lanjutan (2026-12-04)

- Tipografi: Bricolage Grotesque (judul), Outfit (heading, nama, tombol, HUD), Plus Jakarta Sans (teks).
  Outline dan bayangan teks bertumpuk dihapus. Beranda: hero rata kiri, judul satu baris, CTA, daftar tiga game.
- Setup: tiga kartu mode (Lawan komputer / Buat room / Gabung room), pengaturan hanya untuk mode terpilih,
  kode room enam kotak. Roulette karakter dan roulette arena (melambat bertahap, berhenti dramatis, suara tik dan
  konfirmasi, acak memakai crypto).
- Online: roulette arena sama untuk semua pemain. Host memilih Acak -> server mengundi dan menaikkan
  `rooms.arena_roll`; semua pemain memutar roulette yang berhenti di `rooms.arena`.
  Migration 20261206000000_arena_undian.sql **sudah dijalankan** dan diuji pemilik (2026-12-04).
- Combo Tray: kartu combo pindah ke baki bernomor di atas tangan; bisa dikeluarkan, Batal mengembalikan ke tangan.
  Aturan combo tidak berubah.
- Animasi kartu: lemparan melengkung seperti gravitasi dengan miring 3D, kartu mendarat memantul dengan riak,
  suara saat mendarat. Ambil kartu lebih ringan.
- Color Shift/Burst di 3D: pilar energi, genangan cahaya dan dua gelombang kejut di meja, partikel berekor,
  atmosfer (cahaya + kabut) tetap condong ke warna aktif. Di DOM: inti pekat lalu cincin, partikel berekor.
- Grafik: Otomatis / Tinggi / Performa / Efek dikurangi. Otomatis turun sendiri bila arena terukur lambat
  (sesi ini saja). Nilai lama 'off' dibaca sebagai Efek dikurangi.
- Performa: arena disiapkan dulu ("Menyiapkan arena...", maks 9 dtk solo / 3 dtk online) sebelum kocok kartu;
  hitungan bagi kartu digabung per putaran; kartu bagi pakai animasi CSS (compositor); punggung kartu pembukaan
  will-change; Avatar di-memo. CPU thread utama saat pembukaan 6 pemain: ~3.370 ms -> ~2.330 ms,
  JavaScript ~1.600 ms -> ~710 ms (CDP, rata-rata 3 putaran).
- Jelly Swap kembali normal di mode lawan komputer: 2 kartu di dek, tanpa jaminan di kartu awal (mode tes dimatikan).
- Arena: tetap memakai desain pemilik (flippycards-arenas) sesuai permintaan sebelumnya; tidak dirancang ulang.

## Deploy (2026-12-04)

- Live: https://muhammadbimogame.vercel.app (project Vercel `bimogame`, juga bimogame-livid.vercel.app).
- Repo: https://github.com/MuhammadBimo/BimoGame. Vercel tersambung ke GitHub: push ke `main` = deploy produksi otomatis,
  push ke branch lain = deploy preview.
- Environment Variables di Vercel: hanya `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY` (Production + Preview).

## Chess lawan komputer (2026-12-04, belum di-commit)
- Halaman persiapan baru (`/chess`) dan layar permainan 3D (`/chess/main`). Detail: `docs/CHESS.md`.
- Dependensi baru: `chess.js` (aturan), `@fontsource/instrument-serif`, `@fontsource-variable/manrope`.
- Room online Chess: lihat bagian di bawah.

## Chess online (2026-12-04)
- Migration `20261207000000_chess_online.sql` **sudah dijalankan** di project asli (2026-12-04).
- Diuji di Supabase asli dengan 2 browser: buat room, gabung lewat link, Realtime tersambung, skakmat di kedua layar,
  room terhapus setelah kedua pemain keluar. Langkah sampai di layar lawan ±1–1,5 dtk.
- Diuji di Postgres lokal (PGlite, semua migration berurutan), backend tiruan + 2 browser: buat, gabung lewat link,
  room penuh, langkah tersinkron, refresh, remis, skakmat, main lagi (warna ditukar), waktu habis, keluar. Detail: `docs/CHESS.md`.
- Belum: uji di HP asli, jaringan lambat.
