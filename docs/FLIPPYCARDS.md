# FlippyCards

Platform: BimoGame. Game: FlippyCards, 2-10 pemain.
Game kartu multiplayer: mencocokkan warna, angka, dan simbol, dengan kartu aksi dan giliran.
Nama, logo, desain kartu, ilustrasi, animasi, dan suara harus original.

## Status aturan

**Belum disepakati final.** Mode lawan komputer memakai usulan sementara (`src/games/flippycards/engine.js`):
7 kartu; 0-9 dan Skip/Reverse/Draw Two dua salinan per warna; Color Shift dan Color Burst masing-masing 4.
Combo: semua angka yang sama dilempar sekaligus. Color Burst: ganti warna, lawan dengan kartu paling sedikit ambil 2.
Tinggal 1 kartu: FLIP!, lupa dan ditangkap ambil 2. Mode online belum memakai aturan ini.
Catatan batas dari Claude: FlippyCards boleh memakai mekanisme umum genre ini,
tetapi tidak akan dibuat sebagai salinan utuh paket aturan UNO.

## Referensi desain

`referensi/flippycards-design-sheet.jpg` (referensi utama untuk Stage 3).

- Angka 0-9 pada warna merah, kuning, hijau, biru (pastel)
- Badan kartu berbingkai krem, bidang putih bergelombang di tengah, indeks di dua sudut
- Aksi: Skip, Reverse, Draw Two
- Spesial: Color Shift (roda warna), Color Burst (ledakan warna), latar ungu gelap
- Punggung: ungu, dua maskot jelly, bunga, bintang, tulisan "FlippyCards"

### Perlu dikonfirmasi sebelum Stage 3 (tidak konsisten di sheet)

1. Indeks sudut sering berbeda dari angka tengah.
2. Satu kartu hijau memakai ikon Skip di tengah tetapi ikon Reverse di sudut.
3. Beberapa kartu +4 bersudut "+2".
4. Ada kartu berbintang tanpa angka: kartu apa?
5. Reverse digambar dalam beberapa bentuk: pilih satu.
6. Dua warna punggung kartu: gelap dan terang. Mana yang dipakai?

Usulan: sudut selalu sama dengan tengah, satu ikon per jenis.

## Roadmap

Rincian fitur: `FITUR_FLIPPYCARDS.md`.

| Stage | Isi |
|---|---|
| 2 | UI foundation: design system, landing, pilih game, create/join, lobby, layout arena |
| 3 | Kartu 3D, tangan, tumpukan, animasi lempar, visual shuffle/deal, efek FLIPPY!, Victory Screen dan variasinya, kontrol tampilan |
| 4 | Sepakati aturan: jumlah kartu awal, aksi, FLIPPY!, durasi timer, tindakan saat waktu habis; lalu logikanya |
| 5 | Multiplayer: shuffle/deal di server, timer server, sinkron FLIPPY! dan kemenangan, reconnect |
| 6 | Audio lengkap dan polish, performa |
| 7 | Testing: 2-10 pemain, HP asli (termasuk iPhone), split-screen, performa |
| 8 | Deployment |

## Kebutuhan audio

Terpusat: `AudioManager`, `useSound`, `SoundSettings`, `BimoGameRadio`.
Toggle dan volume terpisah untuk musik dan SFX, mute, tersimpan, tanpa autoplay,
tidak berbunyi akibat rerender, batasi suara yang bertumpuk.
Gaya: cute arcade, Japanese casual, soft electronic, bersih.

**SFX UI:** tombol, modal buka/tutup, pindah halaman, pilih menu, dropdown, Ready,
buat/gabung room, salin kode, ubah pengaturan, kembali.

**SFX FlippyCards:** pilih kartu, ambil, buang, bagi, Skip, Reverse, Draw Two,
Color Shift, Color Burst, pilih warna, giliran mulai, waktu hampir habis, waktu habis,
umumkan satu kartu, menang, kalah, selesai, rematch.

**Musik (butuh file original atau berlisensi, belum ada):** lobby (Japanese arcade),
FlippyCards (upbeat funky), Chess (piano lofi), Undercover (suspense).
Radio: play/pause, next/previous, volume, mute, playlist, minimize/expand, lintas halaman.

Sudah ada di `src/audio/`: SFX dan musik loop yang disintesis lewat Web Audio (original), radio di header,
pengaturan tersimpan. Belum: SFX timer (timer belum ada).
