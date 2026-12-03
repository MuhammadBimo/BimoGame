import { createClient } from '@supabase/supabase-js'
import { supabaseConfig } from './config'

// null bila konfigurasi belum benar, supaya halaman tetap bisa tampil.
export const supabase = supabaseConfig.error
  ? null
  : createClient(supabaseConfig.url, supabaseConfig.publishableKey)
