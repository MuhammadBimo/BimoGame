# Chess

Identitas: **3D minimalis yang hangat** — krem, walnut, karamel/amber; sudut membulat dan tombol "clicky" (tepi tebal, amblas saat ditekan) seperti bagian lain BimoGame.
Font khusus Chess: Instrument Serif (judul, CHECKMATE, DRAW) + Manrope (UI, angka jam & notasi).
Acuan visual: paket referensi desain (render per state, sprite bidak, generator Three.js, token warna).

## Rute
- `/chess` — persiapan: Lawan komputer / Buat room / Gabung room. Hanya pengaturan mode terpilih yang tampil.
- `/chess/main` — layar permainan lawan komputer (layar penuh, tanpa kerangka situs, dimuat lazy).
- `/chess/room/:code` — room online 2 pemain: formulir gabung (link undangan), lobby, dan permainan (dimuat lazy).

## Sudah berfungsi (lawan komputer)
- Aturan lengkap lewat **chess.js 1.4** (BSD-2): langkah legal, skak, skakmat, pat, rokade, en passant,
  promosi (Menteri/Benteng/Gajah/Kuda), remis (bahan tidak cukup, pengulangan 3x, aturan 50 langkah).
- Riwayat SAN = satu-satunya sumber kebenaran; papan dihitung ulang dari situ. Permainan bertahan saat refresh (sessionStorage).
- **AI sungguhan** di Web Worker (`ai.js`): negamax + alpha-beta + quiescence + iterative deepening, nilai bahan +
  tabel posisi. 4 level: Pemula (kedalaman 1, kadang asal), Santai (2), Sedang (3 + quiescence), Kuat (sampai 6, batas 2,2 dtk).
  Memakai fungsi internal chess.js (`_moves/_makeMove/_undoMove`) karena 15x lebih cepat; otomatis pindah ke API publik bila tidak ada.
- Jam catur: Santai (tanpa jam), Cepat 10+5, Kilat 3+2, Peluru 1+0. Jam mulai setelah langkah pertama putih.
  Waktu habis = kalah, kecuali lawan tidak punya bahan untuk skakmat (remis).
- Menyerah (dengan konfirmasi), tawaran remis (komputer menilai posisi; menerima bila ia tidak unggul),
  batalkan langkah (mundur sampai giliranmu), main lagi, putar papan.
- Papan 3D (`scene3d.js`, three.js): lathe Staunton, kuda extrude, material porcelain/obsidian, kayu walnut-ivory prosedural.
  Hover terangkat 0,12 petak, terpilih 0,25 petak; titik langkah legal, cincin makan, sorot langkah terakhir,
  radial merah + label CHECK, gerak 280 ms dengan busur rendah, makan = pudar 360 ms, raja kalah rebah saat skakmat.
- Keyboard: panah memindah kursor ("atas" = arah lawan), Enter/spasi memilih & menjalankan. Pilihan promosi bisa pakai panah.
- Papan 2D cadangan (sprite bidak 3D) untuk grafis "Efek dikurangi", WebGL tidak tersedia, atau konteks WebGL hilang.

## Tema papan
- `boardThemes.js`: **Walnut Klasik** (kayu walnut & ivory, latar papan kayu dengan cahaya lampu amber) dan
  **Giok Taman** (giok hijau bermotif urat marmer & marmer krem, bingkai kuningan, latar hijau).
- Dipilih di halaman persiapan (langkah "Tema papan") atau menu pengaturan saat main; ganti langsung tanpa memuat ulang papan.
- Tema baru cukup ditambah satu objek di `BOARD_THEMES` (warna petak, bingkai, inlay, bidak, swatch) + variabel warna `.cg-root[data-board=...]` di `chess.css`.
- Sudut kamera: **Normal** (miring) atau **Dari atas** (hampir tegak lurus), lewat tombol kubus/persegi di bar atas atau menu ⚙. Transisi kamera 550 ms, pilihan diingat browser.
- Tombol layar penuh di bar atas (Fullscreen API; disembunyikan bila browser tidak mendukung, mis. iPhone).

## Performa
- Render hanya saat ada perubahan/animasi (0 frame saat diam). Penanda petak = mesh tipis, tekstur papan tidak diunggah ulang.
- Satu konfigurasi material PBR untuk papan & bidak → satu program shader. `checkShaderErrors` mati di produksi,
  kompilasi lewat `compileAsync`; komputer baru melangkah setelah papan siap.
- Tinggi: bayangan PCF 2048, clearcoat. Performa: tanpa shadow map, material standar, pixel ratio ≤ 1,25.
- chess.js punya chunk sendiri; beranda & FlippyCards tidak memuatnya.

## Room online
- Migration `supabase/migrations/20261207000000_chess_online.sql` (hanya menambah; FlippyCards tidak diubah).
  Tabel `private.chess_games` tidak bisa dibaca/ditulis klien; semua lewat fungsi `chess_*` (SECURITY DEFINER).
- **Server memeriksa setiap langkah** dengan aturan catur lengkap di PL/pgSQL (`private.cg_*`): langkah legal, skak, skakmat,
  pat, rokade, en passant, promosi, bahan tidak cukup, pengulangan tiga kali, 50 langkah. Langkah disimpan sebagai UCI.
- Diuji silang dengan chess.js di Postgres lokal (PGlite): 24.400 posisi acak + posisi jebakan (pin en passant, rokade
  melewati petak diserang, promosi) = 0 beda; 25 permainan acak penuh lewat RPC = hasil akhir sama; 45 uji keamanan/alur.
- Jam catur di server (`turn_started` + sisa ms, increment); klien menghitung mundur dengan koreksi selisih jam server.
  Saat jam tampil 0 klien memanggil `chess_claim_timeout`; server yang memutuskan.
- Fungsi: `chess_create`, `chess_join`, `chess_settings` (host: waktu & warna host w/b/acak), `chess_start` (main lagi:
  warna ditukar), `chess_move`, `chess_resign`, `chess_offer_draw`, `chess_answer_draw`, `chess_claim_timeout`,
  `chess_claim_abandon` (lawan terputus > 60 dtk), `chess_leave` (keluar saat main = kalah), `chess_get`.
- Klien: `useOnlineChess` — Realtime pada `rooms.version` + polling cadangan; langkah sendiri tampil seketika lalu
  dicocokkan dengan server. Komponen layar dipakai bersama dengan mode komputer (`GameUI.jsx`).
- Belum: penonton, chat, daftar "room saya", rating.

## Belum (jujur)
- Kunjungan pertama ke papan 3D di laptop lambat: ±1,5 dtk inisialisasi (parse three.js + kompilasi shader dingin).
  Bisa dipindah ke OffscreenCanvas worker seperti arena FlippyCards bila perlu.
