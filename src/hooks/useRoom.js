import { useCallback, useEffect, useRef, useState } from 'react'
import { rpc } from '@/lib/rooms'
import { supabase } from '@/lib/supabase/client'

const POLL_LIVE_MS = 10_000 // sekaligus heartbeat
const POLL_FALLBACK_MS = 3_000 // bila Realtime tidak tersambung

/**
 * Keadaan room dari server. Realtime hanya memberi sinyal "ada perubahan";
 * datanya selalu diambil lewat get_room, yang menyaring kartu per pemain.
 */
export function useRoom(code) {
  const [snapshot, setSnapshot] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [busy, setBusy] = useState(false)
  const [live, setLive] = useState(false)
  const latest = useRef(0)

  const refresh = useCallback(async () => {
    const request = ++latest.current
    try {
      const data = await rpc('get_room', { p_code: code })
      if (request !== latest.current) return // jawaban lama, abaikan
      setSnapshot({ ...data, receivedAt: Date.now() }) // untuk menyelaraskan timer server
      setLoadError('')
    } catch (error) {
      if (request === latest.current) setLoadError(error.message)
    }
  }, [code])

  useEffect(() => {
    queueMicrotask(refresh) // muat pertama
    const onWake = () => document.visibilityState === 'visible' && refresh()
    document.addEventListener('visibilitychange', onWake)
    window.addEventListener('online', onWake)
    return () => {
      document.removeEventListener('visibilitychange', onWake)
      window.removeEventListener('online', onWake)
    }
  }, [refresh])

  useEffect(() => {
    const timer = setInterval(refresh, live ? POLL_LIVE_MS : POLL_FALLBACK_MS)
    return () => clearInterval(timer)
  }, [refresh, live])

  const roomId = snapshot?.room?.id
  useEffect(() => {
    if (!supabase || !roomId) return
    const channel = supabase
      .channel(`room:${roomId}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'rooms', filter: `id=eq.${roomId}` }, refresh)
      .subscribe((status) => {
        setLive(status === 'SUBSCRIBED')
        if (status === 'SUBSCRIBED') refresh()
      })
    return () => {
      supabase.removeChannel(channel)
    }
  }, [roomId, refresh])

  const run = useCallback(
    async (name, args = {}) => {
      setBusy(true)
      setActionError('')
      try {
        await rpc(name, { p_code: code, ...args })
        return true
      } catch (error) {
        setActionError(error.message)
        return false
      } finally {
        await refresh()
        setBusy(false)
      }
    },
    [code, refresh],
  )

  return { snapshot, loadError, actionError, busy, run, refresh }
}
