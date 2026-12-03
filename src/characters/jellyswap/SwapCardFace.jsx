// Muka kartu Jelly Swap. Memakai karakter yang sama; diam secara bawaan supaya ringan di tangan.
import { PreviewCard } from './PreviewCard'

export function SwapCardFace({ width = 90, className = '', alive = false }) {
  return (
    <span role="img" aria-label="Jelly Swap" className={`swap-card block ${className}`} style={{ width, height: width * 1.5 }}>
      <PreviewCard still={!alive} />
    </span>
  )
}
