// Akar VOIDBOUND: mesin layar. Satu rute (/voidbound) dengan layar internal.
// Alur main: menu → karakter → arena → persiapan → game (intro → bermain → game over) → menu / main lagi.
// Mesin three.js baru dimuat saat layar game dibuka.
import { lazy, Suspense, useEffect, useReducer } from 'react'
import { voidAudio } from './audio/engine'
import { SCREENS } from './screens'
import { Arenas } from './ui/Arenas'
import { Characters } from './ui/Characters'
import { Credits } from './ui/Credits'
import { MainMenu } from './ui/MainMenu'
import { MenuScene } from './ui/MenuScene'
import { Prepare } from './ui/Prepare'
import { Records } from './ui/Records'
import { ScreenFrame } from './ui/ScreenFrame'
import { Settings } from './ui/Settings'
import { Tutorial } from './ui/Tutorial'
import './voidbound.css'
import './voidbound-screens.css'

const GameScreen = lazy(() => import('./ui/GameScreen'))

// tumpukan layar: [ 'menu', 'characters', ... ]; `from` mengingat tombol menu asal untuk fokus kembali
const initial = { stack: ['menu'], from: null }
function navigate(state, action) {
  switch (action.type) {
    case 'open':
      return SCREENS.includes(action.screen)
        ? { stack: [...state.stack, action.screen], from: state.stack.length === 1 ? (action.from ?? action.screen) : state.from }
        : state
    case 'back':
      return state.stack.length > 1 ? { stack: state.stack.slice(0, -1), from: state.from } : state
    case 'menu':
      return { stack: ['menu'], from: state.from }
    default:
      return state
  }
}

export default function VoidboundApp() {
  const [state, dispatch] = useReducer(navigate, initial)
  const current = state.stack.at(-1)
  const open = (screen) => dispatch({ type: 'open', screen })
  const back = () => dispatch({ type: 'back' })

  // audio VOIDBOUND hidup selama halaman ini; musik menu di semua layar selain permainan
  useEffect(() => {
    voidAudio.enter()
    return () => voidAudio.leave()
  }, [])
  useEffect(() => {
    if (current !== 'game') voidAudio.music('menu')
  }, [current])
  // satu pendengar untuk bunyi semua tombol; data-sfx mengganti jenisnya ('none' = diam)
  const clickSound = (event) => {
    const button = event.target.closest?.('button, a, summary, input[type="checkbox"]')
    if (!button || button.disabled) return
    const name = button.dataset.sfx ?? 'click'
    if (name !== 'none') voidAudio.play(name)
  }

  // Esc = kembali satu layar. Tidak berlaku saat bermain: di sana Esc membuka menu pause.
  useEffect(() => {
    if (current === 'menu' || current === 'game') return undefined
    const onKey = (event) => {
      if (event.key === 'Escape') dispatch({ type: 'back' })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [current])

  return (
    <main className="vb-world" data-screen={current} onClickCapture={clickSound}>
      {/* latar menu tidak dianimasikan di belakang arena */}
      {current !== 'game' && <MenuScene />}
      {current === 'menu' && (
        <MainMenu
          // PLAY memulai alur main dari pemilihan karakter
          onOpen={(id) => dispatch({ type: 'open', screen: id === 'play' ? 'characters' : id, from: id })}
          focusId={state.from}
        />
      )}
      {current === 'characters' && <Characters onBack={back} onNext={() => open('arena')} />}
      {current === 'arena' && <Arenas onBack={back} onNext={() => open('prepare')} />}
      {current === 'prepare' && <Prepare onBack={back} onEnter={() => open('game')} />}
      {current === 'game' && (
        <Suspense fallback={<p role="status" className="vb-loading">Opening the shrine…</p>}>
          <GameScreen onExit={() => dispatch({ type: 'menu' })} />
        </Suspense>
      )}
      {current === 'tutorial' && <Tutorial onBack={back} />}
      {current === 'settings' && (
        <ScreenFrame title="SETTINGS" eyebrow="VOIDBOUND" onBack={back}>
          <Settings />
        </ScreenFrame>
      )}
      {current === 'credits' && <Credits onBack={back} />}
      {current === 'records' && <Records onBack={back} />}
    </main>
  )
}
