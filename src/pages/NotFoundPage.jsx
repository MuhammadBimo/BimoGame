import { Link } from 'react-router'

export default function NotFoundPage() {
  return (
    <main className="grid min-h-dvh place-content-center gap-4 p-6 text-center">
      <h1 className="text-3xl">Halaman tidak ditemukan</h1>
      <Link to="/" className="font-extrabold underline">Kembali ke beranda</Link>
    </main>
  )
}
