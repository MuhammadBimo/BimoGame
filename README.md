# GamabonteGame

Tempat nongkrong main game bareng teman: buat room, kirim kodenya, mulai.
Game utama **FlippyCards** (kartu warna-warni 2-10 pemain, online atau lawan komputer), **Chess** 3D (online 2 pemain atau lawan komputer), dan pratinjau **Undercover**.

> Nama tampilan sementara **GamabonteGame**. Nama kode, repo, dan kunci penyimpanan tetap `BimoGame`.

**Main sekarang: https://muhammadbimogame.vercel.app**

Stack: React 19 + Vite + Tailwind CSS v4 + Supabase + three.js. Deploy: Vercel.

![Beranda GamabonteGame](docs/screenshots/beranda.png)

## Tampilan

### FlippyCards

| Setup (karakter, mode, arena) | Roulette arena |
|---|---|
| ![Setup FlippyCards dengan 14 karakter jelly](docs/screenshots/setup.png) | ![Roulette arena acak](docs/screenshots/roulette-arena.png) |
| **Combo Tray** | **Color Shift di arena 3D** |
| ![Combo Tray bernomor di atas tangan](docs/screenshots/combo-tray.png) | ![Efek Color Shift 3D](docs/screenshots/color-shift-3d.png) |

**14 karakter jelly**, termasuk yang baru: Tai, Bebek, Ayam, dan Jerapah.

![Pilihan karakter jelly](docs/screenshots/karakter.png)

### Chess

| Papan 3D (tema Samudra) | Room online |
|---|---|
| ![Chess 3D lawan komputer](docs/screenshots/chess-3d.png) | ![Lobby room Chess online](docs/screenshots/chess-room.png) |

### Akun & admin

![Panel admin](docs/screenshots/admin.png)

### Di HP

<p align="center">
  <img src="docs/screenshots/chess-hp.png" alt="Chess di HP (tema Sakura Senja)" width="220">
  &nbsp;
  <img src="docs/screenshots/perlu-akun-hp.png" alt="Main online perlu akun" width="220">
  &nbsp;
  <img src="docs/screenshots/masuk-hp.png" alt="Halaman masuk" width="220">
</p>
<p align="center">
  <img src="docs/screenshots/main-hp.png" alt="FlippyCards di HP" width="220">
  &nbsp;
  <img src="docs/screenshots/gabung-hp.png" alt="Gabung room di HP" width="220">
</p>

## Fitur

- **Main online lewat room:** kode room enam huruf, lobby dengan karakter dan status siap, timer giliran dari server,
  rematch, dan bisa lanjut lagi setelah refresh. Semua aturan diperiksa di database, bukan di browser.
- **Lawan komputer:** 2-10 pemain dengan jelly komputer.
- **Enam arena 3D:** Sakura Championship, Frozen Kingdom, Neon Cyber Arena, Royal Coliseum, Tropical Paradise,
  Haunted Carnival. Dirender di Web Worker supaya kartu dan tombol tetap mulus.
- **Roulette arena dan karakter:** di room online, arena acak diundi server dan sama untuk semua pemain.
  14 karakter jelly (termasuk Tai, Bebek, Ayam, Jerapah).
- **Kartu spesial:** Skip, Reverse, +2, Color Shift, Color Burst, dan Jelly Swap (kartu langka, tukar tangan).
- **Combo Tray:** lempar beberapa kartu angka yang sama sekaligus.
- **Grafik:** Otomatis / Tinggi / Performa / Efek dikurangi. Otomatis turun sendiri bila perangkat kewalahan.
- **BimoGame Radio:** musik dan efek suara buatan sendiri (Web Audio), lagu mengikuti arena. Diperbaiki untuk iPhone
  (suara bangun lagi setelah layar dikunci, tetap bunyi saat mode senyap).
- **Chess 3D:** online 2 pemain lewat kode room (langkah dan jam diperiksa di server) atau lawan komputer 4 level.
  Lima tema papan, kamera atas/normal, layar penuh (juga di iPhone), suara bidak kayu, dan panduan cara main.
- **Akun:** lawan komputer bebas tanpa akun; **main online (buat & gabung room) wajib masuk/daftar**.
  Ada lupa password lewat email dan **panel admin** (lihat/tutup room, beri/cabut peran admin). Detail: `docs/AKUN.md`.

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
   6. `20261207000000_chess_online.sql`
   7. `20261208000000_akun_admin.sql`
   8. `20261209000000_room_wajib_akun.sql`
   9. `20261210000000_karakter_baru.sql`

   Masing-masing harus berhasil ("Success. No rows returned").
3. **Authentication > Sign In / Providers**: aktifkan **Allow anonymous sign-ins** dan **Allow new users to sign up**.
   Untuk sementara **Confirm email dimatikan** (belum ada SMTP sendiri), jadi daftar langsung bisa masuk.
   **Authentication > URL Configuration**: Site URL = alamat Vercel, Redirect URLs berisi `<alamat>/reset-password`.
   Admin pertama ditetapkan lewat SQL Editor (lihat `docs/AKUN.md`).
4. Restart `npm run dev`, lalu buka halaman **Status koneksi**: harus "Terhubung".

Tiap skrip dibungkus transaksi: bila gagal, tidak ada perubahan setengah jadi.
Saat membuat room, server menghapus room yang tidak aktif lebih dari 24 jam.

## Mengetes multiplayer

Sesi disimpan per browser, jadi dua tab biasa dianggap pemain yang sama.
Pakai jendela biasa + jendela incognito, dua browser, atau dua perangkat, dan **masuk dengan akun berbeda** di masing-masing.

## FlippyCards

- Rute: `/flippycards` (setup), `/flippycards/main` (lawan komputer), `/room/<kode>` (online),
  `/flippycards/cara-main` (aturan lengkap).
- Aturan online ada di fungsi database (migration `20261204000000`); lawan komputer memakai
  `src/games/flippycards/engine.js`. **Keduanya harus diubah bersamaan.**
- Jelly Swap: 2 kartu di dek (`src/games/flippycards/rules.js`, sama dengan server).
- Detail desain dan keputusan: `docs/FLIPPYCARDS.md`; status pekerjaan: `docs/STATUS.md`.

## Chess

- Rute: `/chess` (persiapan + cara main), `/chess/main` (lawan komputer), `/chess/room/<kode>` (online).
- Aturan lewat chess.js di browser; di room online, langkah, jam, dan hasil diperiksa ulang oleh fungsi PL/pgSQL di server.
- Komputer (4 level) berpikir di Web Worker; papan 3D three.js dengan cadangan 2D. Detail: `docs/CHESS.md`.

## Akun

- Rute: `/masuk`, `/daftar`, `/reset-password`, `/akun`, `/admin`.
- Peran admin disimpan di server (`private.user_roles`); semua aksi admin diperiksa ulang di server. Detail: `docs/AKUN.md`.

## Deploy ke Vercel

1. [vercel.com/new](https://vercel.com/new) > import repo ini. Framework preset: **Vite**.
2. Environment Variables: isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY` (sama dengan `.env`).
3. Settings > Build and Deployment > Node.js Version: **22.x**.

`vercel.json` sudah mengatur rute SPA dan header keamanan.

## Struktur

```
src/
  app/            root aplikasi dan rute
  pages/          halaman (beranda, setup, room, main, chess, undercover, akun & admin)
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
