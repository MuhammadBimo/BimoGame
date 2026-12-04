# BimoGame

Website mini game multiplayer dengan room pribadi.
Stack: React + Vite + Tailwind CSS v4 + Supabase. Target deploy: Vercel.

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

Jangan pernah memakai Secret key / service_role key. Semua variabel `VITE_*`
ikut terkirim ke browser. Setelah mengubah `.env`, restart `npm run dev`.

## Setup Supabase (manual, sekali saja)

1. Dashboard > project BimoGame > **SQL Editor** > **New query**.
2. Salin seluruh isi `supabase/migrations/20261203000000_rooms_init.sql`, klik **Run**.
3. New query lagi, salin `supabase/migrations/20261203010000_kartu_jeli.sql`, klik **Run**.
   Lalu sekali lagi untuk `supabase/migrations/20261204000000_flippycards_online.sql` (main online).
   Urutannya wajib. Masing-masing harus berhasil ("Success. No rows returned").
4. **Authentication > Sign In / Providers**: aktifkan **Allow anonymous sign-ins**.
5. Restart `npm run dev`. Panel status di beranda harus "Terhubung".

Tiap skrip dibungkus transaksi: bila gagal, tidak ada perubahan setengah jadi.
Catatan: saat membuat room, server menghapus room yang tidak aktif lebih dari 24 jam.

## Mengetes multiplayer

Sesi disimpan per browser, jadi dua tab biasa dianggap pemain yang sama.
Pakai jendela biasa + jendela incognito, dua browser, atau dua perangkat.

## FlippyCards

Game kartu 2-10 pemain: main online lewat room, atau lawan komputer di `/solo`. Aturan ada di `/cara-main`.
Aturan online diperiksa fungsi database (migration 20261204000000); lawan komputer memakai
`src/games/flippycards/engine.js`. Keduanya harus diubah bersamaan.

Lawan komputer masih **mode tes Jelly Swap** (`src/games/flippycards/rules.js`); normalnya 2 kartu tanpa jaminan.
Folder `src/games/kartu-jeli/` dan `src/pages/SoloPage.jsx` adalah sisa prototipe yang tidak dipakai.

## Deploy ke Vercel

Framework preset: Vite. Isi dua variabel `VITE_*` yang sama di
Project Settings > Environment Variables. `vercel.json` sudah mengatur rute SPA.

## Struktur

```
src/
  app/            root aplikasi dan rute
  pages/          halaman
  components/     komponen; components/ui untuk komponen dasar
  games/          registry.js + satu folder per game
  audio/          BimoGame Radio (kerangka, belum ada file audio)
  lib/supabase/   konfigurasi, client, tes koneksi
  styles/         token desain (theme.css) dan gaya dasar
supabase/
  migrations/     SQL, dijalankan manual
```
