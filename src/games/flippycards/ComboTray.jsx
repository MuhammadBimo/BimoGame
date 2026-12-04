// Combo Tray: kartu yang dipilih untuk combo pindah dari tangan ke baki di atasnya, bernomor sesuai urutan lempar.
import { X } from 'lucide-react'
import { AnimatePresence, motion, useAnimate } from 'motion/react'
import { useLayoutEffect } from 'react'
import { Button } from '@/components/ui/Button'
import { Card } from './Card'
import { cardLabel, parseCard } from './rules'

/** Kartu di baki. Saat muncul, terbang dari posisinya di tangan (FLIP manual: dari kotak lama ke kotak baru). */
function TrayCard({ code, order, anchor, from, width, onRemove }) {
  const [scope, animate] = useAnimate()
  useLayoutEffect(() => {
    if (!from || !scope.current) return
    const box = scope.current.getBoundingClientRect()
    const dx = from.x - (box.left + box.width / 2)
    const dy = from.y - (box.top + box.height / 2)
    animate(
      scope.current,
      { x: [dx, 0], y: [dy, -14, 0], scale: [from.w / box.width, 1.12, 1], rotate: [from.r ?? 0, -4, 0] },
      { duration: 0.42, ease: [0.22, 1, 0.36, 1], times: [0, 0.7, 1] },
    )
    // hanya saat kartu pertama kali masuk baki
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <motion.li layout transition={{ type: 'spring', stiffness: 520, damping: 34 }} className="tray-slot" exit={{ opacity: 0, scale: 0.6, transition: { duration: 0.12 } }}>
      <button
        ref={scope}
        type="button"
        data-card={code}
        aria-label={anchor ? `${cardLabel(code)}, kartu teratas` : `Keluarkan ${cardLabel(code)} dari combo`}
        disabled={anchor}
        onClick={() => onRemove(code)}
        className={`tray-card ${anchor ? 'is-anchor' : ''}`}
      >
        <Card code={code} width={width} />
        <motion.span key={order} initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 600, damping: 18 }} className="tray-order">
          {order}
        </motion.span>
        {!anchor && <span className="tray-remove" aria-hidden="true"><X className="size-3" strokeWidth={3} /></span>}
      </button>
    </motion.li>
  )
}

export function ComboTray({ combo, fromRects, width, onRemove, onCancel, onThrow }) {
  const number = parseCard(combo.anchor).kind
  return (
    <motion.div
      className="combo-tray"
      role="group"
      aria-label="Combo"
      initial={{ y: 16, opacity: 0, scale: 0.96 }}
      animate={{ y: 0, opacity: 1, scale: 1 }}
      transition={{ type: 'spring', stiffness: 420, damping: 30 }}
    >
      <div className="tray-head">
        <span className="tray-title">Combo angka {number}</span>
        <span className="tray-count" aria-live="polite">{combo.cards.length} kartu</span>
      </div>
      <ol className="tray-cards">
        <AnimatePresence initial={false}>
          {combo.cards.map((code, i) => (
            <TrayCard key={code} code={code} order={i + 1} anchor={code === combo.anchor} from={fromRects.get(code)} width={width} onRemove={onRemove} />
          ))}
        </AnimatePresence>
        {combo.cards.length < combo.options.length && <li className="tray-hint">+ pilih kartu {number} lain di tanganmu</li>}
      </ol>
      <div className="tray-actions">
        <button type="button" onClick={onCancel} className="tray-cancel press">Batal</button>
        <Button size="sm" variant="matcha" onClick={onThrow}>Lempar {combo.cards.length}</Button>
      </div>
    </motion.div>
  )
}
