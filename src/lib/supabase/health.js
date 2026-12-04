import { supabase } from './client'
import { supabaseConfig } from './config'

const TIMEOUT_MS = 8000

/**
 * Tes koneksi sungguhan ke project Supabase:
 * 1. endpoint Auth: URL terjangkau, key diterima, login anonim aktif
 * 2. tabel rooms (migrasi 1) dan fungsi get_room (migrasi 2) sudah ada
 *
 * state: 'unconfigured' | 'error' | 'incomplete' | 'ok'
 */
export async function checkSupabase() {
  if (!supabase) {
    return { state: 'unconfigured', detail: supabaseConfig.error }
  }

  const startedAt = performance.now()

  try {
    const response = await fetch(`${supabaseConfig.url}/auth/v1/settings`, {
      headers: { apikey: supabaseConfig.publishableKey },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })

    if (response.status === 401 || response.status === 403) {
      return { state: 'error', detail: 'Project terjangkau, tetapi key ditolak. Periksa Publishable key.' }
    }
    if (!response.ok) {
      return { state: 'error', detail: `Supabase menjawab HTTP ${response.status}.` }
    }

    const latencyMs = Math.round(performance.now() - startedAt)
    const settings = await response.json()
    const incomplete = (detail) => ({ state: 'incomplete', latencyMs, detail })

    // Tanpa login, "permission denied" (42501) memang diharapkan: objeknya ada dan terkunci.
    const exists = (error) => !error || error.code === '42501'

    const table = await supabase.from('rooms').select('id').limit(1).abortSignal(AbortSignal.timeout(TIMEOUT_MS))
    if (table.error?.code === 'PGRST205' || table.error?.code === '42P01') {
      return incomplete('Tabel rooms belum ada: jalankan kedua migrasi SQL.')
    }
    if (!exists(table.error)) {
      return { state: 'error', detail: `API database bermasalah (HTTP ${table.status}): ${table.error.message}` }
    }

    const fn = await supabase.rpc('get_room', { p_code: 'XXXXXX' }).abortSignal(AbortSignal.timeout(TIMEOUT_MS))
    if (fn.error?.code === 'PGRST202') {
      return incomplete('Fungsi permainan belum ada: jalankan migrasi kedua (kartu_jeli.sql).')
    }
    if (!exists(fn.error)) {
      return { state: 'error', detail: `Fungsi server bermasalah: ${fn.error.message}` }
    }

    const online = await supabase.rpc('timeout_turn', { p_code: 'XXXXXX' }).abortSignal(AbortSignal.timeout(TIMEOUT_MS))
    if (online.error?.code === 'PGRST202') {
      return incomplete('Main online belum aktif: jalankan migrasi ketiga (flippycards_online.sql).')
    }

    if (settings.external?.anonymous_users === false) {
      return incomplete('Aktifkan "Anonymous sign-ins" di Authentication > Sign In / Providers.')
    }

    return { state: 'ok', latencyMs, detail: 'URL, key, dan migrasi siap.' }
  } catch {
    return { state: 'error', detail: 'Tidak bisa menghubungi Supabase. Periksa URL dan koneksi internet.' }
  }
}
