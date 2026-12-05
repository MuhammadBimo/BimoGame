// Setup FlippyCards: pemain, mode (komputer / buat room / gabung), arena. Semua dalam satu layar.
import { BookOpen, Bot, Check, Dices, KeyRound, Play, Plus, Shuffle } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { ARENAS } from '@/arenas/index'
import { audioManager } from '@/audio/audioManager'
import { QUALITY_CHOICES, QUALITY_HINTS, QUALITY_LABELS, saveQuality, storedQuality } from '@/arenas/quality'
import { Avatar } from '@/components/art/Avatar'
import { LOOKS } from '@/components/art/looks'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { ArenaPicker } from '@/games/flippycards/ArenaPicker'
import { HowToPlay } from '@/games/flippycards/HowToPlay'
import { TURN_CHOICES } from '@/games/flippycards/rules'
import { BOT_NAMES, loadSetup, rollBots, saveSetup, saveSolo } from '@/games/flippycards/setup'
import { NeedAccount } from '@/components/NeedAccount'
import { normalizeCode, rpc, saveNickname } from '@/lib/rooms'
import { useAccount } from '@/lib/supabase/account'
import { fairPick, spin } from '@/lib/roulette'
import '@/games/flippycards/setup.css'

const MODES = [
  ['solo', 'Lawan komputer', 'Latihan santai melawan jelly komputer.', Bot],
  ['create', 'Buat room', 'Jadi host, bagikan kode ke teman.', Plus],
  ['join', 'Gabung room', 'Masukkan kode dari temanmu.', KeyRound],
]

/** Enam kotak kode room. Satu input asli (bisa tempel), kotak hanya tampilan. */
function CodeInput({ value, onChange }) {
  const [focus, setFocus] = useState(false)
  return (
    <label className="code-input">
      <span className="fc-label">Kode room dari temanmu</span>
      <span className="code-cells" aria-hidden="true">
        {Array.from({ length: 6 }, (_, i) => (
          <span key={i} className={`code-cell ${value[i] ? 'is-filled' : ''} ${focus && i === value.length ? 'is-active' : ''}`}>{value[i] ?? ''}</span>
        ))}
      </span>
      <input
        required
        minLength={6}
        maxLength={6}
        autoCapitalize="characters"
        autoComplete="off"
        spellCheck={false}
        inputMode="text"
        value={value}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        onChange={(e) => onChange(normalizeCode(e.target.value).slice(0, 6))}
        className="code-real"
      />
    </label>
  )
}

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
  const [mode, setMode] = useState(() => (['join', 'create'].includes(params.get('mode')) ? params.get('mode') : 'solo'))
  const account = useAccount()
  const [code, setCode] = useState(normalizeCode(params.get('code') ?? ''))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [rules, setRules] = useState(false)
  const [gfx, setGfx] = useState(storedQuality)
  const [arenaRoll, setArenaRoll] = useState(0)
  const [lookSpin, setLookSpin] = useState(null) // indeks karakter yang disorot roulette
  const [picked, setPicked] = useState(0) // kunci animasi "terpilih"
  const stopSpin = useRef(null)
  useEffect(() => () => stopSpin.current?.(), [])
  const patch = (changes) => setSetup((s) => ({ ...s, ...changes }))
  const opponents = setup.bots.filter((bot) => bot.look !== setup.look).slice(0, setup.total - 1)
  const chip = (active) => ({ 'aria-pressed': active, className: 'fc-chip press' })
  const chooseLook = (look) => {
    patch({ look, bots: rollBots(look) })
    setPicked((n) => n + 1)
  }
  const rollLook = () => {
    const target = fairPick(LOOKS.length)
    stopSpin.current = spin({
      count: LOOKS.length,
      target,
      onStep: setLookSpin,
      onDone: () => {
        setLookSpin(null)
        chooseLook(target)
      },
    })
  }
  const rollArena = () => {
    patch({ arena: ARENAS[fairPick(ARENAS.length)].id })
    setArenaRoll((n) => n + 1)
  }

  const begin = async () => {
    setError('')
    saveNickname(setup.nickname)
    saveSetup(setup)
    if (mode === 'solo') {
      saveSolo({
        arena: setup.arena,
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
            <fieldset aria-labelledby="look-label" className={lookSpin !== null ? 'is-rolling' : ''}>
              <div className="look-head">
                <span id="look-label" className="fc-label">Karakter</span>
                <button type="button" disabled={lookSpin !== null} onClick={rollLook} className="look-roll press">
                  <Dices className={`size-4 ${lookSpin !== null ? 'animate-spin' : ''}`} aria-hidden="true" />Acak
                </button>
              </div>
              <div className="look-card" aria-live="polite">
                <Avatar key={`${picked}-${lookSpin ?? setup.look}`} name={LOOKS[lookSpin ?? setup.look].name} variant={lookSpin ?? setup.look} mood="happy" className={`look-card-art ${lookSpin === null && picked ? 'is-chosen' : ''}`} />
                <span>
                  <strong>{LOOKS[lookSpin ?? setup.look].name}</strong>
                  <small>{lookSpin !== null ? 'Mengundi…' : LOOKS[setup.look].trait}</small>
                </span>
              </div>
              <div className="fc-looks">
                {LOOKS.map((look, i) => {
                  const lit = lookSpin !== null ? lookSpin === i : i === setup.look
                  return (
                    <button
                      key={look.name}
                      type="button"
                      aria-pressed={lookSpin === null && i === setup.look}
                      aria-label={`Karakter ${look.name}`}
                      disabled={lookSpin !== null}
                      onClick={() => { audioManager.sfx('select'); chooseLook(i) }}
                      className={`fc-look press ${lit ? 'is-lit' : ''} ${lookSpin === null && i === setup.look && picked ? 'is-chosen' : ''}`}
                    >
                      <Avatar name={look.name} variant={i} mood={lit ? 'happy' : undefined} className="mx-auto w-full max-w-14" />
                    </button>
                  )
                })}
              </div>
            </fieldset>
          </section>

          <section aria-labelledby="fc-mode" className="fc-panel">
            <h2 id="fc-mode">Main</h2>
            <div className="mode-list" role="radiogroup" aria-label="Mode">
              {MODES.map(([id, label, hint, Icon]) => (
                <button key={id} type="button" role="radio" aria-checked={mode === id} onClick={() => { if (mode !== id) audioManager.sfx('select'); setMode(id) }} className={`mode-card mode-${id}`}>
                  <span className="mode-icon" aria-hidden="true"><Icon className="size-5" /></span>
                  <span className="mode-text">
                    <strong>{label}</strong>
                    <small>{hint}</small>
                  </span>
                  <span className="mode-check" aria-hidden="true"><Check className="size-3.5" strokeWidth={3.5} /></span>
                </button>
              ))}
            </div>

            <div key={mode} className="mode-settings">
            {mode === 'join' ? (
              <>
                <CodeInput value={code} onChange={setCode} />
                <p className="text-sm font-medium text-plum-500">Arena dan waktu giliran diatur oleh host.</p>
              </>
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
            </div>

            <div className="mt-auto flex flex-col items-stretch gap-2 pt-2">
              {mode !== 'solo' && account.ready && !account.member ? (
                <NeedAccount compact next={`/flippycards?mode=${mode}${mode === 'join' && code ? `&code=${code}` : ''}`} />
              ) : (
                <Button size="lg" variant="matcha" icon={action[1]} disabled={busy || (mode !== 'solo' && !account.ready) || (mode === 'join' && code.length < 6)} onClick={begin}>
                  {busy ? 'Menghubungkan…' : action[0]}
                </Button>
              )}
              {error && <p role="alert" className="rounded-2xl bg-sakura-100 p-2 text-sm font-extrabold">{error}</p>}
            </div>
          </section>

          <section aria-labelledby="fc-arena" className="fc-panel fc-panel-arena">
            <h2 id="fc-arena">Arena</h2>
            {mode === 'join' ? (
              <p className="font-extrabold">Kamu akan bermain di arena pilihan host.</p>
            ) : (
              <ArenaPicker value={setup.arena} rollKey={arenaRoll} onChange={(arena) => patch({ arena })} onRandom={rollArena} />
            )}
            <fieldset>
              <legend className="fc-label mb-1">Kualitas grafis</legend>
              <div className="fc-chips">
                {QUALITY_CHOICES.map((value) => (
                  <button key={value} type="button" {...chip(gfx === value)} onClick={() => { setGfx(value); saveQuality(value) }}>
                    {QUALITY_LABELS[value]}
                  </button>
                ))}
              </div>
              <p className="mt-1 text-xs font-medium text-plum-500">{QUALITY_HINTS[gfx]}</p>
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
