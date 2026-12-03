import { Link, useNavigate, useSearchParams } from 'react-router'
import { Skyline } from '@/components/art/Skyline'
import { NameForm } from '@/components/NameForm'
import { normalizeCode } from '@/lib/rooms'

const copy = {
  create: { title: 'Buat room', text: 'Kamu menjadi host room FlippyCards.', other: ['/join', 'Sudah punya kode? Gabung room'] },
  join: { title: 'Gabung room', text: 'Masukkan kode yang dikirim temanmu.', other: ['/create', 'Belum ada room? Buat room sendiri'] },
}

export default function EntryPage({ mode }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { title, text, other } = copy[mode]
  return (
    <div className="sky flex min-h-full flex-col">
      <div className="mx-auto flex w-full max-w-md flex-col items-center gap-5 px-4 py-10 text-center">
        <h1 className="text-3xl sm:text-4xl">{title}</h1>
        <p>{text}</p>
        <div className="flex w-full justify-center rounded-jelly border-[3px] border-plum-800 bg-cream-100 p-5 shadow-lip">
          <NameForm key={mode} mode={mode} initialCode={normalizeCode(params.get('code') ?? '')} onDone={(code) => navigate(`/room/${code}`)} />
        </div>
        <Link to={other[0]} className="inline-flex min-h-11 items-center px-3 font-extrabold underline">{other[1]}</Link>
      </div>
      <Skyline className="mt-auto h-28" />
    </div>
  )
}
