# Kebutuhan fitur visual dan interaksi FlippyCards (dicatat 2026-12-04)

Status semua butir: **direncanakan**, kecuali disebut lain.
Prinsip: komponen visual, audio, dan logika dipisah; performa multiplayer tidak dikorbankan demi animasi;
hormati prefers-reduced-motion; optimal di desktop dan HP.

## 1. Kartu 3D (Stage 3)
Design sheet = referensi utama, bukan untuk disalin mentah; bagian yang tidak konsisten disempurnakan.
Glossy, rounded, timbul, berkedalaman, pastel, highlight dan bayangan. Bukan flat atau sekadar gradient.
Tiap kartu komponen React/CSS/SVG sendiri, bukan potongan gambar sheet.
Kondisi sekarang: kartu SVG sudah ada, tetapi masih cenderung datar.

## 2. Peringatan "FLIPPY!" saat satu kartu (Stage 3 visual, 5 sinkron, 6 suara)
Teks besar, pop-up, glow, partikel, getaran visual, SFX khusus; semua pemain di room tahu.
Kondisi sekarang: prototipe lawan komputer punya tombol "FLIP!" kecil, belum seperti ini.
Keputusan Stage 4: muncul otomatis, atau tombol yang harus ditekan dan bisa ditangkap?

## 3. Victory Screen "FLIPPY WINNER!" (Stage 3 visual, 5 sinkron, 6 suara)
Layar penuh, nama pemenang dramatis, confetti banyak, kembang api, sparkle, glow, partikel 3D, SFX.
Variasi latar: Japanese Arcade, Sakura Festival, Neon Party, Colorful Celebration; animasi juga bervariasi.
Semua pemain melihat momen yang sama: server menentukan waktu dan variasinya.
Kondisi sekarang: pop-up kecil "VICTORY!" dengan confetti.

## 4. Kontrol tampilan di pojok kanan atas arena (Stage 3)
Minimize (sembunyikan tampilan, sesi tetap jalan), Maximize/Restore (area game),
Close (keluar dengan konfirmasi), Fullscreen (Fullscreen API).
Hanya mengatur tampilan di dalam halaman, bukan tombol jendela browser.
Layout responsif untuk split-screen (Snap Windows). Progres dan koneksi tidak boleh putus.
Batasan: Safari di iPhone umumnya tidak mendukung fullscreen untuk elemen halaman;
sediakan cadangan berupa mode maximize. Perlu diuji di perangkat asli.

## 5. Pembukaan: shuffle dan deal (Stage 3 visual, 5 server + sinkron, 6 suara)

**Wajib, tidak boleh disederhanakan menjadi kartu langsung muncul di tangan.**

1. Semua pemain masuk arena.
2. Kartu muncul dari tengah meja, terbang dan berputar.
3. Seluruh kartu berkumpul menjadi satu deck.
4. Deck dikocok dengan animasi 3D, terlihat seperti kartu fisik.
5. Kartu dibagikan **satu per satu** kepada setiap pemain secara bergiliran.
6. Tiap kartu bergerak 3D dengan rotasi dan efek suara menuju posisi pemain.
7. Kartu tersusun rapi di tangan.
8. Permainan dimulai.

Urutan dan hasil bagi ditentukan server; animasi hanya menampilkannya dan sinkron untuk semua.
Pemain melihat kartu miliknya setelah pembagian selesai.
Usulan (belum disetujui): total sekitar 5 detik; pemain yang reconnect di tengah permainan tidak mengulanginya.
Kondisi sekarang: prototipe hanya punya animasi bagi yang singkat, tanpa deck terkumpul dan tanpa kocokan.

## 6. Timer giliran (Stage 4 aturan, 5 server)
Hanya untuk pemain yang mendapat giliran, terlihat oleh semua, peringatan saat hampir habis.
Waktu dari server. Belum ditentukan: durasi dan tindakan otomatis saat habis (Stage 4).

## 7. Audio (Stage 6)
Shuffle, terbang/bagi, pilih, main, satu kartu tersisa, countdown, menang, kalah, transisi dan UI.
Playful Japanese arcade; volume dan mute; tidak terulang akibat rerender.
Kondisi sekarang: pengelola audio, radio, dan sebagian SFX sudah ada.
Belum: shuffle, kartu dibagi satu per satu yang sinkron dengan animasi, FLIPPY!, countdown.

## Pengerjaan Stage 3 (2026-12-04, menunggu review)

Butir 1, 2, 3, 4, 5 dibuat versi tampilan dan dicoba lewat prototipe lawan komputer; audio terkait (shuffle, bagi,
FLIPPY!, kembang api) ikut ditambahkan. Pembukaan sekitar 6 detik (usulan 5 detik, belum disetujui).
Belum: sinkron antar pemain dan hasil bagi dari server (Stage 5), timer (Stage 4-5), uji di HP asli.
