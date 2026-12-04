// Chess: layar permainan lawan komputer. Papan di tengah, bar lawan di atas, bar pemain di bawah, panel samping ringkas.
import { Flag, Handshake, Undo2 } from 'lucide-react'
import { useCallback, useMemo, useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { useGfxQuality } from '@/arenas/quality'
import { useBoardTheme, useCameraView } from '@/games/chess/boardThemes'
import { Captured, MoveList, PlayerBar, PromotionPicker, ResultPanel, TopBar } from '@/games/chess/GameUI'
import { LEVELS } from '@/games/chess/levels'
import { ChessBoard } from '@/games/chess/ChessBoard'
import { COLOR_NAMES, materialOf, openingName, other } from '@/games/chess/rules'
import { clearChessGame, loadChessGame } from '@/games/chess/setup'
import { useChessGame } from '@/games/chess/useChessGame'
import { useChessSounds } from '@/games/chess/useChessSounds'
import '@/games/chess/style'

function Game({ config }) {
  const navigate = useNavigate()
  const [boardReady, setBoardReady] = useState(false)
  const g = useChessGame(config, boardReady)
  const quality = useGfxQuality()
  const theme = useBoardTheme()
  const view = useCameraView()
  const rootRef = useRef(null)
  const [orientation, setOrientation] = useState(config.color)
  const [confirmResign, setConfirmResign] = useState(false)
  useChessSounds()
  const level = LEVELS.find((l) => l.id === config.level)
  const playerName = config.nickname || 'Kamu'
  const botName = `Bimo AI`
  const rows = useMemo(() => g.game.board(), [g.game])
  const fen = g.game.fen()

  const canHover = useCallback((sq) => {
    if (!g.yourTurn || g.promotion) return false
    const piece = g.game.get(sq)
    return Boolean(piece && piece.color === g.player) || g.marks.legal.includes(sq) || g.marks.captures.includes(sq)
  }, [g.yourTurn, g.promotion, g.game, g.player, g.marks])

  const lobby = () => {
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
      <TopBar rootRef={rootRef} theme={theme} view={view} onBack={lobby} onFlip={() => setOrientation(other)} />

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
              <ResultPanel result={g.result} winnerName={g.result.result === g.player ? playerName : botName} onRematch={rematch} onLobby={lobby} />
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

