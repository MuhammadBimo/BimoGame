import { Link } from 'react-router'
import { Mascot } from '@/components/Mascot'
import { Button } from '@/components/ui/Button'

export default function NotFoundPage() {
  return (
    <div className="flex flex-col items-center gap-4 px-4 py-16 text-center">
      <Mascot className="w-40" />
      <h1 className="text-3xl">Halaman ini tidak ada</h1>
      <p>Periksa alamatnya, atau mulai lagi dari beranda.</p>
      <Button as={Link} to="/">Ke beranda</Button>
    </div>
  )
}
