import { CircleAlert, CircleCheck, CircleDashed, LoaderCircle, RotateCw } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { checkSupabase } from '@/lib/supabase/health'

const views = {
  checking: { label: 'Mengecek…', icon: LoaderCircle, tone: 'bg-peri-100', spin: true },
  ok: { label: 'Terhubung', icon: CircleCheck, tone: 'bg-matcha-100' },
  incomplete: { label: 'Terhubung, setup belum lengkap', icon: CircleDashed, tone: 'bg-cream-200' },
  unconfigured: { label: 'Belum dikonfigurasi', icon: CircleDashed, tone: 'bg-cream-200' },
  error: { label: 'Gagal terhubung', icon: CircleAlert, tone: 'bg-sakura-100' },
}

export function SupabaseStatus() {
  const [result, setResult] = useState({ state: 'checking' })

  const runCheck = useCallback(() => checkSupabase().then(setResult), [])

  useEffect(() => {
    runCheck()
  }, [runCheck])

  const retry = () => {
    setResult({ state: 'checking' })
    runCheck()
  }

  const view = views[result.state]
  const Icon = view.icon

  return (
    <section aria-labelledby="status-title" className={`w-full max-w-md rounded-2xl border-2 border-dashed border-plum-500 p-4 ${view.tone}`}>
      <div className="flex items-center justify-between gap-3">
        <h2 id="status-title" className="text-sm">Status Koneksi Supabase</h2>
        <button
          type="button"
          onClick={retry}
          disabled={result.state === 'checking'}
          className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 text-sm font-extrabold hover:bg-white/60 disabled:cursor-wait disabled:opacity-50"
        >
          <RotateCw aria-hidden="true" className="size-4" />
          Tes ulang
        </button>
      </div>

      <div role="status" className="mt-2 flex items-start gap-3">
        <Icon aria-hidden="true" className={`mt-0.5 size-6 shrink-0 ${view.spin ? 'animate-spin' : ''}`} />
        <div className="min-w-0 text-sm">
          <p className="font-extrabold">
            {view.label}
            {result.latencyMs != null && <span className="font-semibold text-plum-500"> · {result.latencyMs} ms</span>}
          </p>
          {result.detail && <p className="break-words">{result.detail}</p>}
        </div>
      </div>
    </section>
  )
}
