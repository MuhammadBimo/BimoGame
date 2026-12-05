import { useState } from 'react'
import { Avatar } from '@/components/art/Avatar'
import { Button } from '@/components/ui/Button'
import { NeedAccount } from '@/components/NeedAccount'
import { loadNickname, normalizeCode, rpc, saveNickname } from '@/lib/rooms'
import { useAccount } from '@/lib/supabase/account'

// mode 'create' atau 'join'. fixedCode: datang dari tautan room (kode tidak perlu diisi).
export function NameForm({ mode, fixedCode, initialCode = '', onDone }) {
  const [nickname, setNickname] = useState(loadNickname)
  const [code, setCode] = useState(fixedCode ?? initialCode)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const account = useAccount()
  if (account.ready && !account.member) return <div className="w-full max-w-sm"><NeedAccount /></div>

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
    <form onSubmit={submit} className="flex w-full max-w-sm flex-col gap-4 text-left">
      <div className="flex items-end gap-3">
        <Avatar name={nickname.trim()} className="size-16" />
        <label className="flex-1 font-extrabold">
          Nama panggilan
          <input required maxLength={20} autoComplete="nickname" value={nickname} onChange={(e) => setNickname(e.target.value)} className="field mt-1" />
        </label>
      </div>
      {mode === 'join' && !fixedCode && (
        <label className="font-extrabold">
          Kode room (6 karakter)
          <input required minLength={6} autoCapitalize="characters" autoComplete="off" spellCheck={false} value={code} onChange={(e) => setCode(normalizeCode(e.target.value))} className="field mt-1 text-center font-heading !text-2xl tracking-[0.4em]" />
        </label>
      )}
      <Button type="submit" size="lg" disabled={busy} variant={mode === 'create' ? 'sakura' : 'peri'}>
        {busy ? 'Menghubungkan…' : mode === 'create' ? 'Buat room' : 'Gabung room'}
      </Button>
      {error && <p role="alert" className="rounded-2xl bg-sakura-100 p-3 font-extrabold">{error}</p>}
    </form>
  )
}
