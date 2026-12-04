// Setup FlippyCards: pemain, mode (komputer / buat room / gabung), arena. Semua dalam satu layar.
import { BookOpen, Bot, KeyRound, Play, Plus, Shuffle } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { randomArena } from '@/arenas/index'
import { QUALITY_LABELS, saveQuality, storedQuality } from '@/arenas/quality'
import { Avatar } from '@/components/art/Avatar'
import { LOOKS } from '@/components/art/looks'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { ArenaPicker } from '@/games/flippycards/ArenaPicker'
import { HowToPlay } from '@/games/flippycards/HowToPlay'
import { TURN_CHOICES } from '@/games/flippycards/rules'
import { BOT_NAMES, loadSetup, rollBots, saveSetup, saveSolo } from '@/games/flippycards/setup'
import { normalizeCode, rpc, saveNickname } from '@/lib/rooms'
import '@/games/flippycards/setup.css'

const MODES = [
  ['solo', 'Lawan komputer', Bot],
  ['create', 'Buat room', Plus],
  ['join', 'Gabung', KeyRound],
]

// fungsi yang belum ada karena migration belum dijalankan: lewati tanpa menggagalkan
async function optional(name, args) {
  try {
    return await rpc(name, args)
  } catch (error) {
    if (!/Fungsi server belum ada/.test(error.message)) throw error
    return null
  }
}

export default function FlippyCardsPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [setup, setSetup] = useState(loadSetup)
  const [mode, setMode] = useState(params.get('mode') === 'join' ? 'join' : 'solo')
  const [code, setCode] = useState(normalizeCode(params.get('code') ?? ''))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [rules, setRules] = useState(false)
  const [gfx, setGfx] = useState(storedQuality)
  const patch = (changes) => setSetup((s) => ({ ...s, ...changes }))
  const opponents = setup.bots.filter((bot) => bot.look !== setup.look).slice(0, setup.total - 1)
  const chip = (active) => ({ 'aria-pressed': active, className: 'fc-chip press' })

  const begin = async () => {
    setError('')
    saveNickname(setup.nickname)
    saveSetup(setup)
    if (mode === 'solo') {
      saveSolo({
        arena: setup.arena === 'random' ? randomArena() : setup.arena,
        turnSeconds: setup.turnSeconds,
        players: [
          { id: 'you', nickname: setup.nickname.trim() || 'Kamu', look: setup.look },
          ...opponents.map((bot, i) => ({ id: `bot-${i}`, nickname: bot.name.trim() || BOT_NAMES[i], look: bot.look })),
        ],
      })
      navigate('/flippycards/main')
      return
    }
    setBusy(true)
    try {
      let room
      if (mode === 'create') {
        room = await rpc('create_room', { p_nickname: setup.nickname })
        await rpc('set_turn_seconds', { p_code: room, p_seconds: setup.turnSeconds })
        await optional('set_max_players', { p_code: room, p_max: setup.maxPlayers })
        await optional('set_arena', { p_code: room, p_arena: setup.arena })
      } else {
        room = await rpc('join_room', { p_code: code, p_nickname: setup.nickname })
      }
      // karakter bisa saja sudah dipakai orang lain; pilih ulang di lobby
      await rpc('set_look', { p_code: room, p_look: setup.look }).catch(() => {})
      navigate(`/room/${room}`)
    } catch (failure) {
      setError(failure.message)
      setBusy(false)
    }
  }

  const action = { solo: ['Mulai main', Play], create: ['Buat room', Plus], join: ['Gabung room', KeyRound] }[mode]

  return (
    <div className="fc-setup fc-world">
      <div className="mx-auto max-w-7xl">
        <div className="fc-head">
          <div className="flex items-center gap-4">
            <div>
              <h1 className="fc-title">FlippyCards</h1>
              <p className="font-extrabold">Cocokkan warna, angka, dan simbol. Habiskan kartumu duluan.</p>
            </div>
          </div>
          <Button variant="cream" size="sm" icon={BookOpen} onClick={() => setRules(true)}>Cara main</Button>
        </div>

        <div className="fc-panels">
          <section aria-labelledby="fc-you" className="fc-panel">
            <h2 id="fc-you">Kamu</h2>
            <label className="fc-label">
              Nama panggilan
              <input maxLength={20} autoComplete="nickname" value={setup.nickname} placeholder="Kamu" onChange={(e) => patch({ nickname: e.target.value })} className="field mt-1" />
            </label>
            <fieldset>
              <legend className="fc-label mb-1">Karakter: {LOOKS[setup.look].name} <span className="font-medium">· {LOOKS[setup.look].trait}</span></legend>
              <div className="fc-looks">
                {LOOKS.map((look, i) => (
                  <button key={look.name} type="button" aria-pressed={i === setup.look} aria-label={`Karakter ${look.name}`} onClick={() => patch({ look: i, bots: rollBots(i) })} className="fc-look press">
                    <Avatar name={look.name} variant={i} mood={i === setup.look ? 'happy' : undefined} className="mx-auto w-full max-w-14" />
                  </button>
                ))}
              </div>
            </fieldset>
          </section>

          <section aria-labelledby="fc-mode" className="fc-panel">
            <h2 id="fc-mode">Main</h2>
            <div className="fc-tabs" role="tablist" aria-label="Mode">
              {MODES.map(([id, label, Icon]) => (
                <button key={id} type="button" role="tab" aria-selected={mode === id} onClick={() => setMode(id)} className="fc-tab press inline-flex items-center justify-center gap-1">
                  <Icon className="size-4" aria-hidden="true" />{label}
                </button>
              ))}
            </div>

            {mode === 'join' ? (
              <label className="fc-label">
                Kode room dari temanmu
                <input required minLength={6} autoCapitalize="characters" autoComplete="off" spellCheck={false} value={code} onChange={(e) => setCode(normalizeCode(e.target.value))} className="field mt-1 text-center font-display !text-2xl tracking-[0.35em]" />
                <span className="mt-1 block font-medium">Arena dan waktu giliran diatur oleh host.</span>
              </label>
            ) : (
              <>
                <fieldset>
                  <legend className="fc-label mb-1">{mode === 'solo' ? 'Jumlah pemain, termasuk kamu' : 'Maksimal pemain di room'}</legend>
                  <div className="fc-chips">
                    {Array.from({ length: 9 }, (_, i) => i + 2).map((n) => {
                      const key = mode === 'solo' ? 'total' : 'maxPlayers'
                      return <button key={n} type="button" {...chip(setup[key] === n)} onClick={() => patch({ [key]: n })}>{n}</button>
                    })}
                  </div>
                </fieldset>
                <fieldset>
                  <legend className="fc-label mb-1">Waktu tiap giliran</legend>
                  <div className="fc-chips">
                    {TURN_CHOICES.map((s) => <button key={s} type="button" {...chip(setup.turnSeconds === s)} onClick={() => patch({ turnSeconds: s })}>{s} dtk</button>)}
                  </div>
                </fieldset>
                {mode === 'solo' && (
                  <details className="rounded-2xl bg-cream-100 p-2">
                    <summary className="fc-label cursor-pointer">Lawan: {opponents.map((b) => b.name).join(', ')}</summary>
                    <ul className="fc-bots mt-2">
                      {opponents.map((bot, i) => (
                        <li key={bot.look}>
                          <Avatar name={bot.name} variant={bot.look} className="size-9" />
                          <input maxLength={14} aria-label={`Nama lawan ${i + 1}`} value={bot.name} onChange={(e) => patch({ bots: setup.bots.map((b) => (b.look === bot.look ? { ...b, name: e.target.value } : b)) })} className="field" />
                        </li>
                      ))}
                    </ul>
                    <Button size="sm" variant="cream" icon={Shuffle} className="mt-2" onClick={() => patch({ bots: rollBots(setup.look) })}>Acak lawan</Button>
                  </details>
                )}
              </>
            )}

            <div className="mt-auto flex flex-col items-stretch gap-2 pt-2">
              <Button size="lg" variant="matcha" icon={action[1]} disabled={busy || (mode === 'join' && code.length < 6)} onClick={begin}>
                {busy ? 'Menghubungkan…' : action[0]}
              </Button>
              {error && <p role="alert" className="rounded-2xl bg-sakura-100 p-2 text-sm font-extrabold">{error}</p>}
            </div>
          </section>

          <section aria-labelledby="fc-arena" className="fc-panel fc-panel-arena">
            <h2 id="fc-arena">Arena</h2>
            {mode === 'join' ? (
              <p className="font-extrabold">Kamu akan bermain di arena pilihan host.</p>
            ) : (
              <ArenaPicker value={setup.arena} onChange={(arena) => patch({ arena })} />
            )}
            <fieldset>
              <legend className="fc-label mb-1">Grafik arena 3D</legend>
              <div className="fc-chips">
                {['auto', 'full', 'lite', 'off'].map((value) => (
                  <button key={value} type="button" {...chip(gfx === value)} onClick={() => { setGfx(value); saveQuality(value) }}>
                    {value === 'auto' ? 'Otomatis' : QUALITY_LABELS[value]}
                  </button>
                ))}
              </div>
            </fieldset>
          </section>
        </div>
      </div>

      <Modal open={rules} title="Cara main FlippyCards" onClose={() => setRules(false)} className="modal-wide fc-world">
        <div className="mt-3"><HowToPlay /></div>
        <div className="sticky -bottom-6 -mx-6 -mb-6 mt-4 flex justify-end border-t-2 border-cream-200 bg-cream-50 px-6 pb-4 pt-3">
          <Button size="sm" variant="matcha" onClick={() => setRules(false)}>Mengerti</Button>
        </div>
      </Modal>
    </div>
  )
}
