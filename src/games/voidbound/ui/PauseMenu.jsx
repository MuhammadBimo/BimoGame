// Menu pause (RESUME / RESTART / SETTINGS / MAIN MENU) dan hitung mundur 3-2-1-GO sebelum lanjut.
// Selama menu atau hitung mundur, mesin tetap pause: tidak ada yang bergerak.
import { useEffect, useState } from 'react'
import { voidAudio } from '../audio/engine'
import { Settings } from './Settings'

const STEPS = ['3', '2', '1', 'GO']
export const COUNT_MS = 700

function Countdown({ onDone, onCancel }) {
  const [step, setStep] = useState(0)
  useEffect(() => {
    voidAudio.play(STEPS[step] === 'GO' ? 'go' : 'count')
    const timer = setTimeout(() => (step + 1 < STEPS.length ? setStep(step + 1) : onDone()), COUNT_MS)
    return () => clearTimeout(timer)
  }, [step, onDone])
  return (
    <div className="vb-countdown" role="dialog" aria-label="Hitung mundur">
      <p key={step} className="vb-count" aria-live="assertive">{STEPS[step]}</p>
      <button type="button" className="vb-btn" onClick={onCancel}>BATAL</button>
    </div>
  )
}

/** view: 'menu' | 'settings' | 'countdown' */
export function PauseMenu({ view, setView, onResume, onRestart, onExit }) {
  const [confirm, setConfirm] = useState(null) // 'restart' | 'exit': run berjalan akan hilang

  if (view === 'countdown') return <Countdown onDone={onResume} onCancel={() => setView('menu')} />

  return (
    <div className="vb-over vb-paused" role="dialog" aria-modal="true" aria-labelledby="vb-pause-title">
      <div className={`vb-over-panel${view === 'settings' ? ' is-wide' : ''}`}>
        <h2 id="vb-pause-title" className="vb-over-title">{view === 'settings' ? 'SETTINGS' : 'PAUSED'}</h2>
        {view === 'settings' ? (
          <>
            <Settings inRun />
            <button type="button" className="vb-btn" onClick={() => setView('menu')}>BACK</button>
          </>
        ) : confirm ? (
          <>
            <p className="vb-pause-hint">Run yang sedang berjalan akan hilang.</p>
            <div className="vb-pause-list">
              <button type="button" className="vb-btn is-danger" onClick={confirm === 'restart' ? onRestart : onExit}>
                {confirm === 'restart' ? 'YA, ULANG DARI AWAL' : 'YA, KE MAIN MENU'}
              </button>
              <button type="button" className="vb-btn" onClick={() => setConfirm(null)}>BATAL</button>
            </div>
          </>
        ) : (
          <>
            <div className="vb-pause-list">
              {/* eslint-disable-next-line jsx-a11y/no-autofocus */}
              <button type="button" className="vb-btn is-primary" autoFocus onClick={() => setView('countdown')}>RESUME</button>
              <button type="button" className="vb-btn" onClick={() => setConfirm('restart')}>RESTART</button>
              <button type="button" className="vb-btn" onClick={() => setView('settings')}>SETTINGS</button>
              <button type="button" className="vb-btn" onClick={() => setConfirm('exit')}>MAIN MENU</button>
            </div>
            <p className="vb-pause-hint">Equipment dan progres run tidak disimpan bila keluar.</p>
          </>
        )}
      </div>
    </div>
  )
}
