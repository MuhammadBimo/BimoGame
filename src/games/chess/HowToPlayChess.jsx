// Panduan Chess untuk pemain. Gaya mengikuti halaman persiapan Chess (cs-*), tanpa elemen FlippyCards.
import { PieceSprite } from './PieceSprite'

const PIECES = [
  ['k', 'Raja', 'Satu kotak ke segala arah. Raja tidak boleh berdiri di kotak yang diserang.'],
  ['q', 'Ratu', 'Lurus atau diagonal, sejauh apa pun selama tidak terhalang.'],
  ['r', 'Benteng', 'Lurus mendatar atau tegak, sejauh apa pun.'],
  ['b', 'Gajah', 'Diagonal sejauh apa pun, selalu di warna kotak yang sama.'],
  ['n', 'Kuda', 'Bentuk huruf L (2 + 1 kotak). Satu-satunya bidak yang bisa melompati bidak lain.'],
  ['p', 'Pion', 'Maju 1 kotak (2 kotak di langkah pertama), memakan secara diagonal ke depan.'],
]

export function HowToPlayChess() {
  return (
    <div className="cs-howto-body">
      <section>
        <h3>Tujuan</h3>
        <p>Skakmat raja lawan: raja diserang dan tidak ada langkah apa pun yang bisa menyelamatkannya. Putih selalu jalan duluan.</p>
      </section>

      <section>
        <h3>Gerak bidak</h3>
        <ul className="cs-howto-pieces">
          {PIECES.map(([type, name, text]) => (
            <li key={type}>
              <PieceSprite color="w" type={type} className="cs-howto-piece" />
              <p><strong>{name}.</strong> {text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h3>Cara melangkah di papan</h3>
        <ul>
          <li>Ketuk bidakmu. Kotak tujuan yang sah muncul sebagai titik, dan bidak lawan yang bisa dimakan diberi lingkaran.</li>
          <li>Ketuk kotak tujuan untuk melangkah. Ketuk bidak yang sama lagi untuk membatalkan pilihan.</li>
          <li>Langkah yang tidak sah tidak bisa dipilih, jadi tidak perlu takut salah langkah.</li>
          <li>Setiap langkah berbunyi seperti bidak kayu yang diletakkan; memakan dan skak punya bunyi sendiri.</li>
        </ul>
      </section>

      <section>
        <h3>Langkah khusus</h3>
        <ul>
          <li><strong>Rokade</strong>: raja bergeser 2 kotak ke arah benteng, benteng melompat ke sisi lainnya. Hanya bila raja dan benteng belum pernah bergerak, jalurnya kosong, dan raja tidak sedang, melewati, atau mendarat di kotak yang diserang. Ketuk raja lalu kotak 2 langkah di sampingnya.</li>
          <li><strong>En passant</strong>: pion yang baru maju 2 kotak dan berhenti tepat di samping pionmu boleh dimakan seolah ia hanya maju 1 kotak, tapi hanya pada langkah berikutnya.</li>
          <li><strong>Promosi</strong>: pion yang sampai di baris terakhir berubah menjadi ratu, benteng, gajah, atau kuda. Pilihannya muncul di atas papan.</li>
        </ul>
      </section>

      <section>
        <h3>Skak dan akhir permainan</h3>
        <ul>
          <li><strong>Skak</strong>: rajamu diserang. Kotak raja menyala merah dan kamu wajib menyelamatkannya.</li>
          <li><strong>Skakmat</strong>: menang. <strong>Menyerah</strong>: lawan menang.</li>
          <li><strong>Remis (seri)</strong>: tidak ada langkah sah tapi raja tidak diskak (pat), posisi sama terulang 3 kali, 50 langkah tanpa memakan atau menggerakkan pion, bidak tersisa tidak cukup untuk skakmat, atau kedua pemain setuju remis.</li>
        </ul>
      </section>

      <section>
        <h3>Jam catur</h3>
        <ul>
          <li>Setiap pemain punya waktu sendiri yang hanya berjalan saat gilirannya. Waktu habis berarti kalah, kecuali lawan tidak punya bidak yang cukup untuk skakmat (hasilnya remis).</li>
          <li>Waktu bertanda <strong>+ detik</strong> menambah waktumu setiap selesai melangkah.</li>
          <li>Pilih <strong>Tanpa jam</strong> kalau mau santai.</li>
        </ul>
      </section>

      <section>
        <h3>Main online</h3>
        <ul>
          <li>Main online perlu akun: kamu dan temanmu harus <strong>masuk</strong> atau <strong>daftar</strong> dulu. Lawan komputer tetap bisa tanpa akun.</li>
          <li>Pilih <strong>Buat room</strong>, lalu kirim kode atau link undangan ke teman. Setelah teman masuk, host menekan <strong>Mulai permainan</strong>.</li>
          <li>Setiap langkah dan jam diperiksa di server, jadi tidak bisa dicurangi dari browser.</li>
          <li>Refresh atau koneksi putus? Buka lagi link room di browser yang sama; permainan masih tersimpan.</li>
          <li>Lawan keluar terlalu lama? Kamu bisa mengklaim kemenangan. Setelah selesai, host bisa memulai ronde baru dengan warna ditukar.</li>
        </ul>
      </section>

      <section>
        <h3>Tombol di papan</h3>
        <ul>
          <li><strong>Speaker</strong>: nyalakan atau matikan efek suara.</li>
          <li><strong>Kotak / kubus</strong>: ganti kamera dari atas atau normal.</li>
          <li><strong>Panah atas-bawah</strong>: putar papan.</li>
          <li><strong>Empat sudut</strong>: layar penuh. Di iPhone, papan menutupi layar browser (bilah Safari tetap terlihat).</li>
          <li><strong>Roda gigi</strong>: tema papan, kamera, grafis, dan musik.</li>
        </ul>
      </section>
    </div>
  )
}
