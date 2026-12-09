// Layar main: kanvas + intro + HUD + pilihan (level-up/peti/equipment) + pause + game over.
// Mesin dibuat sekali per run. RESTART / PLAY AGAIN = run baru (mesin lama dibuang bersih, kanvas baru).
// Mengubah grafis di tengah run hanya membangun ulang renderer; run tetap berjalan.
import { useCallback, useEffect, useRef, useState } from 'react'
import { createAudioDirector } from '../audio/director'
import { voidAudio } from '../audio/engine'
import { createGame } from '../engine/Game'
import { renderOptions } from '../engine/quality'
import { useVoidboundSettings } from '../save/useSettings'
import { describeItem, rarityOf } from '../sim/items'
import { ChoiceOverlay } from './ChoiceOverlay'
import { GameOver } from './GameOver'
import { Hud } from './Hud'
import { ItemIcon } from './ItemIcon'
import { keyLabel } from './keyLabel'
import { PauseMenu } from './PauseMenu'
import { TouchControls } from './TouchControls'
import { createUltFeel, stopVibration } from './ultFeel'

const debugEnabled = () => typeof location !== 'undefined' && new URLSearchParams(location.search).has('vbdebug')
const PAUSABLE = ['play', 'intro', 'chest-opening']

export default function GameScreen({ onExit }) {
  const { settings, graphics } = useVoidboundSettings()
  const [runId, setRunId] = useState(0)
  const [choice, setChoice] = useState(null)
  const [over, setOver] = useState(null)
  const [pause, setPauseView] = useState(null) // null | 'menu' | 'settings' | 'countdown'
  const [intro, setIntro] = useState(true)
  const [loot, setLoot] = useState(null)
  const [error, setError] = useState(null)
  const [rotateDismissed, setRotateDismissed] = useState(false)
  const rootRef = useRef(null)
  const hostRef = useRef(null)
  const gameRef = useRef(null)
  const canvasRef = useRef(null)
  const hudRef = useRef(null)
  const statsRef = useRef(null)
  const zoneRef = useRef(null)
  const announceRef = useRef(null)
  // mesin membaca setelan terbaru lewat ref: mengubah setelan tidak mengulang run
  const live = useRef({ settings, graphics })
  useEffect(() => {
    live.current = { settings, graphics }
    gameRef.current?.input.setBindings(settings.keys)
  }, [settings, graphics])

  // banner tampil ±3 detik; disembunyikan timer (bukan animasi) supaya juga bekerja tanpa animasi
  const banner = (el, text) => {
    if (!el) return
    clearTimeout(el.vbTimer)
    el.textContent = text
    el.classList.toggle('is-show', Boolean(text))
    if (text) el.vbTimer = setTimeout(() => el.classList.remove('is-show'), 3000)
  }

  // kanvas baru setiap renderer dibuat: konteks WebGL yang sudah dilepas tidak bisa dipakai lagi
  const mountCanvas = useCallback(() => {
    const canvas = document.createElement('canvas')
    canvas.className = 'vb-canvas'
    canvas.setAttribute('aria-label', 'The Abyssal Shrine')
    const onLost = (event) => {
      event.preventDefault()
      setError('Koneksi ke kartu grafis terputus. Kembali ke menu lalu masuk lagi.')
    }
    canvas.addEventListener('webglcontextlost', onLost)
    canvas.vbRemove = () => {
      canvas.removeEventListener('webglcontextlost', onLost)
      canvas.remove()
    }
    hostRef.current.append(canvas)
    return canvas
  }, [])

  useEffect(() => {
    const root = rootRef.current
    let game = null
    let frame = 0
    // menyiapkan model & shader butuh waktu saat pertama kali: biarkan layar tunggu tergambar dulu
    const start = () => {
      const canvas = mountCanvas()
      canvasRef.current = canvas
      const { settings: s, graphics: g } = live.current
      const sound = createAudioDirector()
      const ultFeel = createUltFeel(root, () => live.current.settings.screenShake)
      voidAudio.setPaused(false)
      try {
        game = createGame({
          canvas,
          quality: g,
          particles: s.particles,
          shadows: s.shadows,
          keys: s.keys,
          intro: true,
          shake: () => live.current.settings.screenShake,
          damageNumbers: () => live.current.settings.damageNumbers,
          debug: debugEnabled(),
          onStats(st) {
            const el = statsRef.current
            if (!el) return
            el.dataset.fps = st.fps.toFixed(1)
            el.dataset.worst = st.worstMs.toFixed(1)
            el.dataset.pos = `${st.x.toFixed(2)},${st.z.toFixed(2)}`
            el.dataset.state = st.state
            el.textContent = `${st.fps.toFixed(0)} FPS · ${st.avgMs.toFixed(1)} ms (max ${st.worstMs.toFixed(0)})\n${st.quality.toUpperCase()} · ${st.pixelRatio.toFixed(2)}x · ${st.calls} calls · ${(st.triangles / 1000).toFixed(1)}k tris\n${st.enemies} enemies · ${st.bullets} bullets · ${st.orbs} orbs`
          },
          onHud: (h) => hudRef.current?.update(h),
          onZone: (zone) => banner(zoneRef.current, zone ? zone.name : ''),
          onAnnounce: (text) => banner(announceRef.current, text),
          onLoot: (item) => setLoot({ ...item, at: performance.now() }),
          onIntroEnd: () => setIntro(false),
          onHurt() {
            const el = rootRef.current
            if (!el) return
            delete el.dataset.hurt
            void el.offsetWidth
            el.dataset.hurt = ''
          },
          onChoice: (c) => setChoice(c),
          onFrame: (run, dt) => {
            sound.frame(run, dt)
            ultFeel.frame(run)
          },
          // atribut data, bukan class: React menulis ulang className setiap status layar berubah
          onReady: () => (root.dataset.live = ''),
          onGameOver: (r) => setOver(r),
        })
      } catch (err) {
        console.error(err)
        canvas.vbRemove()
        setError('Grafis 3D (WebGL) tidak tersedia di perangkat atau browser ini.')
        return
      }
      gameRef.current = game
    }
    frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(start)
    })
    return () => {
      cancelAnimationFrame(frame)
      voidAudio.setPaused(false)
      stopVibration()
      delete root.dataset.ult
      if (!game) return
      canvasRef.current?.vbRemove()
      game.dispose()
      gameRef.current = null
      delete root.dataset.live
      delete root.dataset.hurt
    }
  }, [runId, mountCanvas])

  // setelan grafis diterapkan langsung ke renderer
  useEffect(() => {
    const game = gameRef.current
    if (!game) return
    const want = renderOptions(graphics, settings.particles, settings.shadows)
    const have = game.graphics()
    if (have.id === want.id && have.particles === want.particles && have.shadows === want.shadows) return
    const old = canvasRef.current
    const canvas = mountCanvas()
    canvasRef.current = canvas
    old.vbRemove() // lepas pendengar dulu: membuang renderer lama memang memutus konteksnya
    game.setGraphics(canvas, graphics, settings.particles, settings.shadows)
  }, [graphics, settings.particles, settings.shadows, mountCanvas])

  const setPause = useCallback((view) => {
    const game = gameRef.current
    if (!game || (view && !game.paused && !PAUSABLE.includes(game.state()))) return
    if (Boolean(view) !== game.paused) {
      voidAudio.setPaused(Boolean(view))
      if (view) stopVibration()
      voidAudio.play(view ? 'pause' : 'resume')
    }
    game.setPaused(Boolean(view))
    setPauseView(view)
  }, [])
  const resume = useCallback(() => setPause(null), [setPause])

  // pause: Esc / tombol pause; saat intro Esc/Enter/Space melewati cinematic; tab disembunyikan = pause
  useEffect(() => {
    const onKey = (event) => {
      if (choice || over || event.repeat) return
      const isPause = event.code === 'Escape' || event.code === live.current.settings.keys.pause
      if (!pause && gameRef.current?.state() === 'intro') {
        if (event.code === 'Escape' || event.code === 'Enter' || event.code === 'Space') {
          event.preventDefault()
          gameRef.current.skipIntro()
        }
        return
      }
      if (!isPause) return
      event.preventDefault()
      if (!pause) setPause('menu')
      else setPause(pause === 'menu' ? 'countdown' : 'menu')
    }
    const onHidden = () => {
      if (document.hidden) setPause('menu')
    }
    window.addEventListener('keydown', onKey)
    document.addEventListener('visibilitychange', onHidden)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('visibilitychange', onHidden)
    }
  }, [choice, over, pause, setPause])

  useEffect(() => {
    if (!loot) return undefined
    const timer = setTimeout(() => setLoot(null), 3800)
    return () => clearTimeout(timer)
  }, [loot])

  const pick = useCallback((id) => {
    if (gameRef.current?.choose(id)) {
      voidAudio.play('upgrade')
      setChoice(null)
    }
  }, [])

  const restart = () => {
    setOver(null)
    setChoice(null)
    setPauseView(null)
    setLoot(null)
    setIntro(true)
    setRunId((n) => n + 1)
  }

  const lootInfo = loot && describeItem(loot)

  return (
    <div
      ref={rootRef}
      className={`vb-game is-${settings.buttonSide}${intro ? ' is-intro' : ''}${pause ? ' is-paused' : ''}`}
      style={{ '--vb-btn': settings.buttonSize, '--vb-lift': settings.buttonLift, '--vb-hud-scale': settings.hudScale }}
      onContextMenu={(event) => event.preventDefault()}
    >
      <div ref={hostRef} className="vb-canvas-host" />
      <div className="vb-ultfx" aria-hidden="true" />
      <div className="vb-hurt" aria-hidden="true" />
      {!error && <p className="vb-wait" role="status">Membuka kuil…</p>}

      <TouchControls gameRef={gameRef} sensitivity={settings.joystick} />

      <Hud
        key={runId}
        apiRef={hudRef}
        onDash={() => gameRef.current?.input.pressDash()}
        onUlt={() => gameRef.current?.input.pressUlt()}
        onPause={() => setPause('menu')}
        ultKey={keyLabel(settings.keys.ult)}
      />
      <p ref={zoneRef} className="vb-zone" aria-live="polite" />
      <p ref={announceRef} className="vb-announce" aria-live="assertive" />

      {lootInfo && (
        <div key={loot.at} className={`vb-loot r-${loot.rarity}`} style={{ '--rarity': rarityOf(loot.rarity).color }} role="status">
          <ItemIcon id={loot.id} />
          <p>
            <b>{lootInfo.name}</b>
            <span>{rarityOf(loot.rarity).name}{loot.status === 'upgraded' ? ' · ditingkatkan' : ''}</span>
          </p>
          <p className="vb-loot-desc">{lootInfo.desc}</p>
        </div>
      )}

      {intro && !error && (
        <div className="vb-intro">
          <span className="vb-intro-bar" aria-hidden="true" />
          <span className="vb-intro-bar is-bottom" aria-hidden="true" />
          <p className="vb-intro-title">THE ABYSSAL SHRINE</p>
          <button type="button" className="vb-btn vb-skip" onClick={() => gameRef.current?.skipIntro()}>SKIP ›</button>
        </div>
      )}

      <pre ref={statsRef} className="vb-dev vb-dev-stats" hidden={!settings.showFps}>…</pre>

      {choice && <ChoiceOverlay key={`${runId}-${choice.kind}`} choice={choice} onPick={pick} />}

      {pause && !choice && !over && <PauseMenu view={pause} setView={setPause} onResume={resume} onRestart={restart} onExit={onExit} />}

      {over && <GameOver result={over} onAgain={restart} onMenu={onExit} />}

      {!rotateDismissed && (
        <div className="vb-rotate" role="dialog" aria-label="Putar perangkat">
          <p>Putar HP ke posisi <strong>landscape</strong> untuk pengalaman bermain terbaik.</p>
          <button type="button" onClick={() => setRotateDismissed(true)}>Tetap main</button>
        </div>
      )}

      {error && (
        <div className="vb-fail" role="alert">
          <p>{error}</p>
          <button type="button" onClick={onExit}>BACK TO MENU</button>
        </div>
      )}
    </div>
  )
}
