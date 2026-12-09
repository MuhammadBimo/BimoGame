// Pengaturan VOIDBOUND. Dipakai di menu utama dan di menu pause. Semua perubahan langsung tersimpan.
import { useEffect, useState } from 'react'
import { clearVoidboundData, DEFAULT_KEYS, GRAPHICS, isBindable, KEY_ACTIONS, PARTICLES } from '../save/storage'
import { useVoidboundSettings } from '../save/useSettings'
import { keyLabel } from './keyLabel'
import { useFullscreen } from './useFullscreen'

const TABS = [
  ['audio', 'Audio'],
  ['graphics', 'Graphics'],
  ['controls', 'Controls'],
  ['gameplay', 'Gameplay'],
  ['display', 'Display'],
  ['data', 'Data'],
]
const LEVEL = { auto: 'Auto', low: 'Low', medium: 'Medium', high: 'High' }
const ACTION = { up: 'Gerak ke atas', down: 'Gerak ke bawah', left: 'Gerak ke kiri', right: 'Gerak ke kanan', dash: 'Dash', ult: 'Black Hole', pause: 'Pause' }
const pct = (v) => `${Math.round(v * 100)}%`

function Slider({ label, value, min = 0, max = 1, step = 0.05, format = pct, onChange }) {
  return (
    <label className="vb-row">
      <span>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
      <output>{format(value)}</output>
    </label>
  )
}

function Choice({ label, value, options, onChange }) {
  return (
    <div className="vb-row" role="group" aria-label={label}>
      <span>{label}</span>
      <span className="vb-seg">
        {options.map(([id, text]) => (
          <button key={String(id)} type="button" aria-pressed={value === id} onClick={() => onChange(id)}>{text}</button>
        ))}
      </span>
    </div>
  )
}

const Switch = (props) => <Choice {...props} options={[[true, 'Nyala'], [false, 'Mati']]} />

function Keys({ keys, save }) {
  const [waiting, setWaiting] = useState(null)
  const [note, setNote] = useState('')

  useEffect(() => {
    if (!waiting) return undefined
    const onKey = (event) => {
      event.preventDefault()
      event.stopPropagation()
      if (event.code === 'Escape') {
        setWaiting(null)
        return
      }
      if (!isBindable(event.code)) {
        setNote('Tombol itu tidak bisa dipakai.')
        return
      }
      // tombol sudah dipakai aksi lain: tukar, supaya tidak pernah ada dua aksi di satu tombol
      const other = KEY_ACTIONS.find((a) => a !== waiting && keys[a] === event.code)
      const next = { ...keys, [waiting]: event.code }
      if (other) next[other] = keys[waiting]
      save({ keys: next })
      setNote(other ? `${ACTION[other]} sekarang memakai ${keyLabel(next[other])}.` : '')
      setWaiting(null)
    }
    // fase capture: Esc & tombol lain tidak diteruskan ke layar di belakangnya
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [waiting, keys, save])

  return (
    <>
      <h3 className="vb-sub">Keyboard</h3>
      {KEY_ACTIONS.map((action) => (
        <div key={action} className="vb-row">
          <span>{ACTION[action]}</span>
          <button type="button" className="vb-key" data-action={action} aria-pressed={waiting === action} onClick={() => setWaiting(waiting === action ? null : action)}>
            {waiting === action ? 'Tekan tombol…' : keyLabel(keys[action])}
          </button>
        </div>
      ))}
      <p className="vb-note" role="status">{note || 'Panah selalu bisa untuk bergerak. Esc selalu membuka pause.'}</p>
      <button type="button" className="vb-link" onClick={() => save({ keys: { ...DEFAULT_KEYS } })}>Kembalikan tombol bawaan</button>
    </>
  )
}

function ResetData() {
  const [state, setState] = useState('idle')
  return (
    <>
      <p className="vb-note">Riwayat run, statistik, progres tutorial, dan pengaturan VOIDBOUND disimpan di perangkat ini. Data game lain tidak ikut.</p>
      {state === 'confirm' ? (
        <div className="vb-confirm" role="alertdialog" aria-label="Konfirmasi hapus data">
          <p>Hapus semua data VOIDBOUND? Tindakan ini tidak bisa dibatalkan.</p>
          <button
            type="button"
            className="vb-btn is-danger"
            onClick={() => {
              clearVoidboundData()
              setState('done')
            }}
          >
            YA, HAPUS
          </button>
          <button type="button" className="vb-btn" onClick={() => setState('idle')}>BATAL</button>
        </div>
      ) : (
        <button type="button" className="vb-btn is-danger" onClick={() => setState('confirm')}>RESET GAME DATA</button>
      )}
      {state === 'done' && <p className="vb-note" role="status">Data VOIDBOUND sudah dihapus.</p>}
    </>
  )
}

export function Settings({ inRun = false }) {
  const { settings: s, graphics, save } = useVoidboundSettings()
  const [tab, setTab] = useState('audio')
  const fullscreen = useFullscreen()
  const tabs = inRun ? TABS.filter(([id]) => id !== 'data') : TABS

  return (
    <div className="vb-settings">
      <div className="vb-tabs" role="tablist" aria-label="Kategori pengaturan">
        {tabs.map(([id, label]) => (
          <button key={id} type="button" role="tab" id={`vb-tab-${id}`} aria-selected={tab === id} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>
      <div className="vb-tabpanel" role="tabpanel" aria-labelledby={`vb-tab-${tab}`}>
        {tab === 'audio' && (
          <>
            <Slider label="Master Volume" value={s.master} onChange={(master) => save({ master })} />
            <Slider label="Music Volume" value={s.music} onChange={(music) => save({ music })} />
            <Slider label="SFX Volume" value={s.sfx} onChange={(sfx) => save({ sfx })} />
            <p className="vb-note">Hanya untuk VOIDBOUND. Selama bermain di sini, BimoGame Radio dijeda dan menyala lagi saat kamu keluar.</p>
          </>
        )}
        {tab === 'graphics' && (
          <>
            <Choice label="Grafis" value={s.graphics} options={GRAPHICS.map((id) => [id, LEVEL[id]])} onChange={(v) => save({ graphics: v })} />
            <Choice label="Kualitas partikel" value={s.particles} options={PARTICLES.map((id) => [id, LEVEL[id]])} onChange={(particles) => save({ particles })} />
            <Switch label="Bayangan karakter" value={s.shadows} onChange={(shadows) => save({ shadows })} />
            <p className="vb-note">Dipakai sekarang: {LEVEL[graphics]}. Low menurunkan resolusi render; High menambah antialias. Tidak ada shadow map real-time di tingkat mana pun.</p>
          </>
        )}
        {tab === 'controls' && (
          <>
            <Keys keys={s.keys} save={save} />
            <h3 className="vb-sub">Layar sentuh</h3>
            <Slider label="Kepekaan joystick" value={s.joystick} min={0.6} max={1.8} step={0.1} onChange={(joystick) => save({ joystick })} />
            <Slider label="Ukuran tombol" value={s.buttonSize} min={0.8} max={1.3} onChange={(buttonSize) => save({ buttonSize })} />
            <Choice label="Posisi tombol" value={s.buttonSide} options={[['right', 'Kanan'], ['left', 'Kiri']]} onChange={(buttonSide) => save({ buttonSide })} />
            <Slider label="Naikkan tombol" value={s.buttonLift} onChange={(buttonLift) => save({ buttonLift })} />
          </>
        )}
        {tab === 'gameplay' && (
          <>
            <Switch label="Damage Numbers" value={s.damageNumbers} onChange={(damageNumbers) => save({ damageNumbers })} />
            <Switch label="Screen Shake" value={s.screenShake} onChange={(screenShake) => save({ screenShake })} />
            <Switch label="FPS Display" value={s.showFps} onChange={(showFps) => save({ showFps })} />
          </>
        )}
        {tab === 'display' && (
          <>
            {fullscreen.supported ? (
              <Choice label="Mode layar" value={fullscreen.active} options={[[false, 'Windowed'], [true, 'Fullscreen']]} onChange={(on) => on !== fullscreen.active && fullscreen.toggle()} />
            ) : (
              <p className="vb-note">Browser ini tidak mendukung layar penuh. Di iPhone, tambahkan situs ke Layar Utama untuk tampilan penuh.</p>
            )}
            <Slider label="Ukuran HUD" value={s.hudScale} min={0.85} max={1.2} onChange={(hudScale) => save({ hudScale })} />
          </>
        )}
        {tab === 'data' && <ResetData />}
      </div>
    </div>
  )
}
