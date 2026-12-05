// Kartu FlippyCards yang bisa dibalik; kadang isinya Jelly Swap yang "menyerang".
import { useEffect, useState } from 'react'
import { audioManager } from '@/audio/audioManager'
import { JellyVillain } from '@/characters/jellyswap/JellyVillain'
import { useLaugh } from '@/characters/jellyswap/useLaugh'
import { Card } from '@/games/flippycards/Card'
import { CardBack } from '@/games/flippycards/CardBack'

// peluang jebakan 25%, dan pasti keluar paling lambat pada balikan ketiga
let flipsSinceTwist = 0
function rollTwist() {
  flipsSinceTwist += 1
  const twist = flipsSinceTwist >= 3 || Math.random() < 0.25
  if (twist) flipsSinceTwist = 0
  return twist
}

export function FlipCard({ code, width, onTwist }) {
  const [flipped, setFlipped] = useState(false)
  const [trap, setTrap] = useState(false)
  const { laugh } = useLaugh()
  const flip = (event) => {
    audioManager.sfx('draw')
    if (!flipped) {
      const twist = rollTwist()
      setTrap(twist)
      if (twist) {
        const box = event.currentTarget.getBoundingClientRect()
        onTwist({ x: box.left + box.width / 2 - window.innerWidth / 2, y: box.top + box.height / 2 - window.innerHeight / 2 })
      }
    } else if (trap) laugh() // cekikikan saat kartu jebakan ditutup
    setFlipped(!flipped)
  }
  return (
    <button type="button" data-silent aria-pressed={flipped} aria-label="Balik kartu" className="flip-card" onClick={flip}>
      <span className="flip-inner" style={{ width, height: width * 1.5, transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)' }}>
        <span className="flip-face"><Card code={code} width={width} /></span>
        <span className="flip-face flip-back">{trap ? <Card code="x:swap:1" width={width} alive={flipped} /> : <CardBack style={{ width }} />}</span>
      </span>
    </button>
  )
}

// Jelly Swap "menyerang": muncul besar, tertawa, lalu menukar kartu-kartu beranda.
export function Twist({ origin, onDone }) {
  const { level, laughing, laugh } = useLaugh()
  const [face, setFace] = useState('smirk')
  useEffect(() => {
    const timers = [
      setTimeout(() => setFace('grin'), 600),
      setTimeout(() => {
        setFace('laugh')
        laugh()
      }, 1200),
      setTimeout(() => {
        setFace('victory')
        audioManager.sfx('swap')
      }, 3200),
      setTimeout(onDone, 4300),
    ]
    return () => timers.forEach(clearTimeout)
  }, [laugh, onDone])
  return (
    <div role="alert" className="twist" onClick={onDone}>
      {/* melompat dari posisi kartu yang dibuka */}
      <div className="twist-jump" style={{ '--from-x': `${origin.x}px`, '--from-y': `${origin.y}px` }}>
        <JellyVillain expression={face} mouthLevel={level} bouncing={laughing} followCursor={face !== 'laugh'} className="twist-jelly" />
      </div>
      {/* tanpa tulisan di layar: cukup jelly yang tertawa (teks hanya untuk pembaca layar) */}
      <p className="sr-only">Ketipu! Jelly Swap tertawa.</p>
    </div>
  )
}
