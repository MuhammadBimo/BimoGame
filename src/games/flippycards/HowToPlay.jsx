// Panduan untuk pemain. Harus sama dengan engine.js; ubah keduanya bersamaan.
import { Card } from './Card'

function Section({ title, children }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-lg">{title}</h3>
      {children}
    </section>
  )
}

const List = ({ children }) => <ul className="list-disc space-y-1 pl-5">{children}</ul>

function Special({ code, name, children }) {
  return (
    <li className="flex items-start gap-3">
      {/* kartu tidak boleh menyusut walau teksnya panjang (Jelly Swap sempat gepeng) */}
      <span className="shrink-0"><Card code={code} width={48} /></span>
      <p className="min-w-0"><strong>{name}.</strong> {children}</p>
    </li>
  )
}

export function HowToPlay() {
  return (
    <div className="flex flex-col gap-6 text-left leading-relaxed">
      <p className="rounded-2xl bg-cream-200 px-4 py-2 text-sm font-extrabold">
        Aturan ini berlaku di lawan komputer maupun main online.
      </p>

      <Section title="Tujuan">
        <p>Jadi orang pertama yang menghabiskan semua kartu di tangan.</p>
      </Section>

      <Section title="Persiapan">
        <List>
          <li>2 sampai 10 pemain. Setiap orang mendapat 7 kartu.</li>
          <li>Kartu dikocok, dibagikan satu per satu, lalu satu kartu angka dibuka di meja.</li>
          <li>Giliran pertama bergeser ke pemain berikutnya tiap ronde baru.</li>
        </List>
      </Section>

      <Section title="Saat giliranmu">
        <p>Buang kartu yang cocok dengan kartu teratas. Cocok artinya salah satu ini:</p>
        <List>
          <li><strong>Warnanya sama</strong> dengan warna yang sedang berlaku (lihat label di pojok kiri atas).</li>
          <li><strong>Angka atau simbolnya sama</strong>.</li>
          <li><strong>Kartu spesial ungu</strong>, boleh kapan saja.</li>
        </List>
        <p>Kartu yang bisa dimainkan akan <strong>menyala</strong>. Cukup klik untuk melemparnya.</p>
        <div className="flex flex-wrap items-center gap-3">
          <Card code="r:7:1" width={56} />
          <p className="max-w-xs text-sm">Contoh: di meja Merah 7. Kamu boleh membuang kartu merah apa pun, angka 7 warna apa pun, atau kartu spesial.</p>
        </div>
      </Section>

      <Section title="Kalau tidak punya kartu yang cocok">
        <List>
          <li>Klik tumpukan <strong>Ambil</strong> untuk mengambil satu kartu. Boleh juga walau sebenarnya punya kartu cocok.</li>
          <li>Kalau kartu yang diambil cocok, boleh langsung dibuang, atau tekan <strong>Lewat</strong>. Kartu lain tidak boleh dimainkan.</li>
          <li>Kalau tidak cocok, giliran otomatis pindah.</li>
          <li>Tumpukan habis? Kartu buangan (kecuali yang teratas) dikocok lagi.</li>
        </List>
      </Section>

      <Section title="Waktu giliran">
        <List>
          <li>Tiap giliran dibatasi waktu: 15, 30, 45, atau 60 detik (host yang memilih; bawaan 30).</li>
          <li>Peringatan muncul di 10 detik dan 5 detik terakhir.</li>
          <li>Waktu habis? Kamu otomatis mengambil 1 kartu (kalau belum mengambil) dan giliran pindah.</li>
        </List>
      </Section>

      <Section title="Main online">
        <List>
          <li>Main online perlu akun: semua pemain harus masuk atau daftar dulu. Lawan komputer tetap bisa tanpa akun.</li>
          <li>Buat room, kirim kode atau tautannya, tunggu semua menekan Siap, lalu host menekan Mulai.</li>
          <li>Refresh atau koneksi putus: buka lagi tautan room di browser yang sama, kartumu masih ada.</li>
          <li>Jelly Swap di main online hanya ada 2 di tumpukan.</li>
        </List>
      </Section>

      <Section title="Kartu aksi dan spesial">
        <ul className="flex flex-col gap-3">
          <Special code="b:skip:1" name="Skip">Pemain berikutnya dilewati.</Special>
          <Special code="g:reverse:1" name="Reverse">Arah giliran berbalik. Kalau hanya berdua, kamu main lagi.</Special>
          <Special code="y:draw2:1" name="Draw Two">Pemain berikutnya mengambil 2 kartu dan dilewati. Tidak bisa ditumpuk.</Special>
          <Special code="x:shift:1" name="Color Shift">Pilih warna berikutnya. Tidak ada hukuman.</Special>
          <Special code="x:burst:1" name="Color Burst">
            Pilih warna, lalu lawan yang kartunya <strong>paling sedikit</strong> mengambil 2. Kalau seri, semuanya kena. Giliran tetap pindah biasa.
          </Special>
          <Special code="x:swap:1" name="Jelly Swap">
            Pilih satu lawan, lalu <strong>tukar seluruh kartu</strong> kalian. Setelah itu kalian berdua mengambil 1 kartu.
            Bisa dimainkan kapan saja pada giliranmu, dan warna yang berlaku tidak berubah. Kalau Jelly Swap adalah kartu terakhirmu, kamu langsung menang tanpa menukar.
          </Special>
        </ul>
      </Section>

      <Section title="Combo">
        <p>Punya beberapa kartu dengan <strong>angka yang sama</strong>? Boleh dilempar sekaligus, warna apa pun.</p>
        <div className="flex items-center">
          {['b:7:1', 'g:7:1', 'r:7:1'].map((code) => <span key={code} className="-ml-3 first:ml-0"><Card code={code} width={52} /></span>)}
        </div>
        <List>
          <li>Klik salah satu yang menyala, lalu pilih <strong>Lempar … kartu</strong> atau <strong>Satu saja</strong>.</li>
          <li>Kartu yang kamu klik berada paling atas, jadi warnanya yang berlaku.</li>
          <li>Hanya untuk kartu angka, dan tidak berlaku untuk kartu yang baru diambil.</li>
        </List>
      </Section>

      <Section title="FLIP! saat tinggal satu kartu">
        <List>
          <li>Tombol <strong>FLIP!</strong> muncul saat kartumu akan atau sudah tinggal satu. Tekan segera.</li>
          <li>Lupa menekan? Lawan bisa menangkapmu, dan kamu mengambil 2 kartu.</li>
          <li>Lawan lupa? Tekan <strong>Tangkap!</strong> di bawah namanya sebelum kartunya bertambah.</li>
          <li>Tulisan besar <strong>FLIPPY!</strong> hanya pengumuman bahwa seseorang tinggal satu kartu. Kamu tetap harus menekan FLIP!.</li>
        </List>
      </Section>

      <Section title="Menang dan peringkat">
        <List>
          <li>Kartumu habis, kamu menang. Kalau kartu terakhirmu kartu aksi, kamu tetap langsung menang.</li>
          <li>Peringkat diurutkan dari kartu tersisa paling sedikit. Jumlah sama berarti peringkat sama.</li>
          <li>Belum ada sistem skor antar ronde.</li>
        </List>
      </Section>

      <Section title="Tombol di arena">
        <List>
          <li><strong>Piala</strong>: buka atau tutup peringkat.</li>
          <li><strong>Speaker</strong>: bisukan semua suara.</li>
          <li><strong>Garis (—)</strong>: sembunyikan permainan; komputer berhenti dulu.</li>
          <li><strong>Panah miring</strong>: perbesar area game. <strong>Empat sudut</strong>: layar penuh.</li>
          <li><strong>Silang</strong>: tutup permainan, dengan konfirmasi.</li>
        </List>
      </Section>
    </div>
  )
}
