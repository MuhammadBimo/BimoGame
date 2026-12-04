// Kontrol tampilan area permainan. Hanya mengatur tampilan di dalam halaman,
// bukan jendela browser. Sesi permainan tidak pernah di-unmount.
import { CircleHelp, Expand, Maximize2, Minus, Minimize2, Shrink, Trophy, Volume2, VolumeX, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useAudio } from '@/audio/useAudio'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { HowToPlay } from './HowToPlay'

export function GameWindow({ children, onClose, onHiddenChange, closeTitle = 'Tutup permainan?', closeText = 'Permainan yang sedang berjalan akan hilang.', closeLabel = 'Tutup' }) {
  const ref = useRef(null)
  const { muted, manager } = useAudio()
  const [hidden, setHidden] = useState(false)
  const [maximized, setMaximized] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [help, setHelp] = useState(false)
  // komputer berhenti selama panduan dibaca
  const showHelp = (value) => {
    setHelp(value)
    onHiddenChange?.(value || hidden)
  }
  const [note, setNote] = useState('')
  // di layar lebar peringkat langsung terlihat; di HP dibuka lewat tombol piala
  const [ranking, setRanking] = useState(() => window.matchMedia('(min-width: 1024px)').matches)

  useEffect(() => {
    const sync = () => setFullscreen(document.fullscreenElement === ref.current)
    document.addEventListener('fullscreenchange', sync)
    return () => document.removeEventListener('fullscreenchange', sync)
  }, [])

  const hide = (value) => {
    setHidden(value)
    onHiddenChange?.(value)
    if (value && document.fullscreenElement) document.exitFullscreen()
    if (value) setMaximized(false)
  }

  const toggleFullscreen = async () => {
    setNote('')
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await ref.current.requestFullscreen()
    } catch {
      setMaximized(true)
      setNote('Browser ini tidak mendukung layar penuh, jadi area game diperbesar.')
    }
  }

  return (
    <div ref={ref} className={`game-window ${maximized ? 'is-max' : ''} ${ranking ? 'show-ranking' : ''}`}>
      <div className={`window-controls ${hidden ? '!relative !right-0 !top-0 mb-2 justify-end' : ''}`}>
        {!maximized && !fullscreen && (
          <button type="button" onClick={() => setRanking(!ranking)} aria-pressed={ranking} aria-label="Peringkat"><Trophy className="size-4" /></button>
        )}
        <button type="button" onClick={() => showHelp(true)} aria-label="Cara main"><CircleHelp className="size-4" /></button>
        <button type="button" onClick={() => manager.set({ muted: !muted })} aria-pressed={muted} aria-label="Bisukan suara">
          {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
        </button>
        <button type="button" onClick={() => hide(!hidden)} aria-label={hidden ? 'Tampilkan lagi' : 'Sembunyikan (minimize)'}><Minus className="size-4" /></button>
        <button type="button" onClick={() => { setHidden(false); onHiddenChange?.(false); setMaximized(!maximized) }} aria-label={maximized ? 'Kembalikan ukuran' : 'Perbesar area game'}>
          {maximized ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
        </button>
        <button type="button" onClick={toggleFullscreen} aria-label={fullscreen ? 'Keluar layar penuh' : 'Layar penuh'}>
          {fullscreen ? <Shrink className="size-4" /> : <Expand className="size-4" />}
        </button>
        <button type="button" data-close onClick={() => setConfirming(true)} aria-label="Tutup permainan"><X className="size-4" /></button>
      </div>
      {note && <p role="status" className="rounded-xl bg-cream-200 px-3 py-1 text-sm font-extrabold text-plum-900">{note}</p>}
      {hidden && (
        <div className="rounded-2xl border-2 border-dashed border-plum-500 p-5 text-center">
          <p className="mb-3 font-extrabold">Permainan disembunyikan. Sesimu masih ada.</p>
          <Button size="sm" variant="matcha" onClick={() => hide(false)}>Tampilkan lagi</Button>
        </div>
      )}
      <div className={hidden ? 'hidden' : 'contents'}>{children}</div>

      <Modal open={help} title="Cara main" onClose={() => showHelp(false)} className="modal-wide">
        <div className="mt-3"><HowToPlay /></div>
        <div className="sticky -bottom-6 -mx-6 -mb-6 mt-4 flex justify-end border-t-2 border-cream-200 bg-cream-50 px-6 pb-4 pt-3">
          <Button size="sm" variant="matcha" onClick={() => showHelp(false)}>Mengerti</Button>
        </div>
      </Modal>

      <Modal open={confirming} title={closeTitle} onClose={() => setConfirming(false)}>
        <p className="mt-2">{closeText}</p>
        <div className="mt-5 flex flex-wrap justify-end gap-3">
          <Button size="sm" variant="cream" onClick={() => setConfirming(false)}>Lanjut main</Button>
          <Button size="sm" onClick={() => { if (document.fullscreenElement) document.exitFullscreen(); onClose() }}>{closeLabel}</Button>
        </div>
      </Modal>
    </div>
  )
}
