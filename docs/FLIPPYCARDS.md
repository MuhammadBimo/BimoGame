# FlippyCards

Platform: BimoGame. Game: FlippyCards, 2-10 pemain.
Game kartu multiplayer: mencocokkan warna, angka, dan simbol, dengan kartu aksi dan giliran.
Nama, logo, desain kartu, ilustrasi, animasi, dan suara harus original.

## Status aturan

**Belum disepakati.** Dibahas di Stage 4. Aturan prototipe lama tidak diwarisi.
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

| Stage | Isi |
|---|---|
| 2 | UI foundation: design system, landing, pilih game, create/join, lobby, layout arena |
| 3 | Sistem kartu dari design sheet, tangan, tumpukan, animasi |
| 4 | Sepakati aturan, lalu implementasi game logic di server |
| 5 | Multiplayer Supabase Realtime |
| 6 | Audio dan polish |
| 7 | Testing |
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

Catatan: SFX bisa dibuat sendiri lewat Web Audio API. Kerangka audio lama ada di `src/audio/`
(belum tersambung ke antarmuka, belum punya SFX dan penyimpanan pengaturan).
