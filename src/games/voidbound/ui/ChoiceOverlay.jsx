// Pilihan yang menghentikan permainan: level-up, Boss Chest, konfirmasi Cursed Chest, dan ganti equipment
// saat slot penuh. Tombol baru aktif setelah jeda singkat, supaya Space/klik yang masih ditekan untuk dash
// tidak langsung memilih tanpa sengaja. Keyboard: angka, panah, Enter.
import { useEffect, useRef, useState } from 'react'
import { describeItem, rarityOf } from '../sim/items'
import { ItemIcon } from './ItemIcon'

const KIND = { skill: 'SKILL', stat: 'STAT', evolution: 'EVOLUTION', reward: 'REWARD', equipment: 'EQUIPMENT', cursed: 'RISK' }
const ARM_DELAY = 450 // ms

const HEAD = {
  level: ['Naik level — pilih satu peningkatan', 'LEVEL UP'],
  chest: ['Hadiah boss — pilih satu', 'BOSS CHEST'],
  cursed: ['Peti ini membawa kutukan', 'CURSED CHEST'],
  replace: ['Slot penuh — pilih equipment yang diganti, atau tinggalkan yang baru', 'EQUIPMENT FULL'],
}

function Synergy({ list }) {
  return list?.map((s) => (
    <span key={s.name} className="vb-card-synergy">
      {s.name}: bersama {s.partner}
    </span>
  ))
}

/** Satu equipment (kartu): dipakai untuk hadiah, item baru, dan isi slot. */
function ItemBody({ item, tag }) {
  const d = describeItem(item)
  return (
    <>
      <ItemIcon id={d.id} className="vb-card-icon" />
      <span className="vb-card-kind">{tag ?? rarityOf(d.rarity).name.toUpperCase()}</span>
      <span className="vb-card-name">{d.name}</span>
      <span className="vb-card-desc">{d.desc}</span>
      <Synergy list={d.synergy} />
    </>
  )
}

export function ChoiceOverlay({ choice, onPick }) {
  const [armed, setArmed] = useState(false)
  const listRef = useRef(null)
  const { kind } = choice
  const [eyebrow, title] = HEAD[kind]
  const replace = kind === 'replace'
  const options = replace ? choice.options.filter((o) => o.kind === 'slot') : choice.options

  useEffect(() => {
    const timer = setTimeout(() => {
      setArmed(true)
      listRef.current?.querySelector('button')?.focus()
    }, ARM_DELAY)
    return () => clearTimeout(timer)
  }, [choice])

  useEffect(() => {
    if (!armed) return undefined
    const onKey = (event) => {
      const n = Number(event.key)
      if (n >= 1 && n <= options.length) {
        event.preventDefault()
        onPick(options[n - 1].id)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [armed, options, onPick])

  const arrows = (event) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]
    if (!step) return
    event.preventDefault()
    const cards = [...listRef.current.querySelectorAll('button')]
    const at = cards.indexOf(document.activeElement)
    cards[(at + step + cards.length) % cards.length]?.focus()
  }

  return (
    <div className={`vb-choice is-${kind}`} role="dialog" aria-modal="true" aria-labelledby="vb-choice-title">
      <div className="vb-choice-panel">
        <p className="vb-choice-eyebrow">{eyebrow}</p>
        <h2 id="vb-choice-title" className="vb-choice-title">{title}</h2>
        {replace && (
          <div className="vb-newitem" style={{ '--rarity': rarityOf(choice.item.rarity).color }}>
            <ItemBody item={choice.item} tag={`BARU · ${rarityOf(choice.item.rarity).name.toUpperCase()}`} />
          </div>
        )}
        <div ref={listRef} className={`vb-choice-list${replace ? ' is-slots' : ''}`} onKeyDown={arrows}>
          {options.map((option, i) => {
            const rarity = option.rarity && rarityOf(option.rarity)
            return (
              <button
                key={option.id}
                type="button"
                data-sfx="none"
                className={`vb-card is-${option.kind}${rarity ? ` r-${option.rarity}` : ''}`}
                style={rarity ? { '--rarity': rarity.color } : undefined}
                disabled={!armed}
                onClick={() => onPick(option.id)}
              >
                <span className="vb-card-key" aria-hidden="true">{i + 1}</span>
                {replace ? (
                  <ItemBody item={{ id: option.item, rarity: option.rarity }} tag={`GANTI · ${rarity.name.toUpperCase()}`} />
                ) : option.kind === 'equipment' ? (
                  <ItemBody item={{ id: option.item, rarity: option.rarity }} />
                ) : (
                  <>
                    <span className="vb-card-kind">{KIND[option.kind] ?? option.kind.toUpperCase()}</span>
                    <span className="vb-card-name">{option.name}</span>
                    {option.kind === 'skill' && <span className="vb-card-rank">LV {option.rank} → {option.rank + 1}</span>}
                    {option.kind === 'stat' && Number.isFinite(option.max) && <span className="vb-card-rank">{option.rank} / {option.max}</span>}
                    <span className="vb-card-desc">{option.desc}</span>
                  </>
                )}
              </button>
            )
          })}
        </div>
        {replace && (
          <button type="button" className="vb-btn vb-discard" data-sfx="none" disabled={!armed} onClick={() => onPick('discard')}>
            TINGGALKAN YANG BARU
          </button>
        )}
      </div>
    </div>
  )
}
