// Pilih arena: pratinjau besar + enam gambar kecil + acak.
import { Dices } from 'lucide-react'
import { useEffect, useState } from 'react'
import { ARENAS, getArena } from '@/arenas/index'
import { arenaPreview } from '@/arenas/preview'
import { useGfxQuality } from '@/arenas/quality'
import { audioManager } from '@/audio/audioManager'

function Shot({ id, width, height, className = '' }) {
  const quality = useGfxQuality()
  const [url, setUrl] = useState(null)
  useEffect(() => {
    if (quality === 'off') return
    let alive = true
    arenaPreview(id, width, height).then((src) => alive && setUrl(src))
    return () => {
      alive = false
    }
  }, [id, width, height, quality])
  return (
    <span className={`arena-shot ${className}`} style={{ background: getArena(id).fallback }}>
      {url && <img src={url} alt="" draggable="false" />}
    </span>
  )
}

/** value: id arena atau 'random'. disabled: hanya lihat (mis. bukan host). */
export function ArenaPicker({ value, onChange, disabled = false, compact = false }) {
  const random = value === 'random'
  const shown = getArena(random ? 'sakura' : value)
  const [roll, setRoll] = useState(0)

  // animasi kocok sebentar saat memilih acak
  useEffect(() => {
    if (!random) return
    const timer = setInterval(() => setRoll((n) => n + 1), 260)
    return () => clearInterval(timer)
  }, [random])
  const preview = random ? ARENAS[roll % ARENAS.length] : shown

  return (
    <div className={`arena-picker ${compact ? 'is-compact' : ''}`}>
      <figure className="arena-hero">
        <Shot id={preview.id} width={560} height={315} className={random ? 'is-rolling' : ''} />
        <figcaption>
          <strong>{random ? 'Arena acak' : preview.name}</strong>
          <span>{random ? 'Dipilih saat permainan dimulai.' : preview.mood}</span>
        </figcaption>
      </figure>
      <div className="arena-thumbs" role="radiogroup" aria-label="Arena">
        {ARENAS.map((arena) => (
          <button key={arena.id} type="button" role="radio" aria-checked={value === arena.id} aria-label={arena.name} disabled={disabled} onClick={() => { audioManager.sfx('select'); onChange(arena.id) }} className="arena-thumb press">
            <Shot id={arena.id} width={200} height={124} />
            <span>{arena.name.split(' ')[0]}</span>
          </button>
        ))}
        <button type="button" role="radio" aria-checked={random} disabled={disabled} onClick={() => { audioManager.sfx('shuffle'); onChange('random') }} className="arena-thumb arena-random press">
          <span className="arena-shot grid place-items-center"><Dices className="size-8" aria-hidden="true" /></span>
          <span>Acak</span>
        </button>
      </div>
    </div>
  )
}
