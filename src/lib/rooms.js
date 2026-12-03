import { supabase } from './supabase/client'
import { supabaseConfig } from './supabase/config'
import { ensureSession } from './supabase/session'

// Semua aksi room dan permainan adalah RPC; aturan diperiksa di server.
export async function rpc(name, args) {
  if (!supabase) throw new Error(supabaseConfig.error)
  await ensureSession()

  const { data, error } = await supabase.rpc(name, args)
  if (error) {
    if (error.code === 'PGRST202') throw new Error('Fungsi server belum ada. Jalankan migrasi SQL di Supabase.')
    if (error.code === 'P0001') throw new Error(error.message)
    throw new Error(`Server bermasalah: ${error.message}`)
  }
  return data
}

export const normalizeCode = (value) => value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6)

const NICKNAME_KEY = 'bimogame:nickname'
export const loadNickname = () => localStorage.getItem(NICKNAME_KEY) ?? ''
export const saveNickname = (name) => localStorage.setItem(NICKNAME_KEY, name.trim())
