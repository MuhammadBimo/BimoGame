import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { loadNickname, normalizeCode, rpc, saveNickname } from '@/lib/rooms'

const inputClass = 'mt-1 min-h-12 w-full rounded-2xl border-[3px] border-plum-800 bg-cream-50 px-4 font-extrabold'

// mode 'create' atau 'join'. fixedCode dipakai saat datang dari tautan room.
export function NameForm({ mode, fixedCode, onDone }) {
  const [nickname, setNickname] = useState(loadNickname)
  const [code, setCode] = useState(fixedCode ?? '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      saveNickname(nickname)
      const result =
        mode === 'create'
          ? await rpc('create_room', { p_nickname: nickname })
          : await rpc('join_room', { p_code: code, p_nickname: nickname })
      onDone(result)
    } catch (failure) {
      setError(failure.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="flex w-full max-w-sm flex-col gap-3 text-left">
      <label className="text-sm font-extrabold">
        Nama panggilan
        <input required maxLength={20} autoComplete="nickname" value={nickname} onChange={(e) => setNickname(e.target.value)} className={inputClass} />
      </label>
      {mode === 'join' && !fixedCode && (
        <label className="text-sm font-extrabold">
          Kode room
          <input required minLength={6} autoCapitalize="characters" value={code} onChange={(e) => setCode(normalizeCode(e.target.value))} className={`${inputClass} tracking-[0.35em]`} />
        </label>
      )}
      <Button type="submit" disabled={busy} variant={mode === 'create' ? 'sakura' : 'peri'}>
        {busy ? 'Sebentar…' : mode === 'create' ? 'Buat room' : 'Gabung'}
      </Button>
      {error && <p role="alert" className="rounded-2xl bg-sakura-100 p-3 text-sm font-extrabold">{error}</p>}
    </form>
  )
}
