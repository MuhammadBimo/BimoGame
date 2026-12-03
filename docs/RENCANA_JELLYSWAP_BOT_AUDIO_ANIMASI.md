# Audit dan rencana (2026-12-04, belum diimplementasikan)

## Hasil audit animasi (Edge headless, CPU diperlambat 4x, median 3 kali; angka relatif, bukan angka perangkat asli)

| Kondisi saat melempar kartu | 4 pemain | 10 pemain |
|---|---|---|
| Apa adanya | 27 fps | 21 fps |
| Tanpa animasi jelly | 48 fps | 33 fps |
| Tanpa filter bayangan | 20 fps | 21 fps |
| Tanpa keduanya | 47 fps | 43 fps |

Jeda klik sampai kartu mulai terbang: sekitar 150-200 ms.

Penyebab:
1. Terukur: animasi jelly tak berhenti di dalam SVG (digambar ulang tiap frame; juga di panel peringkat).
2. Ikut berpengaruh di meja ramai: filter drop-shadow dan brightness pada kartu SVG.
3. Dari kode, belum diukur terpisah: kartu hilang dari tangan sebelum kartu terbang muncul; seluruh Board
   render ulang; `layout` pada daftar peringkat; JellyPals tetap menghitung saat pertandingan walau tersembunyi.

## Audio
Efek suara satu lapis nada/derau tanpa ruang atau kompresor. Musik berulang tiap 3,6-4,3 detik (melodi),
2 lagu per konteks, tanpa pergantian otomatis atau transisi.

## Lawan komputer
Nama bot tetap (daftar di PlayPage), tidak bisa diubah. Karakter: bentuk sama, beda warna dan aksesori.

## Rencana

| Urutan | Paket | Stage | Isi |
|---|---|---|---|
| 1 | Animasi | 3 | Jelly digerakkan di elemen pembungkus (bukan di dalam SVG) dan dikurangi; kartu jadi lapisan ringan tanpa filter; kartu terbang muncul seketika; memo komponen; hentikan loop tersembunyi; ukur ulang |
| 2 | Karakter dan nama bot | 3 | Input nama tiap bot (terisi acak, bisa diubah); bentuk, wajah, warna, aksen berbeda; pilih karakter sendiri; reaksi menang, kalah, kaget |
| 3 | Jelly Swap visual | 3 | Kartu 3D dari referensi; animasi pertukaran dan suaranya, dicoba lewat pratinjau tanpa masuk dek |
| 4 | Jelly Swap aturan | 4 | Setelah disepakati; online menyusul di Stage 5 |
| 5 | Audio dan musik | 6 | SFX berlapis; 5 lagu (Japanese Arcade, Colorful Battle, Funky Jelly, Neon Rush, Sakura Chill) berstruktur panjang, crossfade, pergantian otomatis |

Referensi gambar Jelly Swap belum diterima.

## Keputusan yang dibutuhkan untuk Jelly Swap
Jumlah di dek; boleh dimainkan kapan saja atau harus cocok; memilih warna atau tidak; target boleh menolak;
bila Jelly Swap kartu terakhir; kewajiban FLIP bila setelah tukar tinggal 1 kartu; batas pemakaian.
