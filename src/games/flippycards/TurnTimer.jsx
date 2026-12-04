// Hitung mundur giliran. Waktunya berasal dari server (online) atau mesin lokal (lawan komputer).
import { useEffect, useRef, useState } from 'react'
import { audioManager } from '@/audio/audioManager'

export function TurnTimer({ deadline, seconds, mine }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 200)
    return () => clearInterval(timer)
  }, [])

  const left = Math.max(0, Math.ceil((deadline - now) / 1000))
  const shown = Math.min(left, seconds) // giliran pertama diberi tambahan waktu pembukaan
  const heard = useRef(left)
  useEffect(() => {
    if (!mine || left === heard.current) return
    heard.current = left
    if (left === 0) audioManager.sfx('timeup')
    else if (left <= 5) audioManager.sfx('tickFast')
    else if (left <= 10) audioManager.sfx('tick')
  }, [left, mine])

  const urgent = left <= 5
  const warn = left <= 10
  return (
    <div role="timer" aria-label={`Sisa waktu ${shown} detik`} className={`turn-timer ${warn ? 'is-warn' : ''} ${urgent ? 'is-urgent' : ''}`}>
      <span className="turn-timer-track"><span className="turn-timer-fill" style={{ transform: `scaleX(${Math.min(1, shown / seconds)})` }} /></span>
      <span className="turn-timer-number">{left === 0 ? 'Waktu habis!' : shown}</span>
    </div>
  )
}
