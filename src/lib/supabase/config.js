const url = import.meta.env.VITE_SUPABASE_URL?.trim() ?? ''
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ?? ''

// Key lama (anon / service_role) berbentuk JWT; perannya terbaca dari payload.
function jwtRole(key) {
  try {
    const payload = key.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    return JSON.parse(atob(payload)).role
  } catch {
    return null
  }
}

function findConfigError() {
  if (!url || !publishableKey) {
    return 'File .env belum diisi (VITE_SUPABASE_URL dan VITE_SUPABASE_PUBLISHABLE_KEY).'
  }
  if (url.includes('PROJECT-REF-ANDA') || publishableKey.includes('GANTI_DENGAN')) {
    return 'File .env masih berisi placeholder dari .env.example.'
  }
  if (publishableKey.startsWith('sb_secret_') || jwtRole(publishableKey) === 'service_role') {
    return 'BAHAYA: yang diisi adalah Secret/service_role key. Ganti dengan Publishable key, lalu buat ulang (rotate) secret key tersebut di Supabase.'
  }
  if (!URL.canParse(url)) {
    return 'VITE_SUPABASE_URL bukan URL yang valid.'
  }
  return null
}

export const supabaseConfig = {
  url: url.replace(/\/+$/, ''),
  publishableKey,
  error: findConfigError(),
}
