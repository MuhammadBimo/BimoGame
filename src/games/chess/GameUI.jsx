// Potongan layar permainan Chess yang dipakai bersama oleh mode komputer dan mode online.
import { ArrowLeft, ArrowUpDown, Box, Maximize, Minimize, Settings, Square, Volume2, VolumeX } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { QUALITY_CHOICES, QUALITY_HINTS, QUALITY_LABELS, saveQuality, storedQuality } from '@/arenas/quality'
import { useAudio } from '@/audio/useAudio'
import { BOARD_THEMES, CAMERA_VIEWS, saveBoardTheme, saveCameraView } from './boardThemes'
import { BoardSwatch } from './BoardSwatch'
import { PieceSprite } from './PieceSprite'
import { COLOR_NAMES, PROMOTIONS, PIECE_NAMES, REASONS, movePairs, other } from './rules'

function formatClock(ms) {
  const total = Math.ceil(ms / 1000)
  if (ms < 10000) return (Math.max(0, ms) / 1000).toFixed(1)
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

export function Captured({ pieces, color, advantage }) {
  if (!pieces.length && advantage <= 0) return <span className="cg-muted">Belum ada</span>
  return (
    <span className="cg-captured">
      {pieces.map((type, i) => <PieceSprite key={i} color={color} type={type} />)}
      {advantage > 0 && <b>+{advantage}</b>}
    </span>
  )
}

export function PlayerBar({ name, detail, initial, color, active, clock, timed, low, status, captured, advantage, danger }) {
  return (
    <div className={`cg-bar ${active ? 'is-active' : ''} ${danger ? 'is-danger' : ''}`}>
      <span className={`cg-avatar is-${color}`} aria-hidden="true">{initial}</span>
      <div className="cg-who">
        <p>
          <strong>{name}</strong>
          <span className="cg-muted">{detail}</span>
          {status && <span className="cg-status">{status}</span>}
        </p>
        {/* bidak lawan yang dimakan pemain ini */}
        <Captured pieces={captured} color={other(color)} advantage={advantage} />
      </div>
      {timed && (
        <span className={`cg-clock ${active ? 'is-running' : ''} ${low ? 'is-low' : ''}`} role="timer" aria-label={`Sisa waktu ${name}`}>
          {formatClock(clock)}
        </span>
      )}
    </div>
  )
}

/** Layar penuh untuk elemen permainan (bila browser mendukung). */
// iPhone (Safari) tidak punya Fullscreen API untuk halaman. Di sana "layar penuh" berarti papan menutupi
// seluruh layar browser (tanpa header, tanpa gulir halaman); bilah Safari sendiri tidak bisa disembunyikan.
function useFullscreen(ref) {
  const native = typeof document !== 'undefined' && Boolean(document.fullscreenEnabled)
  const [on, setOn] = useState(false)
  useEffect(() => {
    if (!native) return undefined
    const sync = () => setOn(document.fullscreenElement === ref.current)
    document.addEventListener('fullscreenchange', sync)
    return () => document.removeEventListener('fullscreenchange', sync)
  }, [ref, native])
  useEffect(() => {
    if (native) return undefined
    const root = ref.current
    root?.classList.toggle('is-pseudo-full', on)
    document.documentElement.classList.toggle('cg-lock-scroll', on)
    if (on) window.scrollTo(0, 0)
    return () => {
      root?.classList.remove('is-pseudo-full')
      document.documentElement.classList.remove('cg-lock-scroll')
    }
  }, [on, native, ref])
  const toggle = () => {
    if (!native) return setOn((v) => !v)
    if (document.fullscreenElement) document.exitFullscreen?.()
    else ref.current?.requestFullscreen?.().catch(() => {})
  }
  return { on, supported: true, toggle }
}

function SettingsMenu({ onClose, onFlip, theme, view }) {
  const [quality, setQuality] = useState(storedQuality)
  const { manager, sfx, musicOn, playing } = useAudio()
  const ref = useRef(null)
  useEffect(() => {
    const away = (e) => !ref.current?.contains(e.target) && onClose()
    const esc = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('pointerdown', away)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', away)
      document.removeEventListener('keydown', esc)
    }
  }, [onClose])
  return (
    <div ref={ref} className="cg-menu" role="dialog" aria-label="Pengaturan">
      <p className="cg-menu-title">Papan</p>
      <div className="cg-menu-group" role="radiogroup" aria-label="Tema papan">
        {BOARD_THEMES.map((t) => (
          <button key={t.id} type="button" role="radio" aria-checked={theme === t.id} className="cg-menu-option" onClick={() => saveBoardTheme(t.id)}>
            <BoardSwatch theme={t.id} />
            <span><strong>{t.name}</strong><span>{t.note}</span></span>
          </button>
        ))}
      </div>
      <p className="cg-menu-title">Kamera</p>
      <div className="cg-menu-group cg-menu-row" role="radiogroup" aria-label="Sudut kamera">
        {CAMERA_VIEWS.map((v) => (
          <button key={v.id} type="button" role="radio" aria-checked={view === v.id} className="cg-menu-option" onClick={() => saveCameraView(v.id)} title={v.note}>
            {v.id === 'top' ? <Square className="size-4 flex-none" aria-hidden="true" /> : <Box className="size-4 flex-none" aria-hidden="true" />}
            <span><strong>{v.name}</strong></span>
          </button>
        ))}
      </div>
      <p className="cg-menu-title">Grafis</p>
      <div className="cg-menu-group" role="radiogroup" aria-label="Kualitas grafis">
        {QUALITY_CHOICES.map((q) => (
          <button key={q} type="button" role="radio" aria-checked={quality === q} className="cg-menu-option" onClick={() => { setQuality(q); saveQuality(q) }}>
            <span><strong>{QUALITY_LABELS[q]}</strong><span>{q === 'reduced' ? 'Papan 2D, tanpa render 3D.' : QUALITY_HINTS[q]}</span></span>
          </button>
        ))}
      </div>
      <p className="cg-menu-title">Suara</p>
      <label className="cg-switch">
        <input type="checkbox" checked={sfx} onChange={(e) => manager.set({ sfx: e.target.checked })} />
        Efek suara
      </label>
      <label className="cg-switch">
        <input type="checkbox" checked={musicOn && playing} onChange={(e) => { manager.set({ musicOn: e.target.checked }); if (e.target.checked) manager.play(); else manager.pause() }} />
        Musik BimoGame Radio
      </label>
      <button type="button" className="cg-btn is-wide" onClick={() => { onFlip(); onClose() }}>
        <ArrowUpDown className="size-4" aria-hidden="true" /> Putar papan
      </button>
    </div>
  )
}

export function ResultPanel({ result, winnerName, onRematch, rematchLabel = 'Main lagi', rematchDisabled = false, onLobby, note }) {
  const draw = result.result === 'draw'
  const title = result.reason === 'checkmate' ? 'Checkmate' : draw ? 'Draw' : result.reason === 'timeout' ? 'Waktu habis' : result.reason === 'abandon' ? 'Menang' : 'Menyerah'
  return (
    <div className="cg-result" role="alertdialog" aria-labelledby="cg-result-title" aria-describedby="cg-result-text">
      <h2 id="cg-result-title" className="cg-serif">{title}</h2>
      <p id="cg-result-text">
        {draw ? 'Permainan berakhir seri.' : <><strong>{winnerName}</strong> menang dengan bidak {COLOR_NAMES[result.result].toLowerCase()}.</>}
        <span>{REASONS[result.reason]}</span>
      </p>
      {note && <p className="cg-result-note">{note}</p>}
      <div className="cg-result-actions">
        {onRematch && <button type="button" className="cg-btn is-primary" onClick={onRematch} disabled={rematchDisabled} autoFocus>{rematchLabel}</button>}
        <button type="button" className="cg-btn" onClick={onLobby}>Kembali ke lobby</button>
      </div>
    </div>
  )
}

export function PromotionPicker({ color, point, onPick }) {
  const [focus, setFocus] = useState(0)
  const refs = useRef([])
  useEffect(() => refs.current[focus]?.focus(), [focus])
  const onKey = (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') setFocus((f) => (f + 1) % 4)
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') setFocus((f) => (f + 3) % 4)
    else if (e.key === 'Escape') onPick(null)
    else return
    e.preventDefault()
  }
  return (
    <div className="cg-promo" role="dialog" aria-label="Pilih promosi pion" style={{ '--x': `${point?.x ?? 0}px`, '--y': `${point?.y ?? 0}px` }} onKeyDown={onKey}>
      <p>Promosi</p>
      <div>
        {PROMOTIONS.map((type, i) => (
          <button key={type} ref={(el) => { refs.current[i] = el }} type="button" className="cg-promo-option" onClick={() => onPick(type)} aria-label={PIECE_NAMES[type]}>
            <PieceSprite color={color} type={type} />
            <span>{PIECE_NAMES[type]}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

export function MoveList({ sans }) {
  const rows = movePairs(sans)
  const list = useRef(null)
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight })
  }, [sans.length])
  const lastIndex = sans.length - 1
  return (
    <ol ref={list} className="cg-moves" aria-label="Riwayat langkah">
      {rows.length === 0 && <li className="cg-muted cg-moves-empty">Belum ada langkah.</li>}
      {rows.map((row) => (
        <li key={row.no}>
          <span className="cg-no">{row.no}.</span>
          <span className={(row.no - 1) * 2 === lastIndex ? 'is-current' : ''}>{row.w}</span>
          <span className={(row.no - 1) * 2 + 1 === lastIndex ? 'is-current' : ''}>{row.b ?? ''}</span>
        </li>
      ))}
    </ol>
  )
}

export function TopBar({ rootRef, theme, view, onBack, onFlip, subtitle = 'GamabonteGame' }) {
  const full = useFullscreen(rootRef)
  const [menu, setMenu] = useState(false)
  const { manager, sfx } = useAudio()
  const back = () => {
    if (document.fullscreenElement) document.exitFullscreen?.()
    onBack()
  }
  return (
    <header className="cg-top">
      <button type="button" onClick={back} className="cg-btn is-ghost" aria-label="Kembali ke lobby"><ArrowLeft className="size-4" aria-hidden="true" /> <span className="cg-hide-sm">Lobby</span></button>
      <p className="cg-brand"><span className="cg-serif">Chess</span><small>{subtitle}</small></p>
      <div className="cg-top-actions">
        <button type="button" className="cg-btn is-icon" aria-label={sfx ? 'Matikan efek suara' : 'Nyalakan efek suara'} onClick={() => manager.set({ sfx: !sfx })}>
          {sfx ? <Volume2 className="size-5" aria-hidden="true" /> : <VolumeX className="size-5" aria-hidden="true" />}
        </button>
        <button type="button" className="cg-btn is-icon" aria-label={view === 'top' ? 'Kamera normal' : 'Kamera dari atas'} title={view === 'top' ? 'Kamera normal' : 'Kamera dari atas'} onClick={() => saveCameraView(view === 'top' ? 'normal' : 'top')}>
          {view === 'top' ? <Box className="size-5" aria-hidden="true" /> : <Square className="size-5" aria-hidden="true" />}
        </button>
        <button type="button" className="cg-btn is-icon" aria-label="Putar papan" onClick={onFlip}><ArrowUpDown className="size-5" aria-hidden="true" /></button>
        {full.supported && (
          <button type="button" className="cg-btn is-icon" aria-label={full.on ? 'Keluar layar penuh' : 'Layar penuh'} aria-pressed={full.on} onClick={full.toggle}>
            {full.on ? <Minimize className="size-5" aria-hidden="true" /> : <Maximize className="size-5" aria-hidden="true" />}
          </button>
        )}
        <div className="relative">
          <button type="button" className="cg-btn is-icon" aria-label="Pengaturan" aria-expanded={menu} onClick={() => setMenu((m) => !m)}><Settings className="size-5" aria-hidden="true" /></button>
          {menu && <SettingsMenu theme={theme} view={view} onClose={() => setMenu(false)} onFlip={onFlip} />}
        </div>
      </div>
    </header>
  )
}
