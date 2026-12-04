// Gambar bidak 3D (render dari referensi desain) untuk daftar bidak termakan, pilihan promosi, dan papan 2D.
import { PIECE_NAMES, COLOR_NAMES } from './names'

const files = import.meta.glob('./pieces/*.png', { eager: true, query: '?url', import: 'default' })
const pieceUrl = (color, type) => files[`./pieces/${color}${type}.png`]

export function PieceSprite({ color, type, className = '', label = false, style }) {
  return (
    <img
      src={pieceUrl(color, type)}
      alt={label ? `${PIECE_NAMES[type]} ${COLOR_NAMES[color].toLowerCase()}` : ''}
      draggable="false"
      className={`piece-sprite ${className}`}
      style={style}
    />
  )
}
