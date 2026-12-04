import { ChevronDown, Music, Pause, Play, SkipBack, SkipForward, Volume2, VolumeX } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useLocation } from 'react-router'
import { playlists } from './playlists'
import { useAudio } from './useAudio'

const contextFor = (path) =>
  path.startsWith('/flippycards/main') || path.startsWith('/room/') ? 'cards' : path.startsWith('/chess') ? 'chess' : path.startsWith('/undercover') ? 'undercover' : 'lobby'
const iconButton = 'press grid size-11 place-items-center rounded-full border-2 border-plum-800 bg-cream-50'

export function BimoGameRadio() {
  const { manager, playing, musicOn, muted, sfx, musicVolume, sfxVolume, context, trackIndex } = useAudio()
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const title = playlists[context]?.[trackIndex]?.title

  useEffect(() => manager.setContext(contextFor(pathname)), [manager, pathname])
  useEffect(() => manager.autoStart(), [manager])

  // satu pendengar untuk suara semua tombol dan tautan
  useEffect(() => {
    const onClick = (event) => {
      const target = event.target.closest('button, a')
      if (target && !target.disabled && !target.closest('[data-silent]')) manager.sfx('click')
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [manager])

  return (
    <div className="relative ml-auto">
      <button type="button" onClick={() => setOpen(!open)} className="press flex min-h-11 items-center gap-2 rounded-full border-[3px] border-plum-800 bg-sakura-300 px-3 text-sm font-extrabold" aria-expanded={open} aria-label="BimoGame Radio">
        <Music className={`size-5 ${playing ? 'animate-bounce' : ''}`} />
        <span className="max-w-36 truncate max-lg:sr-only">{playing ? title : musicOn ? 'Musik siap' : 'Musik mati'}</span>
      </button>
      {open && (
        <section aria-label="BimoGame Radio" className="page-enter absolute right-0 top-1/2 z-50 mt-6 w-72 rounded-3xl border-[3px] border-plum-800 bg-cream-50 p-4 shadow-lip max-sm:fixed max-sm:inset-x-3 max-sm:top-[4.5rem] max-sm:mt-0 max-sm:w-auto">
          <div className="flex items-center justify-between gap-2">
            <p className="font-display text-sm">BimoGame Radio</p>
            <button type="button" onClick={() => setOpen(false)} aria-label="Kecilkan radio" className="press grid size-9 place-items-center rounded-full"><ChevronDown className="size-5" /></button>
          </div>
          <p className="truncate text-sm font-extrabold">{playing ? 'Memutar: ' : 'Berhenti: '}{title}</p>
          <div className="mt-3 flex items-center justify-center gap-2">
            <button type="button" className={iconButton} onClick={() => manager.skip(-1)} aria-label="Lagu sebelumnya"><SkipBack className="size-5" /></button>
            <button type="button" className={`${iconButton} !bg-sakura-300`} onClick={() => (playing ? manager.pause() : manager.play())} aria-label={playing ? 'Jeda musik' : 'Putar musik'}>
              {playing ? <Pause className="size-5" /> : <Play className="size-5" />}
            </button>
            <button type="button" className={iconButton} onClick={() => manager.skip(1)} aria-label="Lagu berikutnya"><SkipForward className="size-5" /></button>
            <button type="button" className={iconButton} onClick={() => manager.set({ muted: !muted })} aria-pressed={muted} aria-label="Bisukan semua">
              {muted ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}
            </button>
          </div>
          <ol aria-label="Daftar lagu" className="mt-3 flex max-h-40 flex-col gap-1 overflow-y-auto">
            {playlists[context]?.map((track, i) => (
              <li key={track.title}>
                <button type="button" onClick={() => manager.pick(i)} aria-current={i === trackIndex ? 'true' : undefined} className={`press flex min-h-10 w-full items-center gap-2 rounded-2xl px-3 text-left text-sm font-extrabold ${i === trackIndex ? 'bg-sakura-200' : 'hover:bg-cream-100'}`}>
                  <span className="w-4 text-xs opacity-60">{i === trackIndex && playing ? <Music className="size-4" /> : i + 1}</span>
                  <span className="truncate">{track.title}</span>
                  <span className="ml-auto text-xs opacity-60">{track.bpm} bpm</span>
                </button>
              </li>
            ))}
          </ol>
          <label className="mt-3 block text-xs font-extrabold">Volume musik
            <input type="range" min="0" max="1" step="0.05" value={musicVolume} onChange={(e) => manager.set({ musicVolume: Number(e.target.value) })} className="w-full accent-sakura-500" />
          </label>
          <label className="mt-1 block text-xs font-extrabold">Volume efek suara
            <input type="range" min="0" max="1" step="0.05" value={sfxVolume} onChange={(e) => manager.set({ sfxVolume: Number(e.target.value) })} className="w-full accent-sakura-500" />
          </label>
          <label className="mt-2 flex items-center gap-2 text-sm font-extrabold">
            <input type="checkbox" checked={sfx} onChange={(e) => manager.set({ sfx: e.target.checked })} className="size-5 accent-sakura-500" />Efek suara
          </label>
        </section>
      )}
    </div>
  )
}
