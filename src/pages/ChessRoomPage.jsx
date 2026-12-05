// Chess online: lobby room dan permainannya dalam satu halaman. Semua keadaan berasal dari server.
import { Check, Copy, Flag, Handshake, Link2, LogOut, WifiOff } from 'lucide-react'
import { useCallback, useMemo, useRef, useState } from 'react'
import { ChessNeedAccount } from '@/games/chess/ChessNeedAccount'
import { useAccount } from '@/lib/supabase/account'
import { useNavigate, useParams } from 'react-router'
import { useGfxQuality } from '@/arenas/quality'
import { useBoardTheme, useCameraView } from '@/games/chess/boardThemes'
import { ChessBoard } from '@/games/chess/ChessBoard'
import { Captured, MoveList, PlayerBar, PromotionPicker, ResultPanel, TopBar } from '@/games/chess/GameUI'
import { PieceSprite } from '@/games/chess/PieceSprite'
import { COLOR_NAMES, materialOf, openingName, other } from '@/games/chess/rules'
import { TIME_CONTROLS, timeById } from '@/games/chess/setup'
import { useChessSounds } from '@/games/chess/useChessSounds'
import { useOnlineChess } from '@/games/chess/useOnlineChess'
import { loadNickname, normalizeCode, rpc, saveNickname } from '@/lib/rooms'
import '@/games/chess/style'

const HOST_COLORS = [
  { id: 'w', name: 'Putih' },
  { id: 'b', name: 'Hitam' },
  { id: 'r', name: 'Acak' },
]

function useCopy() {
  const [copied, setCopied] = useState('')
  const copy = (what, text) => {
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(what)
      setTimeout(() => setCopied(''), 1600)
    }).catch(() => {})
  }
  return [copied, copy]
}

/** Kotak tengah untuk keadaan selain permainan (memuat, tidak ditemukan, gabung, lobby). */
function Panel({ children, wide = false }) {
  return (
    <main className="cg-center">
      <section className={`cg-card ${wide ? 'is-wide' : ''}`}>{children}</section>
    </main>
  )
}

function JoinForm({ code, full, status, onJoined }) {
  const account = useAccount()
  const [name, setName] = useState(loadNickname)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const submit = async (e) => {
    e.preventDefault()
    if (!name.trim()) return setError('Isi namamu dulu.')
    setBusy(true)
    setError('')
    try {
      await rpc('chess_join', { p_code: code, p_nickname: name.trim() })
      saveNickname(name.trim())
      onJoined()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  if (full || status === 'playing') {
    return (
      <>
        <p className="cg-heading">Room {code}</p>
        <h1 className="cg-card-title cg-serif">{status === 'playing' ? 'Sedang bermain' : 'Room penuh'}</h1>
        <p className="cg-muted">{status === 'playing' ? 'Pertandingan di room ini sudah dimulai.' : 'Room ini sudah berisi dua pemain.'} Buat room sendiri dan undang temanmu.</p>
      </>
    )
  }
  if (account.ready && !account.member) {
    return (
      <>
        <p className="cg-heading">Undangan main catur</p>
        <h1 className="cg-card-title cg-serif">Room {code}</h1>
        <ChessNeedAccount variant="room" next={`/chess/room/${code}`} />
      </>
    )
  }
  return (
    <form onSubmit={submit}>
      <p className="cg-heading">Undangan main catur</p>
      <h1 className="cg-card-title cg-serif">Room {code}</h1>
      <label className="cg-field">
        <span>Namamu</span>
        <input maxLength={20} value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama panggilan" autoFocus />
      </label>
      {error && <p className="cg-error" role="alert">{error}</p>}
      <button type="submit" className="cg-btn is-primary is-wide" disabled={busy}>{busy ? 'Masuk…' : 'Gabung ke room'}</button>
    </form>
  )
}

function Seat({ player, color, you, host }) {
  if (!player) {
    return (
      <div className="cg-seat is-empty">
        <span className="cg-seat-art" aria-hidden="true"><PieceSprite color={color === 'r' ? 'b' : color} type="k" /></span>
        <span><strong>Menunggu lawan…</strong><span className="cg-muted">Bagikan kode atau link room</span></span>
      </div>
    )
  }
  return (
    <div className="cg-seat">
      <span className="cg-seat-art" aria-hidden="true">
        {color === 'r' ? <><PieceSprite color="w" type="k" /><PieceSprite color="b" type="k" /></> : <PieceSprite color={color} type="k" />}
      </span>
      <span>
        <strong>{player.nickname}{player.id === you ? ' (kamu)' : ''}</strong>
        <span className="cg-muted">{host ? 'Host' : 'Lawan'} · {color === 'r' ? 'Warna diundi' : COLOR_NAMES[color]}{player.online ? '' : ' · terputus'}</span>
      </span>
    </div>
  )
}

function Lobby({ o, code, onLeave }) {
  const [copied, copy] = useCopy()
  const { snapshot } = o
  const isHost = snapshot.room.hostId === snapshot.you
  const host = snapshot.players.find((p) => p.id === snapshot.room.hostId)
  const guest = snapshot.players.find((p) => p.id !== snapshot.room.hostId)
  const g = snapshot.game
  const guestColor = g.hostColor === 'r' ? 'r' : other(g.hostColor)
  const link = `${window.location.origin}/chess/room/${code}`
  const settings = (patch) => o.run('chess_settings', { p_time: patch.time ?? g.time, p_color: patch.color ?? g.hostColor })
  return (
    <Panel wide>
      <p className="cg-heading">Room Chess · {timeById(g.time).name} {timeById(g.time).label}</p>
      <p className="cg-code cg-serif" aria-label={`Kode room ${code.split('').join(' ')}`}>{code}</p>
      <div className="cg-share">
        <button type="button" className="cg-btn" onClick={() => copy('code', code)}>
          {copied === 'code' ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />} {copied === 'code' ? 'Tersalin' : 'Salin kode'}
        </button>
        <button type="button" className="cg-btn" onClick={() => copy('link', link)}>
          {copied === 'link' ? <Check className="size-4" aria-hidden="true" /> : <Link2 className="size-4" aria-hidden="true" />} {copied === 'link' ? 'Tersalin' : 'Salin link undangan'}
        </button>
      </div>

      <div className="cg-seats">
        <Seat player={host} color={g.hostColor} you={snapshot.you} host />
        <Seat player={guest} color={guestColor} you={snapshot.you} />
      </div>

      <p className="cg-menu-title">Waktu</p>
      <div className="cg-menu-group cg-menu-row4" role="radiogroup" aria-label="Waktu">
        {TIME_CONTROLS.map((t) => (
          <button key={t.id} type="button" role="radio" aria-checked={g.time === t.id} disabled={!isHost || o.busy} className="cg-menu-option" onClick={() => settings({ time: t.id })}>
            <span><strong>{t.name}</strong><span>{t.label}</span></span>
          </button>
        ))}
      </div>
      <p className="cg-menu-title">Warna host</p>
      <div className="cg-menu-group cg-menu-row3" role="radiogroup" aria-label="Warna host">
        {HOST_COLORS.map((c) => (
          <button key={c.id} type="button" role="radio" aria-checked={g.hostColor === c.id} disabled={!isHost || o.busy} className="cg-menu-option" onClick={() => settings({ color: c.id })}>
            <span><strong>{c.name}</strong></span>
          </button>
        ))}
      </div>
      {!isHost && <p className="cg-muted cg-small">Hanya host yang bisa mengubah pengaturan.</p>}

      {o.actionError && <p className="cg-error" role="alert">{o.actionError}</p>}
      <div className="cg-lobby-actions">
        {isHost ? (
          <button type="button" className="cg-btn is-primary" disabled={!guest || o.busy} onClick={() => o.run('chess_start')}>
            {guest ? 'Mulai permainan' : 'Menunggu lawan bergabung…'}
          </button>
        ) : (
          <p className="cg-waiting" role="status">Menunggu host memulai permainan…</p>
        )}
        <button type="button" className="cg-btn is-ghost" onClick={onLeave}><LogOut className="size-4" aria-hidden="true" /> Keluar room</button>
      </div>
    </Panel>
  )
}

function OnlineGame({ o, code, rootRef, theme, view, onLeave }) {
  const quality = useGfxQuality()
  const { snapshot, player } = o
  const [orientation, setOrientation] = useState(player ?? 'w')
  const [confirm, setConfirm] = useState(null) // 'resign' | 'leave'
  const rows = useMemo(() => o.game.board(), [o.game])
  const fen = o.game.fen()
  const g = snapshot.game
  const isHost = snapshot.room.hostId === snapshot.you
  const me = snapshot.players.find((p) => p.id === snapshot.you)
  const rival = snapshot.players.find((p) => p.id !== snapshot.you)
  const myColor = player ?? 'w'
  const top = other(myColor)
  const myName = me?.nickname ?? 'Kamu'
  const rivalName = rival?.nickname ?? 'Lawan'
  const material = { w: materialOf(o.captured.b), b: materialOf(o.captured.w) }
  const lead = (color) => material[color] - material[other(color)]
  const inCheck = o.board.check && !o.over
  const low = (color) => o.timed && o.clocks[color] < 10000
  const opening = openingName(o.sans)
  const theirOffer = o.playing && g.drawOffer && g.drawOffer !== myColor
  const myOffer = o.playing && g.drawOffer === myColor
  const rivalAway = o.playing && rival && !rival.online
  const turnLabel = o.over ? 'Selesai' : o.turn === myColor ? 'Giliranmu' : `Giliran ${rivalName}`

  const canHover = useCallback((sq) => {
    if (!o.yourTurn || o.promotion) return false
    const piece = o.game.get(sq)
    return Boolean(piece && piece.color === myColor) || o.marks.legal.includes(sq) || o.marks.captures.includes(sq)
  }, [o.yourTurn, o.promotion, o.game, myColor, o.marks])

  return (
    <>
      <TopBar rootRef={rootRef} theme={theme} view={view} subtitle={`Room ${code}`} onBack={() => (o.playing ? setConfirm('leave') : onLeave())} onFlip={() => setOrientation(other)} />
      <main className="cg-main">
        <section className="cg-play" aria-label="Papan permainan">
          <PlayerBar
            name={rivalName}
            detail={COLOR_NAMES[top]}
            initial={rivalName.slice(0, 1).toUpperCase()}
            color={top}
            active={o.playing && o.turn === top}
            status={rivalAway ? 'Terputus' : theirOffer ? 'Menawarkan remis' : null}
            timed={o.timed}
            clock={o.clocks[top]}
            low={low(top)}
            captured={o.captured[myColor]}
            advantage={lead(top)}
            danger={inCheck && o.turn === top}
          />

          <div className={`cg-board ${o.result?.reason === 'checkmate' ? 'is-mate' : ''} ${o.over ? 'is-over' : ''} ${o.promotion ? 'is-promo' : ''}`}>
            <div className="cg-board-inner">
              <ChessBoard
                rows={rows}
                fen={fen}
                lastMove={o.lastMove}
                marks={o.marks}
                orientation={orientation}
                quality={quality}
                theme={theme}
                view={view}
                canHover={canHover}
                onSquare={o.pressSquare}
                fallen={o.loserKing}
                overlay={(points) => (
                  <>
                    {inCheck && points.check && (
                      <span className="cg-check-tag" style={{ '--x': `${points.check.x}px`, '--y': `${points.check.y}px` }}>Check</span>
                    )}
                    {o.promotion && <PromotionPicker color={myColor} point={points.promo} onPick={o.choosePromotion} />}
                  </>
                )}
              />
            </div>
            {o.over && (
              <ResultPanel
                result={o.result}
                winnerName={o.result.result === myColor ? myName : rivalName}
                onRematch={rival ? (isHost ? () => o.run('chess_start') : () => {}) : null}
                rematchDisabled={!isHost || o.busy}
                rematchLabel={isHost ? 'Main lagi (warna ditukar)' : 'Menunggu host…'}
                note={rival ? null : 'Lawan sudah keluar dari room.'}
                onLobby={onLeave}
              />
            )}
            {confirm === 'leave' && (
              <div className="cg-result" role="alertdialog" aria-labelledby="cg-leave-title">
                <h2 id="cg-leave-title" className="cg-serif">Keluar?</h2>
                <p>Permainan masih berjalan. Kalau keluar, <strong>{rivalName}</strong> dinyatakan menang.</p>
                <div className="cg-result-actions">
                  <button type="button" className="cg-btn is-danger" onClick={onLeave}>Ya, keluar</button>
                  <button type="button" className="cg-btn" onClick={() => setConfirm(null)} autoFocus>Lanjut main</button>
                </div>
              </div>
            )}
          </div>

          <PlayerBar
            name={myName}
            detail={`Kamu · ${COLOR_NAMES[myColor]}`}
            initial={myName.slice(0, 1).toUpperCase()}
            color={myColor}
            active={o.playing && o.turn === myColor}
            status={o.playing && o.turn === myColor ? (o.pending ? 'Mengirim…' : inCheck ? 'Rajamu diskak' : 'Giliranmu') : myOffer ? 'Menunggu jawaban remis' : null}
            timed={o.timed}
            clock={o.clocks[myColor]}
            low={low(myColor)}
            captured={o.captured[top]}
            advantage={lead(myColor)}
            danger={inCheck && o.turn === myColor}
          />
          <p className="sr-only" aria-live="polite">
            {o.over ? '' : inCheck ? `Skak. ${turnLabel}.` : o.sans.length ? `${o.sans.at(-1)}. ${turnLabel}.` : ''}
          </p>
        </section>

        <aside className="cg-side" aria-label="Info permainan">
          <section className="cg-section">
            <h2 className="cg-heading">Info {!o.live && <span className="cg-muted" title="Realtime belum tersambung; data diperbarui berkala">Sinkron berkala</span>}</h2>
            <dl className="cg-info">
              <div><dt>Mode</dt><dd>Online · {code}</dd></div>
              <div><dt>Lawan</dt><dd>{rivalName}{rival && !rival.online ? ' (terputus)' : ''}</dd></div>
              <div><dt>Waktu</dt><dd>{timeById(g.time).label}</dd></div>
              <div><dt>Warnamu</dt><dd>{COLOR_NAMES[myColor]}</dd></div>
              <div><dt>Giliran</dt><dd className={o.playing && o.turn === myColor ? 'cg-gold' : ''}>{turnLabel}</dd></div>
            </dl>
          </section>

          <section className="cg-section cg-section-moves">
            <h2 className="cg-heading">Langkah {opening && <span className="cg-muted">{opening}</span>}</h2>
            <MoveList sans={o.sans} />
          </section>

          <section className="cg-section">
            <h2 className="cg-heading">Bidak termakan</h2>
            <dl className="cg-info">
              <div><dt>Bidak putih</dt><dd><Captured pieces={o.captured.w} color="w" advantage={0} /></dd></div>
              <div><dt>Bidak hitam</dt><dd><Captured pieces={o.captured.b} color="b" advantage={0} /></dd></div>
            </dl>
          </section>

          <section className="cg-actions" aria-label="Aksi">
            {o.actionError && <p className="cg-error" role="alert">{o.actionError}</p>}
            {theirOffer && (
              <div className="cg-offer" role="group" aria-label="Tawaran remis">
                <span><Handshake className="size-4" aria-hidden="true" /> {rivalName} menawarkan remis.</span>
                <button type="button" className="cg-btn is-primary" disabled={o.busy} onClick={() => o.run('chess_answer_draw', { p_accept: true })}>Terima</button>
                <button type="button" className="cg-btn" disabled={o.busy} onClick={() => o.run('chess_answer_draw', { p_accept: false })}>Tolak</button>
              </div>
            )}
            {rivalAway && (
              <div className="cg-offer" role="group" aria-label="Lawan terputus">
                <span><WifiOff className="size-4" aria-hidden="true" /> {rivalName} terputus. Tunggu sebentar, atau klaim menang bila ia tidak kembali.</span>
                <button type="button" className="cg-btn" disabled={o.busy} onClick={() => o.run('chess_claim_abandon')}>Klaim menang</button>
              </div>
            )}
            {confirm === 'resign' ? (
              <div className="cg-confirm" role="group" aria-label="Konfirmasi menyerah">
                <span>Yakin menyerah?</span>
                <button type="button" className="cg-btn is-danger" onClick={() => { setConfirm(null); o.run('chess_resign') }}>Ya, menyerah</button>
                <button type="button" className="cg-btn" onClick={() => setConfirm(null)}>Batal</button>
              </div>
            ) : (
              <>
                <button type="button" className="cg-btn" disabled={!o.playing || o.busy || myOffer || theirOffer || o.sans.length < 2} onClick={() => o.run('chess_offer_draw')}>
                  <Handshake className="size-4" aria-hidden="true" /> {myOffer ? 'Menunggu jawaban…' : 'Tawarkan remis'}
                </button>
                <button type="button" className="cg-btn is-danger" disabled={!o.playing || o.busy} onClick={() => setConfirm('resign')}><Flag className="size-4" aria-hidden="true" /> Menyerah</button>
              </>
            )}
          </section>
        </aside>
      </main>
    </>
  )
}

export default function ChessRoomPage() {
  const { code: raw = '' } = useParams()
  const code = normalizeCode(raw)
  const navigate = useNavigate()
  const o = useOnlineChess(code)
  const theme = useBoardTheme()
  const view = useCameraView()
  const rootRef = useRef(null)
  useChessSounds()

  const toLobby = () => navigate('/chess')
  const leave = async () => {
    if (document.fullscreenElement) document.exitFullscreen?.()
    if (o.snapshot?.member) await o.run('chess_leave')
    navigate('/chess')
  }
  const s = o.snapshot
  const plain = (title, text) => (
    <>
      <TopBar rootRef={rootRef} theme={theme} view={view} onBack={toLobby} onFlip={() => {}} subtitle="Online" />
      <Panel>
        <p className="cg-heading">Room {code}</p>
        <h1 className="cg-card-title cg-serif">{title}</h1>
        <p className="cg-muted">{text}</p>
        <button type="button" className="cg-btn is-primary is-wide" onClick={toLobby}>Ke halaman Chess</button>
      </Panel>
    </>
  )

  let body
  if (!s) {
    body = o.loadError
      ? plain('Belum tersambung', o.loadError)
      : (
        <>
          <TopBar rootRef={rootRef} theme={theme} view={view} onBack={toLobby} onFlip={() => {}} subtitle="Online" />
          <Panel><p className="cg-muted" role="status">Menghubungkan ke room {code}…</p></Panel>
        </>
      )
  } else if (!s.exists) body = plain('Room tidak ditemukan', 'Kodenya mungkin salah, atau room sudah ditutup karena semua pemain keluar.')
  else if (s.gameId && s.gameId !== 'chess') body = plain('Bukan room Chess', 'Kode ini milik room FlippyCards. Buka lewat halaman FlippyCards.')
  else if (!s.member) {
    body = (
      <>
        <TopBar rootRef={rootRef} theme={theme} view={view} onBack={toLobby} onFlip={() => {}} subtitle="Online" />
        <Panel><JoinForm code={code} full={s.full} status={s.status} onJoined={o.refresh} /></Panel>
      </>
    )
  } else if (s.room.status === 'lobby') {
    body = (
      <>
        <TopBar rootRef={rootRef} theme={theme} view={view} onBack={leave} onFlip={() => {}} subtitle={`Room ${code}`} />
        <Lobby o={o} code={code} onLeave={leave} />
      </>
    )
  } else {
    body = <OnlineGame key={s.game.round} o={o} code={code} rootRef={rootRef} theme={theme} view={view} onLeave={leave} />
  }

  return <div ref={rootRef} className="cg-root" data-board={theme}>{body}</div>
}
