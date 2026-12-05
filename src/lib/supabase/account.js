// Akun email (user / admin) di atas sesi Supabase yang sudah ada.
// Tamu tetap login anonim (session.js); masuk dengan email mengganti sesi tamu itu.
// Peran admin TIDAK dibaca dari browser: ditanyakan ke server (my_account), dan setiap aksi admin
// diperiksa lagi di server oleh fungsi admin_*.
import { useSyncExternalStore } from 'react'
import { supabase } from './client'
import { supabaseConfig } from './config'

let state = { ready: !supabase, user: null, isAdmin: false, recovery: false }
const listeners = new Set()
function set(patch) {
  state = { ...state, ...patch }
  listeners.forEach((listener) => listener())
}

const isMember = (user) => Boolean(user && !user.is_anonymous)

let roleRequest = 0
async function loadRole(user) {
  const request = ++roleRequest
  if (!isMember(user)) return set({ isAdmin: false })
  const { data, error } = await supabase.rpc('my_account')
  if (request === roleRequest) set({ isAdmin: !error && Boolean(data?.isAdmin) })
}

if (supabase) {
  supabase.auth.getSession().then(({ data }) => {
    const user = data.session?.user ?? null
    set({ ready: true, user })
    loadRole(user)
  })
  supabase.auth.onAuthStateChange((event, session) => {
    const user = session?.user ?? null
    set({ ready: true, user, ...(event === 'PASSWORD_RECOVERY' ? { recovery: true } : {}) })
    // jangan memanggil Supabase langsung di dalam callback ini (bisa macet); tunda sebentar
    setTimeout(() => loadRole(user), 0)
  })
}

const subscribe = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** { ready, user, email, member, isAdmin, recovery } */
export function useAccount() {
  const snap = useSyncExternalStore(subscribe, () => state)
  return { ...snap, email: snap.user?.email ?? '', member: isMember(snap.user) }
}

function need() {
  if (!supabase) throw new Error(supabaseConfig.error)
}

function friendly(error) {
  const text = error?.message ?? ''
  if (/invalid login credentials/i.test(text)) return 'Email atau password salah.'
  if (/already registered|already been registered|user_already_exists/i.test(text)) return 'Email ini sudah terdaftar. Silakan masuk.'
  if (/signups? not allowed|signup.*disabled/i.test(text)) return 'Pendaftaran akun sedang ditutup.'
  if (/invalid.*email|email.*invalid/i.test(text)) return 'Alamat email tidak valid.'
  if (/email not confirmed/i.test(text)) return 'Email belum dikonfirmasi. Cek kotak masuk emailmu.'
  if (/rate limit|too many/i.test(text)) return 'Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.'
  if (/should be different/i.test(text)) return 'Password baru harus berbeda dari yang lama.'
  if (/at least|weak|short/i.test(text)) return 'Password terlalu lemah. Pakai minimal 8 karakter.'
  return text || 'Terjadi kesalahan. Coba lagi.'
}

export async function signInWithEmail(email, password) {
  need()
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
  if (error) throw new Error(friendly(error))
}

/**
 * Daftar akun baru. Bila "Confirm email" di Supabase dimatikan, langsung masuk (needsConfirm = false).
 * Bila dinyalakan, Supabase mengirim email konfirmasi dulu (needsConfirm = true).
 */
export async function signUpWithEmail(email, password) {
  need()
  const { data, error } = await supabase.auth.signUp({ email: email.trim(), password })
  if (error) throw new Error(friendly(error))
  // Supabase menyamarkan email yang sudah terdaftar sebagai user tanpa identitas
  if (data.user && data.user.identities?.length === 0) throw new Error('Email ini sudah terdaftar. Silakan masuk.')
  return { needsConfirm: !data.session }
}

/** Alamat tujuan setelah masuk/daftar. Hanya halaman di situs ini (cegah redirect ke situs lain). */
export function safeNext(value) {
  // harus diawali satu "/" (bukan "//" atau "/\", yang bisa diartikan browser sebagai situs lain)
  return typeof value === 'string' && /^\/(?![/\\])/.test(value) ? value : ''
}
export const loginLink = (next) => `/masuk?lanjut=${encodeURIComponent(next)}`
export const signupLink = (next) => `/daftar?lanjut=${encodeURIComponent(next)}`

/** Kirim email berisi link reset. Selalu "berhasil" agar orang lain tidak bisa menebak email terdaftar. */
export async function sendPasswordReset(email) {
  need()
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${window.location.origin}/reset-password`,
  })
  if (error && /rate limit|too many/i.test(error.message)) throw new Error(friendly(error))
}

export async function updatePassword(password) {
  need()
  const { error } = await supabase.auth.updateUser({ password })
  if (error) throw new Error(friendly(error))
  set({ recovery: false })
}

/** Keluar dari akun. Saat main lagi, sesi tamu baru dibuat otomatis. */
export async function signOutAccount() {
  need()
  await supabase.auth.signOut()
  set({ isAdmin: false, recovery: false })
}
