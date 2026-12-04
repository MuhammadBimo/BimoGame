// Pilih arena: pratinjau besar + enam gambar kecil + tombol acak dengan roulette ala arcade.
import { Dices } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { ARENAS, getArena } from '@/arenas/index'
import { arenaPreview } from '@/arenas/preview'
import { useGfxQuality } from '@/arenas/quality'
import { audioManager } from '@/audio/audioManager'
import { spin } from '@/lib/roulette'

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

/**
 * value: id arena. onChange(id): memilih langsung. onRandom(): minta hasil acak (lokal atau dari server).
 * rollKey: berubah tiap ada hasil acak baru; roulette diputar dan berhenti di `value`.
 * disabled: hanya lihat (mis. bukan host), roulette tetap tampil supaya semua pemain melihatnya.
 */
export function ArenaPicker({ value, onChange, onRandom, rollKey = 0, disabled = false, compact = false }) {
  const safe = getArena(value === 'random' ? 'sakura' : value)
  const [spinning, setSpinning] = useState(null) // indeks yang sedang disorot selama roulette
  const [landed, setLanded] = useState(0) // kunci animasi "terpilih"
  const first = useRef(rollKey)
  const latest = useRef(safe.id)
  // diperbarui sebelum efek roulette di bawah (efek berjalan sesuai urutan)
  useEffect(() => {
    latest.current = safe.id
  })

  useEffect(() => {
    // hasil acak lama (mis. saat halaman dibuka) tidak diputar ulang
    if (rollKey === first.current) return
    first.current = rollKey
    const target = ARENAS.findIndex((a) => a.id === latest.current)
    const stop = spin({
      count: ARENAS.length,
      target,
      onStep: setSpinning,
      onDone: () => {
        setSpinning(null)
        setLanded((n) => n + 1)
      },
    })
    return () => {
      stop()
      setSpinning(null)
    }
    // hanya saat ada undian baru; hasilnya dibaca lewat ref
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rollKey])

  // siapkan semua gambar besar di latar, supaya roulette menampilkan gambar yang benar
  const quality = useGfxQuality()
  useEffect(() => {
    if (quality !== 'off') ARENAS.forEach((a) => arenaPreview(a.id, 560, 315))
  }, [quality])

  const rolling = spinning !== null
  const shown = rolling ? ARENAS[spinning] : safe

  return (
    <div className={`arena-picker ${compact ? 'is-compact' : ''} ${rolling ? 'is-rolling' : ''}`}>
      <figure key={rolling ? 'spin' : `land-${landed}`} className={`arena-hero ${landed && !rolling ? 'is-landed' : ''}`}>
        <Shot key={shown.id} id={shown.id} width={560} height={315} className="arena-hero-shot" />
        <figcaption>
          {rolling && <span className="arena-rolling-tag">Mengundi arena…</span>}
          <strong>{shown.name}</strong>
          <span>{shown.mood}</span>
        </figcaption>
        {landed > 0 && !rolling && <span className="arena-flash" aria-hidden="true" />}
      </figure>
      <div className="arena-thumbs" role="radiogroup" aria-label="Arena">
        {ARENAS.map((arena, i) => {
          const lit = rolling ? spinning === i : safe.id === arena.id
          return (
            <button
              key={arena.id}
              type="button"
              role="radio"
              aria-checked={!rolling && safe.id === arena.id}
              aria-label={arena.name}
              disabled={disabled || rolling}
              onClick={() => { audioManager.sfx('select'); onChange(arena.id) }}
              className={`arena-thumb press ${lit ? 'is-lit' : ''}`}
            >
              <Shot id={arena.id} width={560} height={315} />
              <span>{arena.name.split(' ')[0]}</span>
            </button>
          )
        })}
        <button type="button" disabled={disabled || rolling} onClick={() => onRandom?.()} className="arena-thumb arena-random press" aria-label="Acak arena">
          <span className="arena-shot grid place-items-center"><Dices className={`size-8 ${rolling ? 'animate-spin' : ''}`} aria-hidden="true" /></span>
          <span>Acak</span>
        </button>
      </div>
      <p className="sr-only" aria-live="polite">{!rolling && landed > 0 ? `Arena terpilih: ${safe.name}` : ''}</p>
    </div>
  )
}
