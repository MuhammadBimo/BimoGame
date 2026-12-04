// Papan catur: 3D (three.js) bila memungkinkan, papan 2D dengan gambar bidak sebagai cadangan
// (grafis "Efek dikurangi", WebGL tidak ada, atau konteks WebGL hilang). Keduanya memakai props yang sama.
import { useEffect, useRef, useState } from 'react'
import { boardTheme } from './boardThemes'
import { PieceSprite } from './PieceSprite'
import { COLOR_NAMES, PIECE_NAMES } from './rules'
import { createChessScene, webglAvailable } from './scene3d'

let webgl = null
const hasWebgl = () => (webgl ??= webglAvailable())

const FILES = 'abcdefgh'
const sqName = (f, r) => FILES[f] + (r + 1)

/** Pindah kursor keyboard; "atas" selalu ke arah lawan. */
function stepCursor(cursor, key, orientation) {
  const dir = orientation === 'w' ? 1 : -1
  let f = FILES.indexOf(cursor[0])
  let r = Number(cursor[1]) - 1
  if (key === 'ArrowUp') r += dir
  if (key === 'ArrowDown') r -= dir
  if (key === 'ArrowRight') f += dir
  if (key === 'ArrowLeft') f -= dir
  return sqName(Math.min(7, Math.max(0, f)), Math.min(7, Math.max(0, r)))
}

function useKeyboard({ orientation, onSquare }) {
  const [cursor, setCursor] = useState(null)
  const onKeyDown = (e) => {
    if (e.key.startsWith('Arrow')) {
      e.preventDefault()
      setCursor((c) => stepCursor(c ?? (orientation === 'w' ? 'e2' : 'e7'), e.key, orientation))
    } else if ((e.key === 'Enter' || e.key === ' ') && cursor) {
      e.preventDefault()
      onSquare(cursor)
    }
  }
  return { cursor, setCursor, onKeyDown }
}

function describe(rows, sq) {
  if (!sq) return ''
  const cell = rows[8 - Number(sq[1])][FILES.indexOf(sq[0])]
  return cell ? `${sq}: ${PIECE_NAMES[cell.type]} ${COLOR_NAMES[cell.color].toLowerCase()}` : `${sq}: kosong`
}

const HELP = 'Papan catur. Tombol panah memindah kursor, Enter atau spasi memilih dan menjalankan bidak.'

function Board3D({ rows, fen, lastMove, marks, orientation, quality, theme, view, canHover, onSquare, fallen, overlay, onFail, onReady }) {
  const wrap = useRef(null)
  const canvasRef = useRef(null)
  const sceneRef = useRef(null)
  const shown = useRef(null)
  const latest = useRef({ rows, fen, orientation })
  const [hover, setHover] = useState(null)
  const [points, setPoints] = useState({})
  const [size, setSize] = useState(0)
  const [ready, setReady] = useState(false)
  const keys = useKeyboard({ orientation, onSquare })

  useEffect(() => {
    latest.current = { rows, fen, orientation, theme, view, marks: { ...marks, cursor: keys.cursor }, fallen }
  })

  // satu scene per tingkat kualitas; dibuat setelah frame pertama supaya bar & panel tampil duluan
  useEffect(() => {
    let scene = null
    let observer = null
    let alive = true
    const create = () => {
      if (!alive) return
      try {
        scene = createChessScene(canvasRef.current, { quality, orientation: latest.current.orientation, theme: latest.current.theme, view: latest.current.view, onHover: setHover, onLost: onFail, onReady: () => { if (!alive) return; setReady(true); onReady?.() } })
      } catch {
        onFail()
        return
      }
      const now = latest.current
      sceneRef.current = scene
      scene.setPosition(now.rows)
      scene.setMarks(now.marks)
      if (now.fallen) scene.setFallen(now.fallen)
      shown.current = now.fen
      observer = new ResizeObserver(([entry]) => {
        const { width, height } = entry.contentRect
        scene.resize(width, height)
        setSize((n) => n + 1)
      })
      observer.observe(wrap.current)
    }
    const frame = requestAnimationFrame(() => setTimeout(create, 0))
    return () => {
      alive = false
      cancelAnimationFrame(frame)
      observer?.disconnect()
      scene?.dispose()
      sceneRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quality])

  useEffect(() => {
    sceneRef.current?.setOrientation(orientation)
  }, [orientation])

  useEffect(() => {
    sceneRef.current?.setTheme(theme)
  }, [theme])

  // ganti sudut kamera; posisi label CHECK/promosi dihitung ulang setelah transisi selesai
  useEffect(() => {
    const scene = sceneRef.current
    if (!scene) return undefined
    scene.setView(view)
    const t = setTimeout(() => setSize((n) => n + 1), 600)
    return () => clearTimeout(t)
  }, [view])

  useEffect(() => {
    const scene = sceneRef.current
    if (!scene || shown.current === fen) return
    if (lastMove && lastMove.after === fen && lastMove.before === shown.current) scene.playMove(lastMove, rows)
    else scene.setPosition(rows)
    shown.current = fen
  }, [fen, rows, lastMove])

  useEffect(() => {
    sceneRef.current?.setMarks({ ...marks, cursor: keys.cursor })
  }, [marks, keys.cursor])

  const hoverable = hover && canHover(hover) ? hover : null
  useEffect(() => {
    sceneRef.current?.setHover(hoverable)
  }, [hoverable])

  useEffect(() => {
    sceneRef.current?.setFallen(fallen)
  }, [fallen])

  // titik layar untuk label CHECK dan pilihan promosi
  useEffect(() => {
    const scene = sceneRef.current
    if (!scene) return
    setPoints({
      check: marks.check ? scene.project(marks.check, 1.75) : null,
      promo: marks.promo ? scene.project(marks.promo, 0) : null,
    })
  }, [marks.check, marks.promo, size, orientation])

  return (
    <div
      ref={wrap}
      className={`board-3d ${hoverable ? 'is-pointing' : ''} ${ready ? 'is-ready' : ''}`}
      tabIndex={0}
      role="application"
      aria-label={HELP}
      onKeyDown={keys.onKeyDown}
      onBlur={() => keys.setCursor(null)}
    >
      <canvas key={quality} ref={canvasRef} onClick={(e) => onSquare(sceneRef.current?.pick(e.clientX, e.clientY) ?? null)} />
      <p className="sr-only" aria-live="polite">{describe(rows, keys.cursor)}</p>
      {overlay?.(points)}
    </div>
  )
}

function Board2D({ rows, marks, orientation, theme, canHover, onSquare, fallen, overlay, onReady }) {
  const wrap = useRef(null)
  const [box, setBox] = useState(0)
  const keys = useKeyboard({ orientation, onSquare })
  useEffect(() => {
    onReady?.()
    // sekali saat papan 2D muncul
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setBox(entry.contentRect.width))
    observer.observe(wrap.current)
    return () => observer.disconnect()
  }, [])
  const order = [...Array(8).keys()]
  const ranks = orientation === 'w' ? [...order].reverse() : order
  const files = orientation === 'w' ? order : [...order].reverse()
  const at = (sq, lift = 0) => {
    if (!sq) return null
    const col = files.indexOf(FILES.indexOf(sq[0]))
    const row = ranks.indexOf(Number(sq[1]) - 1)
    const cell = box / 8
    return { x: (col + 0.5) * cell, y: (row + 0.5) * cell - lift * cell * 0.9 }
  }
  const legal = new Set(marks.legal)
  const captures = new Set(marks.captures)
  const { swatch, inlay } = boardTheme(theme)
  const colors = { '--sq-light': swatch.light, '--sq-dark': swatch.dark, '--sq-frame': swatch.frame, '--sq-inlay': inlay }
  return (
    <div ref={wrap} className="board-2d" style={colors} data-silent role="grid" aria-label="Papan catur" onKeyDown={keys.onKeyDown}>
      {ranks.map((r) => (
        <div role="row" key={r} className="contents">
          {files.map((f) => {
            const sq = sqName(f, r)
            const cell = rows[7 - r][f]
            const cls = [
              (f + r) % 2 ? 'is-light' : 'is-dark',
              marks.last?.includes(sq) && 'is-last',
              marks.selected === sq && 'is-selected',
              marks.check === sq && 'is-check',
              marks.promo === sq && 'is-promo',
              keys.cursor === sq && 'is-cursor',
              canHover(sq) && 'is-mine',
            ].filter(Boolean).join(' ')
            return (
              <button
                key={sq}
                type="button"
                role="gridcell"
                className={`sq ${cls}`}
                aria-label={describe(rows, sq)}
                aria-selected={marks.selected === sq}
                onClick={() => onSquare(sq)}
                onFocus={() => keys.setCursor(sq)}
              >
                {f === files[0] && <span className="sq-rank">{r + 1}</span>}
                {r === ranks[7] && <span className="sq-file">{FILES[f]}</span>}
                {cell && <PieceSprite color={cell.color} type={cell.type} className={fallen === sq ? 'is-fallen' : ''} />}
                {legal.has(sq) && <i className="sq-dot" />}
                {captures.has(sq) && <i className="sq-ring" />}
              </button>
            )
          })}
        </div>
      ))}
      {overlay?.({ check: at(marks.check, 0.75), promo: at(marks.promo) })}
    </div>
  )
}

export function ChessBoard(props) {
  const [failed, setFailed] = useState(false)
  const use3d = props.quality !== 'off' && !failed && hasWebgl()
  return use3d ? <Board3D key={props.quality} {...props} onFail={() => setFailed(true)} /> : <Board2D {...props} />
}
