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

## Jelly Swap (diimplementasikan 2026-12-04, mode lawan komputer)

Referensi: `referensi/jelly-swap-design.jpg`. Aturan dari teks kartu: tukar seluruh tangan dengan satu lawan,
lalu keduanya ambil 1. Asumsi yang belum dikonfirmasi: boleh dimainkan kapan saja pada gilirannya; target tidak
bisa menolak; warna yang berlaku tidak berubah; bila kartu terakhir, langsung menang tanpa menukar.

Kelangkaan (diseimbangkan atas permintaan): `JELLY_SWAP_COPIES = 2`, `JELLY_SWAP_STARTER = false` di
`src/games/flippycards/rules.js`. Desain kartu disamakan dengan keluarga kartu FlippyCards.

## Karakter Jelly Swap (diterapkan 2026-12-04)

Satu sistem di `src/characters/jellyswap/`, dipakai di kartu, beranda, jelly keliaran, dan animasi tukar.
Pratinjau semua ekspresi: `/pratinjau/jelly-swap`. Tawa memakai rekaman di `public/audio/jellyswap/`
`laugh1.mp3` dan `laugh2.mp3`, bergantian (lihat `KREDIT_AUDIO.md`). `src/games/flippycards/EvilJelly.jsx` tidak dipakai lagi.
Mode tes masih aktif di `rules.js` (normal: 2 kartu, tanpa jaminan).

Belum: input nama dan karakter bot, perbaikan animasi patah-patah, efek suara dan musik, main online.

## Presentasi sinematik (2026-12-04, mode lawan komputer)

Pembukaan (`Opening.jsx`): deck turun, kocok berkelompok, hentakan, jeda, bagi, buka kartu pertama,
"LET THE GAME BEGIN!". Ada tombol Lewati. Menang: sorotan pemenang (`Finale.jsx`), lalu layar perayaan
empat tema; tema dari `themeSeed` pertandingan; musik kemenangan sementara. Suara disintesis (original).

Belum: sinkron antar pemain. Main online belum menjalankan aturan FlippyCards; saat itu dibuat, hasil bagi,
kartu pertama, pemenang, dan `themeSeed` harus datang dari server.

## Arena (2026-12-04)

Enam arena 3D dari desain pemilik (`D:\DOWNLOADS\flippycards-arenas`), dipasang di `src/arenas/scenes/<id>.js`
dengan pembantunya di `src/arenas/fc/lib.js`. Kodenya dibiarkan hampir apa adanya; perubahan: impor,
huruf tekstur (Lilita One), dan versi ringan untuk lantai cermin dan air.

- Daftar arena (nama, lagu, tema kemenangan, warna cadangan): `src/arenas/index.js`.
- Panggung: `src/arenas/engine3d.js`. Kamera selalu dari sisi pemain dan diatur otomatis supaya
  meja 3D menempati kotak meja DOM; kursi, kartu, dan tombol tetap DOM. Meja CSS hanya tampil sebagai cadangan.
- Arena dirender di Web Worker (`src/arenas/worker.js`, OffscreenCanvas). Browser tanpa dukungan memakai thread utama.
- Kualitas (`src/arenas/quality.js`): Tinggi = bayangan, bloom, koreksi warna, pantulan; Performa = tanpa itu,
  material kaca jadi standar, maksimal 3 lampu titik; Efek dikurangi = tanpa 3D dan tanpa partikel hiasan
  (`html[data-fx=reduced]`). Otomatis memilih Performa di perangkat <= 4 inti dan turun satu tingkat bila
  render tertahan di laju terendah > 5 dtk. Render melambat sendiri bila GPU kewalahan.
- Pembukaan menunggu arena siap (maks 9 dtk solo, 3 dtk online karena server hanya memberi 10 dtk tambahan).
- Color Shift 3D: `createShiftFx` di `engine3d.js`, dibuat dan dikompilasi di awal supaya tanpa jeda shader.
- Online: host memilih lewat `set_arena` (Acak diundi server, `arena_roll` naik), semua pemain membaca
  `rooms.arena` dan memutar roulette saat `arenaRoll` berubah.
