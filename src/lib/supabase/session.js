import { supabase } from './client'

let pending = null

// Login anonim. Sesi tersimpan di localStorage, jadi refresh = identitas sama (reconnect).
export function ensureSession() {
  pending ??= signIn().finally(() => {
    pending = null
  })
  return pending
}

async function signIn() {
  const { data } = await supabase.auth.getSession()
  if (data.session) return data.session

  const { data: created, error } = await supabase.auth.signInAnonymously()
  if (error) {
    throw new Error(
      error.code === 'anonymous_provider_disabled'
        ? 'Anonymous sign-ins belum diaktifkan di Supabase (Authentication > Sign In / Providers).'
        : `Gagal masuk: ${error.message}`,
    )
  }
  return created.session
}
