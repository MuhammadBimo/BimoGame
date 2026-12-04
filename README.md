# BimoGame

Tempat nongkrong main game bareng teman: buat room, kirim kodenya, mulai.
Game utama **FlippyCards** (kartu warna-warni 2-10 pemain, online atau lawan komputer), plus **Chess** 3D lawan komputer dan pratinjau **Undercover**.

**Main sekarang: https://muhammadbimogame.vercel.app**

Stack: React 19 + Vite + Tailwind CSS v4 + Supabase + three.js. Deploy: Vercel.

![Beranda BimoGame](docs/screenshots/beranda.png)

## Tampilan

| Setup FlippyCards | Roulette arena |
|---|---|
| ![Setup: kartu mode, karakter, arena](docs/screenshots/setup.png) | ![Roulette arena acak](docs/screenshots/roulette-arena.png) |
| **Combo Tray** | **Color Shift di arena 3D** |
| ![Combo Tray bernomor di atas tangan](docs/screenshots/combo-tray.png) | ![Efek Color Shift 3D](docs/screenshots/color-shift-3d.png) |

<p align="center">
  <img src="docs/screenshots/main-hp.png" alt="Main di HP" width="260">
  &nbsp;&nbsp;
  <img src="docs/screenshots/gabung-hp.png" alt="Gabung room di HP" width="260">
</p>

## Fitur

- **Main online lewat room:** kode room enam huruf, lobby dengan karakter dan status siap, timer giliran dari server,
  rematch, dan bisa lanjut lagi setelah refresh. Semua aturan diperiksa di database, bukan di browser.
- **Lawan komputer:** 2-10 pemain dengan jelly komputer.
- **Enam arena 3D:** Sakura Championship, Frozen Kingdom, Neon Cyber Arena, Royal Coliseum, Tropical Paradise,
  Haunted Carnival. Dirender di Web Worker supaya kartu dan tombol tetap mulus.
- **Roulette arena dan karakter:** di room online, arena acak diundi server dan sama untuk semua pemain.
- **Kartu spesial:** Skip, Reverse, +2, Color Shift, Color Burst, dan Jelly Swap (kartu langka, tukar tangan).
- **Combo Tray:** lempar beberapa kartu angka yang sama sekaligus.
- **Grafik:** Otomatis / Tinggi / Performa / Efek dikurangi. Otomatis turun sendiri bila perangkat kewalahan.
- **BimoGame Radio:** musik dan efek suara buatan sendiri (Web Audio), lagu mengikuti arena.

## Menjalankan

Butuh Node.js 22.22 atau lebih baru.

```powershell
npm install
Copy-Item .env.example .env   # lalu isi sendiri
npm run dev                   # http://localhost:5173
```

Perintah lain: `npm run lint`, `npm run build`, `npm run preview`.

## Mengisi .env

Supabase Dashboard > project BimoGame:

- `VITE_SUPABASE_URL`: Project URL (tombol **Connect**, atau Project Settings > Data API)
- `VITE_SUPABASE_PUBLISHABLE_KEY`: Project Settings > API Keys > **Publishable key**

Jangan pernah memakai Secret key / service_role key. Semua variabel `VITE_*` ikut terkirim ke browser.
Setelah mengubah `.env`, restart `npm run dev`.

## Setup Supabase (manual, sekali saja)

1. Dashboard > project BimoGame > **SQL Editor** > **New query**.
2. Jalankan isi file di `supabase/migrations/` **satu per satu, sesuai urutan nama file**:
   1. `20261203000000_rooms_init.sql`
   2. `20261203010000_kartu_jeli.sql`
   3. `20261204000000_flippycards_online.sql`
   4. `20261205000000_arena_pilihan.sql`
   5. `20261206000000_arena_undian.sql`

   Masing-masing harus berhasil ("Success. No rows returned").
3. **Authentication > Sign In / Providers**: aktifkan **Allow anonymous sign-ins**.
4. Restart `npm run dev`, lalu buka halaman **Status koneksi**: harus "Terhubung".

Tiap skrip dibungkus transaksi: bila gagal, tidak ada perubahan setengah jadi.
Saat membuat room, server menghapus room yang tidak aktif lebih dari 24 jam.

## Mengetes multiplayer

Sesi disimpan per browser, jadi dua tab biasa dianggap pemain yang sama.
Pakai jendela biasa + jendela incognito, dua browser, atau dua perangkat.

## FlippyCards

- Rute: `/flippycards` (setup), `/flippycards/main` (lawan komputer), `/room/<kode>` (online),
  `/flippycards/cara-main` (aturan lengkap).
- Aturan online ada di fungsi database (migration `20261204000000`); lawan komputer memakai
  `src/games/flippycards/engine.js`. **Keduanya harus diubah bersamaan.**
- Jelly Swap: 2 kartu di dek (`src/games/flippycards/rules.js`, sama dengan server).
- Detail desain dan keputusan: `docs/FLIPPYCARDS.md`; status pekerjaan: `docs/STATUS.md`.

## Chess

- Rute: `/chess` (persiapan), `/chess/main` (lawan komputer).
- Aturan lewat chess.js; komputer (4 level) berpikir di Web Worker; papan 3D three.js dengan cadangan 2D.
- Room online Chess belum tersedia. Detail: `docs/CHESS.md`.

## Deploy ke Vercel

1. [vercel.com/new](https://vercel.com/new) > import repo ini. Framework preset: **Vite**.
2. Environment Variables: isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY` (sama dengan `.env`).
3. Settings > Build and Deployment > Node.js Version: **22.x**.

`vercel.json` sudah mengatur rute SPA dan header keamanan.

## Struktur

```
src/
  app/            root aplikasi dan rute
  pages/          halaman (beranda, setup, room, main, chess, undercover)
  components/     komponen bersama; components/ui untuk komponen dasar
  games/          satu folder per game (flippycards, chess, undercover)
  arenas/         enam arena 3D, mesin render, worker, kualitas grafis
  audio/          BimoGame Radio: musik dan efek suara
  lib/            Supabase, room, roulette
  styles/         token desain (theme.css) dan gaya dasar
supabase/
  migrations/     SQL, dijalankan manual berurutan
docs/             catatan desain, status, dan screenshot
```
