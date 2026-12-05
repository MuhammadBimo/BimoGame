import { createClient } from '@supabase/supabase-js'
import { supabaseConfig } from './config'

// Error dari link email (mis. link reset kedaluwarsa). Dibaca SEBELUM Supabase membersihkan URL.
function readUrlAuthError() {
  if (typeof window === 'undefined') return ''
  const params = new URLSearchParams(window.location.hash.slice(1) || window.location.search.slice(1))
  return params.get('error_code') || params.get('error') || ''
}
export const urlAuthError = readUrlAuthError()

// null bila konfigurasi belum benar, supaya halaman tetap bisa tampil.
export const supabase = supabaseConfig.error
  ? null
  : createClient(supabaseConfig.url, supabaseConfig.publishableKey)
