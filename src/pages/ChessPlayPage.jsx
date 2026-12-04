// Chess: layar permainan lawan komputer. Papan di tengah, bar lawan di atas, bar pemain di bawah, panel samping ringkas.
import { ArrowLeft, ArrowUpDown, Box, Flag, Handshake, Maximize, Minimize, Settings, Square, Undo2, Volume2, VolumeX } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { QUALITY_CHOICES, QUALITY_HINTS, QUALITY_LABELS, saveQuality, storedQuality, useGfxQuality } from '@/arenas/quality'
import { useAudio } from '@/audio/useAudio'
import { BOARD_THEMES, CAMERA_VIEWS, saveBoardTheme, saveCameraView, useBoardTheme, useCameraView } from '@/games/chess/boardThemes'
import { BoardSwatch } from '@/games/chess/BoardSwatch'
import { LEVELS } from '@/games/chess/levels'
import { ChessBoard } from '@/games/chess/ChessBoard'
import { PieceSprite } from '@/games/chess/PieceSprite'
import { COLOR_NAMES, PROMOTIONS, PIECE_NAMES, REASONS, materialOf, movePairs, openingName, other } from '@/games/chess/rules'
import { clearChessGame, loadChessGame } from '@/games/chess/setup'
import { useChessGame } from '@/games/chess/useChessGame'
import '@/games/chess/style'

function formatClock(ms) {
  const total = Math.ceil(ms / 1000)
  if (ms < 10000) return (Math.max(0, ms) / 1000).toFixed(1)
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

function Captured({ pieces, color, advantage }) {
  if (!pieces.length && advantage <= 0) return <span className="cg-muted">Belum ada</span>
  return (
    <span className="cg-captured">
      {pieces.map((type, i) => <PieceSprite key={i} color={color} type={type} />)}
      {advantage > 0 && <b>+{advantage}</b>}
    </span>
  )
}

function PlayerBar({ name, detail, initial, color, active, clock, timed, low, status, captured, advantage, danger }) {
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
function useFullscreen(ref) {
  const [on, setOn] = useState(false)
  useEffect(() => {
    const sync = () => setOn(document.fullscreenElement === ref.current)
    document.addEventListener('fullscreenchange', sync)
    return () => document.removeEventListener('fullscreenchange', sync)
  }, [ref])
  const supported = typeof document !== 'undefined' && document.fullscreenEnabled
  const toggle = () => {
    if (document.fullscreenElement) document.exitFullscreen?.()
    else ref.current?.requestFullscreen?.().catch(() => {})
  }
  return { on, supported, toggle }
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

function ResultPanel({ result, playerName, botName, player, onRematch, onLobby }) {
  const draw = result.result === 'draw'
  const winnerName = result.result === player ? playerName : botName
  const title = result.reason === 'checkmate' ? 'Checkmate' : draw ? 'Draw' : result.reason === 'timeout' ? 'Waktu habis' : 'Menyerah'
  return (
    <div className="cg-result" role="alertdialog" aria-labelledby="cg-result-title" aria-describedby="cg-result-text">
      <h2 id="cg-result-title" className="cg-serif">{title}</h2>
      <p id="cg-result-text">
        {draw ? 'Permainan berakhir seri.' : <><strong>{winnerName}</strong> menang dengan bidak {COLOR_NAMES[result.result].toLowerCase()}.</>}
        <span>{REASONS[result.reason]}</span>
      </p>
      <div className="cg-result-actions">
        <button type="button" className="cg-btn is-primary" onClick={onRematch} autoFocus>Main lagi</button>
        <button type="button" className="cg-btn" onClick={onLobby}>Kembali ke lobby</button>
      </div>
    </div>
  )
}

function PromotionPicker({ color, point, onPick }) {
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

function MoveList({ sans }) {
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

function Game({ config }) {
  const navigate = useNavigate()
  const [boardReady, setBoardReady] = useState(false)
  const g = useChessGame(config, boardReady)
  const quality = useGfxQuality()
  const theme = useBoardTheme()
  const view = useCameraView()
  const rootRef = useRef(null)
  const full = useFullscreen(rootRef)
  const [orientation, setOrientation] = useState(config.color)
  const [menu, setMenu] = useState(false)
  const [confirmResign, setConfirmResign] = useState(false)
  const { manager, sfx } = useAudio()
  const level = LEVELS.find((l) => l.id === config.level)
  const playerName = config.nickname || 'Kamu'
  const botName = `Bimo AI`
  const rows = useMemo(() => g.game.board(), [g.game])
  const fen = g.game.fen()

  useEffect(() => {
    manager.setContext('chess')
  }, [manager])

  // bunyi klik untuk semua tombol, sama seperti di bagian lain BimoGame (papan punya bunyi langkah sendiri)
  useEffect(() => {
    const tap = (e) => {
      const target = e.target.closest?.('button')
      if (target && !target.disabled && !target.closest('[data-silent]')) manager.sfx('click')
    }
    window.addEventListener('pointerdown', tap)
    return () => window.removeEventListener('pointerdown', tap)
  }, [manager])

  const canHover = useCallback((sq) => {
    if (!g.yourTurn || g.promotion) return false
    const piece = g.game.get(sq)
    return Boolean(piece && piece.color === g.player) || g.marks.legal.includes(sq) || g.marks.captures.includes(sq)
  }, [g.yourTurn, g.promotion, g.game, g.player, g.marks])

  const lobby = () => {
    if (document.fullscreenElement) document.exitFullscreen?.()
    clearChessGame()
    navigate('/chess')
  }
  const rematch = () => {
    setConfirmResign(false)
    g.restart()
  }

  const top = other(config.color)
  const material = { w: materialOf(g.captured.b), b: materialOf(g.captured.w) } // nilai bidak lawan yang dimakan
  const lead = (color) => material[color] - material[other(color)]
  const inCheck = g.status.check && !g.over
  const low = (color) => g.timed && g.clocks[color] < 10000

  const opening = openingName(g.sans)
  const turnLabel = g.over ? 'Selesai' : g.turn === g.player ? 'Giliranmu' : 'Giliran komputer'

  return (
    <div ref={rootRef} className="cg-root" data-board={theme}>
      <header className="cg-top">
        <button type="button" onClick={lobby} className="cg-btn is-ghost" aria-label="Kembali ke lobby"><ArrowLeft className="size-4" aria-hidden="true" /> <span className="cg-hide-sm">Lobby</span></button>
        <p className="cg-brand"><span className="cg-serif">Chess</span><small>BimoGame</small></p>
        <div className="cg-top-actions">
          <button type="button" className="cg-btn is-icon" aria-label={sfx ? 'Matikan efek suara' : 'Nyalakan efek suara'} onClick={() => manager.set({ sfx: !sfx })}>
            {sfx ? <Volume2 className="size-5" aria-hidden="true" /> : <VolumeX className="size-5" aria-hidden="true" />}
          </button>
          <button type="button" className="cg-btn is-icon" aria-label={view === 'top' ? 'Kamera normal' : 'Kamera dari atas'} title={view === 'top' ? 'Kamera normal' : 'Kamera dari atas'} onClick={() => saveCameraView(view === 'top' ? 'normal' : 'top')}>
            {view === 'top' ? <Box className="size-5" aria-hidden="true" /> : <Square className="size-5" aria-hidden="true" />}
          </button>
          <button type="button" className="cg-btn is-icon" aria-label="Putar papan" onClick={() => setOrientation(other)}><ArrowUpDown className="size-5" aria-hidden="true" /></button>
          {full.supported && (
            <button type="button" className="cg-btn is-icon" aria-label={full.on ? 'Keluar layar penuh' : 'Layar penuh'} aria-pressed={full.on} onClick={full.toggle}>
              {full.on ? <Minimize className="size-5" aria-hidden="true" /> : <Maximize className="size-5" aria-hidden="true" />}
            </button>
          )}
          <div className="relative">
            <button type="button" className="cg-btn is-icon" aria-label="Pengaturan" aria-expanded={menu} onClick={() => setMenu((m) => !m)}><Settings className="size-5" aria-hidden="true" /></button>
            {menu && <SettingsMenu theme={theme} view={view} onClose={() => setMenu(false)} onFlip={() => setOrientation(other)} />}
          </div>
        </div>
      </header>

      <main className="cg-main">
        <section className="cg-play" aria-label="Papan permainan">
          <PlayerBar
            name={botName}
            detail={`Komputer · ${level?.name ?? ''}`}
            initial="B"
            color={top}
            active={!g.over && g.turn === top}
            status={g.thinking ? 'Berpikir…' : null}
            timed={g.timed}
            clock={g.clocks[top]}
            low={low(top)}
            captured={g.captured[config.color]}
            advantage={lead(top)}
            danger={inCheck && g.turn === top}
          />

          <div className={`cg-board ${g.result?.reason === 'checkmate' ? 'is-mate' : ''} ${g.over ? 'is-over' : ''} ${g.promotion ? 'is-promo' : ''}`}>
            <div className="cg-board-inner">
              <ChessBoard
                rows={rows}
                fen={fen}
                lastMove={g.lastMove}
                marks={g.marks}
                orientation={orientation}
                quality={quality}
                theme={theme}
                view={view}
                canHover={canHover}
                onSquare={g.pressSquare}
                onReady={() => setBoardReady(true)}
                fallen={g.loserKing}
                overlay={(points) => (
                  <>
                    {inCheck && points.check && (
                      <span className="cg-check-tag" style={{ '--x': `${points.check.x}px`, '--y': `${points.check.y}px` }}>Check</span>
                    )}
                    {g.promotion && <PromotionPicker color={g.player} point={points.promo} onPick={g.choosePromotion} />}
                  </>
                )}
              />
            </div>
            {g.over && (
              <ResultPanel result={g.result} player={g.player} playerName={playerName} botName={botName} onRematch={rematch} onLobby={lobby} />
            )}
          </div>

          <PlayerBar
            name={playerName}
            detail={config.nickname ? `Kamu · ${COLOR_NAMES[config.color]}` : COLOR_NAMES[config.color]}
            initial={playerName.slice(0, 1).toUpperCase()}
            color={config.color}
            active={!g.over && g.turn === config.color}
            status={!g.over && g.turn === config.color ? (inCheck ? 'Rajamu diskak' : 'Giliranmu') : null}
            timed={g.timed}
            clock={g.clocks[config.color]}
            low={low(config.color)}
            captured={g.captured[top]}
            advantage={lead(config.color)}
            danger={inCheck && g.turn === config.color}
          />
          <p className="sr-only" aria-live="polite">
            {g.over ? '' : inCheck ? `Skak. ${turnLabel}.` : g.sans.length ? `${g.sans.at(-1)}. ${turnLabel}.` : ''}
          </p>
        </section>

        <aside className="cg-side" aria-label="Info permainan">
          <section className="cg-section">
            <h2 className="cg-heading">Info</h2>
            <dl className="cg-info">
              <div><dt>Mode</dt><dd>Lawan komputer</dd></div>
              <div><dt>Level</dt><dd>{level?.name}</dd></div>
              <div><dt>Waktu</dt><dd>{config.time.label}</dd></div>
              <div><dt>Warnamu</dt><dd>{COLOR_NAMES[config.color]}</dd></div>
              <div><dt>Giliran</dt><dd className={!g.over && g.turn === g.player ? 'cg-gold' : ''}>{turnLabel}</dd></div>
            </dl>
          </section>

          <section className="cg-section cg-section-moves">
            <h2 className="cg-heading">Langkah {opening && <span className="cg-muted">{opening}</span>}</h2>
            <MoveList sans={g.sans} />
          </section>

          <section className="cg-section">
            <h2 className="cg-heading">Bidak termakan</h2>
            <dl className="cg-info">
              <div><dt>Bidak putih</dt><dd><Captured pieces={g.captured.w} color="w" advantage={0} /></dd></div>
              <div><dt>Bidak hitam</dt><dd><Captured pieces={g.captured.b} color="b" advantage={0} /></dd></div>
            </dl>
          </section>

          <section className="cg-actions" aria-label="Aksi">
            {g.aiError && <p className="cg-error" role="alert">Komputer gagal berpikir: {g.aiError}</p>}
            {g.drawOffer === 'declined' && <p className="cg-muted" role="status">Komputer menolak remis.</p>}
            {confirmResign ? (
              <div className="cg-confirm" role="group" aria-label="Konfirmasi menyerah">
                <span>Yakin menyerah?</span>
                <button type="button" className="cg-btn is-danger" onClick={() => { setConfirmResign(false); g.resign() }}>Ya, menyerah</button>
                <button type="button" className="cg-btn" onClick={() => setConfirmResign(false)}>Batal</button>
              </div>
            ) : (
              <>
                <button type="button" className="cg-btn" disabled={!g.canUndo} onClick={g.undo}><Undo2 className="size-4" aria-hidden="true" /> Batalkan langkah</button>
                <button type="button" className="cg-btn" disabled={g.over || g.sans.length < 2 || g.drawOffer === 'asking'} onClick={g.offerDraw}>
                  <Handshake className="size-4" aria-hidden="true" /> {g.drawOffer === 'asking' ? 'Menunggu jawaban…' : 'Tawarkan remis'}
                </button>
                <button type="button" className="cg-btn is-danger" disabled={g.over} onClick={() => setConfirmResign(true)}><Flag className="size-4" aria-hidden="true" /> Menyerah</button>
              </>
            )}
          </section>
        </aside>
      </main>
    </div>
  )
}

export default function ChessPlayPage() {
  const [config] = useState(loadChessGame)
  if (!config) return <Navigate to="/chess" replace />
  return <Game config={config} />
}

