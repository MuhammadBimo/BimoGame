# VOIDBOUND

Survivor / bullet heaven 2.5D single-player bertema dark fantasy, game ke-4 di BimoGame.
Karakter pertama: **Nyx — The Void Witch** (jelly ungu gelap, melayang, identitas visual sendiri; bukan jelly FlippyCards).
Arena pertama: **The Abyssal Shrine**.

## Keputusan yang sudah disetujui

| Topik | Keputusan |
|---|---|
| Rendering | three.js (sudah terpasang): kamera **ortografis** miring 52°, karakter **model 3D prosedural** (tahap 5), objek berulang lewat InstancedMesh, tanpa bloom, bayangan real-time, atau post-processing |
| Rute | `/voidbound`, layar penuh di luar AppShell, satu rute dengan mesin layar internal |
| Aset | Kombinasi grafis prosedural (dibuat kode) dan aset visual orisinal |
| Bahasa | Menu & HUD bahasa Inggris; tutorial & penjelasan bahasa Indonesia |
| HP | Gameplay landscape; menu & pemilihan juga mendukung portrait |
| Server | Tidak ada. Tanpa akun, tanpa Supabase. Simpan lokal saja |
| File bersama | Boleh ditambah (registry, rute, navigasi, beranda, playlist) tanpa merombak game lain |

## Struktur

```
src/pages/VoidboundPage.jsx      kunci scroll + judul tab, memuat VoidboundApp (lazy)
src/games/voidbound/
  index.js                       entri registry (status 'development', mode 'solo')
  VoidboundApp.jsx               mesin layar: menu → karakter → arena → persiapan → game (Esc = kembali)
  screens.js                     daftar menu & layar
  ui/MainMenu, MenuScene, ShrineArt              menu: kuil SVG
  ui/Nyx3D.jsx, NyxLive.jsx      Nyx 3D interaktif di menu & pilih karakter (NyxLive = cadangan 2D tanpa WebGL)
  ui/Characters, Arenas, Prepare, Records, Credits, ScreenFrame
  ui/Tutorial.jsx                8 modul + PLAY ALL; progres tersimpan
  ui/Settings.jsx                Audio, Graphics, Controls, Gameplay, Display, Data (juga di menu pause)
  ui/GameScreen.jsx              layar main (lazy): intro, pause, hasil, PLAY AGAIN
  ui/PauseMenu.jsx               RESUME / RESTART / SETTINGS / MAIN MENU + hitung mundur 3-2-1-GO
  ui/Hud.jsx                     HUD: HP, EXP, 6 slot, synergy, status, minimap, skill, boss
  ui/ChoiceOverlay.jsx           level-up, Boss Chest, konfirmasi Cursed Chest, ganti equipment
  ui/ItemIcon.jsx, GameOver.jsx, TouchControls.jsx, useFullscreen.js, keyLabel.js, format.js
  tutorial/modules.js, draw.js   skenario tutorial (memakai stepRun asli) + gambar 2D
  audio/                         engine (pemutar), sfx, music, synth (semua dibuat dari kode), director, mix
  save/storage.js                simpan lokal berversi (settings, runs, stats, tutorial)
  save/useSettings.js            hook React setelan + tingkat grafis yang dipakai
  engine/                        TANPA React
    Game.js                      merangkai sim + input + loop + renderer; callback ke UI dibatasi
    loop.js                      fixed timestep 60 Hz + rAF, interpolasi, pause
    input.js                     keyboard (WASD/panah, Space, Q) + joystick + tombol layar; reset saat pause/pilihan
    quality.js                   preset Low/Medium/High
    rng.js                       acak berseed (tata letak arena selalu sama)
  sim/                           logika murni, tanpa three.js (bisa diuji di Node)
    arena.js                     zona, tinggi tanah, tata letak prop, tabrakan lingkaran/kotak
    player.js                    gerak berakselerasi, dash + cooldown + i-frame
    run.js                       satu run: state (intro/play/choice/chest-opening/dying/over), urutan langkah, hasil
    items.js                     12 equipment, 4 rarity, 3 synergy, 6 slot
    chests.js                    Common / Rare / Cursed / Boss Chest + 5 item sementara
    events.js                    antrean event (kena, mati, skill, boss...) untuk renderer, UI, dan audio nanti
    grid.js                      grid spasial (Int32Array) untuk tabrakan & pencarian musuh terdekat
    combat.js                    damage, crit, i-frame Nyx, kill, kristal EXP, energi Black Hole
    enemies.js                   tipe monster + perilaku (chaser, flanker, ranged; registry BEHAVIORS), peluru
    director.js                  spawn dari segala arah, skala waktu, elite, jadwal boss
    skills.js                    Void Orb, Gravity Collapse, Black Hole, Event Horizon
    upgrades.js                  upgrade level-up, evolusi (syarat skill/item), hadiah Boss Chest
    boss.js                      Abyssal Warden: 3 fase, 5 serangan bertelegraf, hazard, hadiah
  render/                        three.js
    view.js                      renderer, scene, cahaya, pemanasan shader, dispose
    camera.js                    kamera ortografis, smooth follow + look-ahead, dibatasi tepi pulau
    world.js                     lantai, tebing, prop instanced, danau (shader), rune, kabut
    models/                      kit (pembentuk mesh), material (shader), nyxModel, monsters, warden
    nyx.js                       Nyx 3D: hadap arah gerak, animasi, afterimage, cincin dash, percikan
    nyxStage.js                  panggung Nyx untuk menu & pilih karakter
    living.js                    arena hidup & berlapis 2,5D (hiasan, tanpa tabrakan)
    points.js                    partikel GPU (debu, cahaya, orbit) + kolam percikan
    textures.js                  semua tekstur prosedural (kanvas)
    nyxArt.js                    gambar Nyx 2D (tutorial dan cadangan menu)
    intro.js, numbers.js         portal cinematic pembuka; angka damage (satu draw call)
    sprites.js                   gambar kanvas peti dan drop
    actors.js                    monster (InstancedMesh per tipe), boss, peti, bayangan
    fx.js                        orb, peluru, kristal, telegraf bahaya, Gravity Collapse, Black Hole, percikan
  voidbound.css, voidbound-screens.css           semua gaya di bawah .vb-world / html.vb-lock
```

## Mesin (tahap 2)

- **Pemisahan**: `sim/` = data & aturan, `render/` = gambar, `engine/input` = masukan, React = layar & overlay.
  React tidak pernah setState per frame: FPS/posisi ditulis langsung ke DOM lewat ref, cooldown dash lewat CSS var.
- **Waktu**: logika 60 langkah/detik tetap (dt maks 0,25 s, maks 5 langkah per frame), render tiap rAF dengan interpolasi.
  `setPaused(true)` menghentikan logika & waktu animasi; render tetap jalan (untuk menu pause nanti).
- **Arah**: kamera tidak berputar (yaw 0) → W selalu ke atas layar, D ke kanan.
- **Gerak**: kecepatan 7,2/detik, akselerasi & deselerasi eksponensial (jarak luncur setelah lepas ≈ 0,6), diagonal tidak lebih cepat.
  Dash 24/detik selama 0,17 s, cooldown 1,1 s, kebal 0,24 s (dipakai tahap 3).
- **Kinerja**: tanpa alokasi per frame; partikel bergerak di shader; InstancedMesh dikelompokkan per area
  (frustum culling tetap jalan); semua shader dipanaskan dengan satu render tersembunyi saat mulai.
- **Grafis**: Low (resolusi 0,75×, 120 debu, tanpa kabut lapis & cahaya Nyx), Medium (≤1,25×, 320 debu),
  High (≤2×, antialias, 650 debu). Ganti grafis di tengah run = renderer dibangun ulang, run tetap.
- **Dispose**: loop berhenti, listener dilepas, semua geometri/material/tekstur dibuang, konteks WebGL dilepas.

## Pertarungan (tahap 3)

- **Monster**: Voidling (pengejar), Shadow Crawler (cepat, mengapit), Abyss Shooter (jarak jauh, ancang-ancang 0,75 s,
  menjaga jarak). Elite tiap 70 s (HP ×6, lebih besar, EXP ×8). Perilaku baru (bomber, support) cukup ditambah ke `BEHAVIORS`.
- **Director**: jumlah, HP, dan damage naik bertahap; Crawler mulai 40 s, Shooter 75 s; spawn di cincin 17–21 dari Nyx,
  ≥12 dari Nyx, hanya di tanah terbuka. Selama boss jumlah monster ×0,35.
- **Nyx**: HP 100, kebal 0,7 s setelah terkena, kebal saat dash & Black Hole.
- **Void Orb** (otomatis ke musuh terdekat, LV 1–5), **Gravity Collapse** (otomatis di kerumunan terpadat, menarik lalu meledak,
  LV 1–5), **Black Hole** (Q / tombol ULT, diisi dari kill & damage ke boss, LV 1–3).
- **Evolusi**: Void Orb LV 5 + Gravity Collapse LV 3 → **Event Horizon** (orb menembus 2 musuh, tiap kena meledak kecil & menarik).
  Syarat bisa memakai item (disiapkan untuk tahap 6).
- **Abyssal Warden**: pertama di 3:00, lalu tiap 4 menit (+30% kekuatan tiap kali). Fase I: Ground Slam, Projectile Barrage;
  II (+Area Explosion, Summon); III (+Energy Beam). Semua serangan punya area bahaya terlihat ≥0,9 s sebelum kena.
  Kalah → kristal EXP besar, Black Hole +40, Boss Chest (3 hadiah, pilih satu).
- **Game Over** hanya saat HP 0 → animasi Nyx → hasil run (disimpan lokal) → PLAY AGAIN / MAIN MENU.
- **Pause**: Esc/P/tombol II, otomatis saat tab disembunyikan. Level-up & peti juga menghentikan simulasi.
- **Alat uji**: `/voidbound?vbdebug` membuka `window.__vb` (spawn, boss, exp, charge, god, ...). Hanya di mode dev, atau
  build yang sengaja diberi `VITE_VB_DEBUG=1`; **mati di produksi**.

## Equipment, peti, dan alur penuh (tahap 4)

- **Equipment** hanya milik satu run, maks. 6. Slot kosong → langsung terpasang; versi lebih tinggi dari item yang
  dimiliki → naik rarity di slot itu; slot penuh → pemain memilih yang diganti atau meninggalkan yang baru.
  Efek tidak pernah mengubah stat permanen: `recompute(run)` menyusun ulang `run.gear` dari slot + synergy.
- **Synergy**: Void (Black Prism + Void Catalyst), Phantom (Phantom Boots + Phantom Veil), Gravity (Gravity Heart +
  Abyssal Crown). Menambah synergy = satu entri di `SYNERGIES`.
- **Peti**: Common (25 s, lalu tiap 45 s), Rare (80/100), Cursed (120/130; risiko dijelaskan dulu: 40 s monster lebih
  cepat & agresif + 10 monster), Boss. Tampil di minimap setelah berjarak ≤18.
- **Item sementara**: Health, EXP, Damage Boost (12 s), Speed Boost (10 s), Ultimate Orb. Boost tidak menumpuk.
- **Intro** 6 s (portal, Nyx turun, cincin energi); dunia diam; Esc/Enter/Space/SKIP melewati.
- **Setelan** disimpan di perangkat; grafis, partikel, bayangan, tombol, dan HUD berlaku langsung.

## Karakter 3D, arena hidup, dan audio (tahap 5)

- **Model** dibangun dari kode (tanpa berkas aset): Nyx 7,7–23 ribu segitiga, monster 1,1–5,9 ribu, Warden dengan rig
  bagian per bagian. Shader sendiri (cahaya tepi, retakan bercahaya, garis tepi, larut saat mati). Animasi hanya
  tampilan: hitbox dan posisi simulasi tidak berubah.
- **Arah hadap**: Nyx menghadap arah gerak penuh 360° (ke atas = membelakangi kamera), lalu menoleh ke kamera setelah
  diam 4 detik. Di menu: geser untuk memutar, ketuk untuk menyapa, tombol jurus memperagakan.
- **Arena** (`render/living.js`): kristal jiwa yang pecah saat di-dash/ledakan lalu tumbuh lagi, ukiran lantai menyala
  mengikuti jejak, lentera melayang, riak danau, bekas ledakan, kunang-kunang yang menghindar, bayangan jatuh dan
  batu di kedalaman luar tepi. Semua hiasan.
- **Audio**: 53 efek + 4 lagu (menu, gameplay, boss, game over) disintesis saat berjalan. Konteks audio baru dibuat
  setelah interaksi; maks. 22 suara; pause meredam musik; tab tersembunyi menangguhkan. BimoGame Radio dijeda lewat API
  publiknya selama di VOIDBOUND dan dikembalikan saat keluar (audio manager global tidak diubah).
- **Grafis**: Low / Medium / High juga membedakan detail model, garis tepi, jumlah afterimage, dan jumlah hiasan arena.

## Simpan lokal

Kunci `bimogame:voidbound:settings | runs | stats | tutorial`, isi `{ v: 1, value }`.
Data rusak, versi asing, penyimpanan penuh, atau localStorage diblokir tidak pernah membuat game error (jatuh ke nilai bawaan).
Grafis `auto` mengikuti setelan grafis BimoGame: full → high, lite → medium, reduced/off → low.

## Roadmap

| Tahap | Isi | Status |
|---|---|---|
| 1. Fondasi | Rute, registry, mesin layar, simpan lokal | Selesai |
| 2. Mesin + dunia | Loop fixed-step, input WASD/joystick, kamera, arena, Nyx bergerak, dash, uji beban 60 FPS | Selesai |
| 3. Combat, skill, evolusi & boss | Monster, director, Void Orb, EXP, level-up, HP, Gravity Collapse, Black Hole, Event Horizon, Abyssal Warden, Boss Chest, game over, HUD sementara | Selesai |
| 4. Equipment, progresi & alur penuh | Equipment, synergy, peti, item sementara, menu, pilih karakter/arena, intro, pause, tutorial, settings, catatan run | Selesai |
| 5. Visual, audio, optimasi & polish | Karakter 3D, arena hidup, musik & SFX orisinal, efek, perbaikan bug, benchmark | **Selesai, menunggu review** |
| 6. Rilis | Uji di HP asli, README, status registry | Belum |

## Catatan

- Sudah ada di beranda (pintu "Akses awal") dan navigasi atas/bawah. Status registry tetap `development`.
- Benchmark (Edge, 1366×768, Radeon iGPU): Low/Medium/High 59–60 FPS di arena kosong, ratusan musuh, banyak proyektil,
  boss, dan Gravity + Black Hole. Belum diuji di HP asli.
- Pertama masuk arena masih ada jeda ±1,7–2,6 s (membangun dunia & kompilasi shader) di balik layar "Membuka kuil…".
- Membuka menu pertama kali bisa menyendat saat browser membuat konteks WebGL; klik pertama ±0,4 s (membuka perangkat
  audio). Uji panjang 12 menit mencatat dua frame ±0,3 s yang penyebabnya belum diketahui.
- Suara belum dinilai telinga manusia; yang diuji hanya pemicuan dan volumenya.
- Nyx di tutorial masih gambar 2D (sudah disamakan: tanduk + tiara).
- Keseimbangan angka equipment dan peti baru diuji otomatis, belum diuji oleh pemain.
- Uji (di luar repo): D:/_bimo_tmp/vb (sim-test, sim-test4, storage-test, tutorial-test) dan
  D:/_bimo_tmp/e2e (vb-stage3, vb4-flow, vb4-run, vb4-menu, vb5-*).
