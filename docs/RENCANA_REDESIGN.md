# Rencana redesign BimoGame (Tahap A, 2026-12-04)

Status: **menunggu persetujuan**. Belum ada kode yang diubah dan belum ada dependency baru.

## 1. Audit

Lokasi `D:\laragon\www\BimoGame`, branch `stage3-kartu`. Lint dan build lulus, `npm audit` 0 kerentanan.
**31 file pekerjaan Stage 4-6 belum di-commit**, termasuk migration yang sudah dijalankan di Supabase.

Stack: React 19.3, Vite 8, Tailwind 4, React Router 8, Motion, Supabase, lucide. Tidak ada library 3D.

| Dipertahankan | Diperbaiki | Didesain ulang |
|---|---|---|
| Supabase, auth anonim, room, presence, reconnect | Radio: belum ada daftar lagu | Beranda (terlalu FlippyCards; ada Buat/Gabung/Cara main) |
| Aturan server dan `engine.js`, timer server | Color picker, combo, efek Color Shift/Burst | Halaman per game (sekarang satu halaman persiapan generik) |
| `Board`, kursi responsif, pembukaan, kemenangan | Tipografi | Arena (baru ada satu meja CSS) |
| Kartu SVG, karakter jelly, AudioManager | Navigasi atas/bawah | |

Tidak dipakai lagi (boleh dihapus bila disetujui): `src/games/kartu-jeli/`, `src/pages/SoloPage.jsx`,
`src/games/flippycards/EvilJelly.jsx`, `CardFan`.

## 2. Pendekatan 3D

Komputer pengembangan: Ryzen 3 3250U, grafis terintegrasi, RAM 6 GB. Anggaran performa harus ketat.

| Pilihan | Hasil | Biaya |
|---|---|---|
| CSS 3D + SVG berlapis (sekarang) | Kedalaman semu, pencahayaan terbatas | Tanpa dependency |
| **three.js untuk latar dan panggung (disarankan)** | Ruang, kamera, cahaya, partikel sungguhan | 1 dependency, dimuat hanya di arena |
| React Three Fiber (+ drei) | Sama, ditulis deklaratif | 2-3 dependency; fiber 9.8 mensyaratkan React < 19.4 |
| Gambar pra-render | Paling indah | Butuh aset ilustrator; belum ada |

Rancangan:
- Kanvas 3D hanya latar dan panggung. Kartu, kursi, timer, dan tombol tetap DOM supaya terbaca dan bisa diakses.
- Posisi meja terhadap kamera dibuat tetap di semua arena, agar kursi DOM selalu pas; yang berbeda lingkungan dan framing.
- Geometri dibuat dari kode (gaya low-poly, original). **Tidak akan fotorealistik.**
- Tiga tingkat kualitas: Penuh, Hemat, Mati. Cadangan gambar CSS bila WebGL gagal; hormati reduced motion;
  batasi resolusi (DPR maks 1,5), animasi latar 30 fps, berhenti saat tab tersembunyi.
- Pratinjau arena berupa satu gambar hasil render, bukan enam kanvas.

**Gerbang uji:** buat satu arena (Sakura) dulu, ukur fps di komputer ini dan HP asli.
Lanjut lima arena lain hanya bila meja 10 pemain tidak turun lebih dari sekitar 10% dari sekarang.

## 3. Struktur yang diusulkan

Rute: `/` (hub), `/flippycards`, `/chess`, `/undercover`, `/room/:code` (tetap).
Rute lama `/create`, `/join`, `/solo`, `/cara-main` dialihkan agar tautan lama tidak mati.

```
src/hub/                 beranda dan navigasi platform
src/games/<id>/          halaman setup, tema, font tiap game
src/arenas/index.js      daftar arena (nama, warna, kamera, musik, efek menang)
src/arenas/<id>/scene.js lingkungan 3D saja
src/arenas/ArenaStage    satu komponen panggung di belakang Board yang sama
```

Menambah arena = satu entri konfigurasi dan satu file scene. Gameplay tidak digandakan.

## 4. Perubahan database (belum dibuat)

Migration baru, hanya menambah: `rooms.arena`; fungsi `set_arena` (termasuk acak di server) dan
`set_max_players`; `get_room` mengirim keduanya. Migration lama tidak disentuh.
Create/Join Chess dan Undercover belum punya backend: ditampilkan sebagai pratinjau nonaktif berlabel "Segera".

## 5. Tipografi (usulan)

| Dunia | Judul | Angka/aksen | Teks UI |
|---|---|---|---|
| Hub BimoGame | Mochiy Pop One | - | Nunito |
| FlippyCards | Bagel Fat One | Lilita One | M PLUS Rounded 1c |
| Chess | Cormorant Garamond | - | Nunito |
| Undercover | Special Elite | - | Nunito |

## 6. Tahapan

| Tahap | Isi | Selesai bila |
|---|---|---|
| A | Audit dan rencana | Disetujui |
| B | Hub: hero multi-game, pemilihan game, navigasi baru | Diuji 360-1920 px |
| C0 | Prototipe 3D satu arena dan pengukuran | Lolos gerbang uji, atau ganti pendekatan |
| C | Setup FlippyCards, Chess, Undercover; pilih/acak/pratinjau arena; migration | Tombol mulai terlihat tanpa gulir panjang |
| D | Enam arena | Kartu terbaca di semua arena |
| E | FLIPPY!, Color Shift, Color Burst, color picker, combo, kocok/bagi, indikator giliran, kemenangan per arena | Aturan tidak berubah |
| F | Audio (daftar lagu radio, musik per konteks dan arena), responsif, performa | Diukur ulang |

## 7. Risiko

| Risiko | Penanganan |
|---|---|
| 3D menurunkan fps | Gerbang uji, tingkat kualitas |
| Kursi DOM tidak pas dengan meja 3D | Kamera meja tetap; uji tumpang tindih 7 ukuran layar |
| Tautan dan bookmark lama | Pengalihan rute |
| Layar penuh dan overlay kemenangan | Diuji ulang tiap tahap |
| Efek dramatis mengganggu main | Singkat, bisa dilewati, reduced motion |

## 8. Menunggu keputusan

1. Commit pekerjaan yang ada sebelum mulai.
2. Arti "durasi pertandingan": waktu per giliran (sudah ada) atau batas waktu seluruh pertandingan (aturan baru).
3. Setuju memasang `three` untuk prototipe C0.
4. Nasib jelly keliaran dan kartu jebakan di beranda.
5. Setuju migration tambahan di Tahap C.
