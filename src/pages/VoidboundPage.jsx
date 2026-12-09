// VOIDBOUND: layar penuh di luar kerangka situs (seperti layar main Chess).
// Halaman ini hanya mengunci scroll & judul tab; seluruh isi game ada di src/games/voidbound.
import { useEffect } from 'react'
import VoidboundApp from '@/games/voidbound/VoidboundApp'

export default function VoidboundPage() {
  useEffect(() => {
    const root = document.documentElement
    const title = document.title
    root.classList.add('vb-lock')
    document.title = 'VOIDBOUND · BimoGame'
    return () => {
      root.classList.remove('vb-lock')
      document.title = title
    }
  }, [])
  return <VoidboundApp />
}
