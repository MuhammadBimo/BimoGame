// Ludes: game kartu orisinal (buang kartu sampai habis). Id internalnya tetap 'kartu-jeli'.
// Aturan resmi dijalankan di server (supabase/migrations); di sini metadata dan UI.
import { lazy } from 'react'

export const kartuJeli = {
  id: 'kartu-jeli',
  name: 'Ludes',
  tagline: 'Adu cepat menghabiskan kartu di tangan.',
  minPlayers: 2,
  maxPlayers: 10,
  status: 'active',
  audioContext: 'cards',
  Component: lazy(() => import('./Board')),
}
